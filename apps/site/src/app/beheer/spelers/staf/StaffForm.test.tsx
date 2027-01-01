// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { emptyStaffValues, type StaffFormState } from '#src/beheer/staff-fields'

import { StaffForm } from './StaffForm'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
})

const show = (answer: StaffFormState) =>
  render(
    <StaffForm
      action={() => Promise.resolve(answer)}
      functions={[{ id: 3, singular: 'Verzorger' }]}
      initial={emptyStaffValues}
      submitLabel="Toevoegen"
    />,
  )

describe('the form of a member of the staff', () => {
  it('has a field with a label for each thing, and the functions with a new one last', () => {
    show({ errors: {}, values: emptyStaffValues })

    for (const label of [/^Naam/u, /^Functie/u, /^Nieuwe functie, enkelvoud/u, /^Nieuwe functie, meervoud/u]) {
      expect(screen.getByLabelText(label)).toBeTruthy()
    }

    const options = [...(document.getElementById('functie') as HTMLSelectElement).options]

    expect(options.map((option) => option.textContent)).toEqual(['Kies een functie', 'Verzorger', 'Een nieuwe functie'])
  })

  it('shows each error at its field and gives the list of errors the focus', async () => {
    const errors = {
      enkelvoud: 'Vul het enkelvoud in.',
      functie: 'Kies een functie.',
      meervoud: 'Vul het meervoud in.',
      naam: 'Vul een naam in.',
    }

    show({ errors, values: emptyStaffValues })
    fireEvent.submit(screen.getByRole('button', { name: 'Toevoegen' }).closest('form')!)

    await waitFor(() => expect(document.activeElement?.id).toBe('fouten'))

    for (const [name, message] of Object.entries(errors)) {
      const field = document.getElementById(name)!
      const described = (field.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' ')

      expect(field.getAttribute('aria-invalid')).toBe('true')
      expect(described).toContain(message)
    }
  })
})
