// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ThemeFormState } from './actions'

import { ThemeForm } from './ThemeForm'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
})

const save = (answer: ThemeFormState) => {
  render(<ThemeForm action={() => Promise.resolve(answer)} lastDay="2999-01-01" message="" on={false} />)
  fireEvent.submit(screen.getByRole('button', { name: 'Aanzetten' }).closest('form')!)
}

describe('the form of the black theme', () => {
  it('shows each error at its field and gives the list of errors the focus', async () => {
    const errors = { lastDay: 'Vul de laatste dag in.', message: 'De tekst is te lang.' }

    save({ errors, lastDay: '', message: 'Te lang' })

    await waitFor(() => expect(document.activeElement?.id).toBe('thema-fouten'))

    for (const [id, message] of [
      ['dag', errors.lastDay],
      ['tekst', errors.message],
    ] as const) {
      const field = document.getElementById(id)!
      const described = (field.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((part) => document.getElementById(part)?.textContent)
        .join(' ')

      expect(field.getAttribute('aria-invalid')).toBe('true')
      expect(described).toContain(message)
      expect(document.activeElement?.querySelector(`a[href="#${id}"]`)?.textContent).toBe(message)
    }
  })

  it('gives a failure without a field the focus', async () => {
    save({ failure: 'Er is niets veranderd. Probeer het nog eens.' })

    await waitFor(() => expect(document.activeElement?.textContent).toContain('Er is niets veranderd.'))
  })
})
