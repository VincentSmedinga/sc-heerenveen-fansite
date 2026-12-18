// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import {
  addQuoteFormErrorId,
  type AddQuoteFormState,
  addQuoteSummaryId,
  emptyQuoteValues,
  fullQuotesMessage,
  type ThreadFormState,
} from '#src/beheer/quote-fields'

import { AddQuoteForm } from './AddQuoteForm'
import { ThreadForm } from './ThreadForm'

afterEach(() => {
  cleanup()
})

const showAdd = (answer?: AddQuoteFormState) =>
  render(<AddQuoteForm action={() => Promise.resolve(answer ?? { errors: {}, values: emptyQuoteValues })} />)
const showThread = (answer?: ThreadFormState, initial = '') =>
  render(<ThreadForm action={() => Promise.resolve(answer ?? { value: initial })} initial={initial} />)

describe('the form that adds a quote', () => {
  it('gives every field a visible label, and ties the hint of the text and of the link to its field', () => {
    showAdd()

    for (const label of ['Citaat', 'Schermnaam van het lid', 'Link naar het bericht']) {
      expect(screen.getByLabelText(label)).toBeTruthy()
    }

    expect(screen.getByLabelText('Citaat').getAttribute('aria-describedby')).toBe('citaat-tekst-hint')
    expect(document.getElementById('citaat-tekst-hint')?.textContent).toContain(
      'Het citaat staat er zoals het is geschreven. Laat je een stuk weg, zet dan […] op die plek.',
    )
    expect(screen.getByLabelText('Link naar het bericht').getAttribute('aria-describedby')).toBe('citaat-bericht-hint')
    expect(screen.getByRole('button', { name: 'Voeg het citaat toe' })).toBeTruthy()
  })

  it('shows the error of each field that failed at that field, in a list of links, and gives the list the focus', async () => {
    const { container } = showAdd({
      errors: { bericht: 'De link naar het bericht moet een link naar het forum zijn.', citaat: 'Vul het citaat in.' },
      focus: addQuoteSummaryId,
      values: { bericht: 'https://example.org/', citaat: '', schermnaam: 'Verzonnen lid' },
    })

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    const citaat = await screen.findByRole('link', { name: 'Vul het citaat in.' })

    expect(citaat.getAttribute('href')).toBe('#citaat-tekst')
    expect(screen.getByRole('link', { name: /moet een link naar het forum zijn/ }).getAttribute('href')).toBe(
      '#citaat-bericht',
    )
    expect(screen.getByLabelText('Citaat').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText('Citaat').getAttribute('aria-describedby')).toContain('citaat-tekst-error')
    expect(screen.getByLabelText('Schermnaam van het lid').getAttribute('aria-invalid')).toBeNull()
    expect((screen.getByLabelText('Schermnaam van het lid') as HTMLInputElement).value).toBe('Verzonnen lid')
    expect((screen.getByLabelText('Link naar het bericht') as HTMLInputElement).value).toBe('https://example.org/')
    await waitFor(() => expect(document.activeElement?.id).toBe(addQuoteSummaryId))
  })

  it('gives an error that belongs to no field the focus, and names it as an error', async () => {
    const { container } = showAdd({
      errors: { formulier: fullQuotesMessage },
      focus: addQuoteFormErrorId,
      values: { bericht: 'https://forum.heerenveen.org/x', citaat: 'Tekst', schermnaam: 'Lid' },
    })

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    await waitFor(() => expect(document.activeElement?.id).toBe(addQuoteFormErrorId))
    expect(document.activeElement?.textContent).toBe(`Fout: ${fullQuotesMessage}`)
    expect(screen.queryByRole('link', { name: fullQuotesMessage })).toBeNull()
  })
})

describe('the form of the link to the thread', () => {
  it('has a visible label with its hint tied to the field, and the link that is stored', () => {
    showThread(undefined, 'https://forum.heerenveen.org/discussion/1/een-draad')

    const field = screen.getByLabelText('Link naar de draad op het forum') as HTMLInputElement

    expect(field.value).toBe('https://forum.heerenveen.org/discussion/1/een-draad')
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toContain(
      'https://forum.heerenveen.org/',
    )
    expect(screen.getByRole('button', { name: 'Bewaar de link naar de draad' })).toBeTruthy()
  })

  it('shows what was typed with the error at the field, and gives the field the focus', async () => {
    const { container } = showThread({
      error: 'De link naar de draad moet een link naar het forum zijn.',
      value: 'https://example.org/',
    })

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    await waitFor(() => expect(document.activeElement?.id).toBe('draad'))

    const field = screen.getByLabelText('Link naar de draad op het forum') as HTMLInputElement

    expect(field.value).toBe('https://example.org/')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById('draad-error')?.textContent).toContain('moet een link naar het forum zijn')
  })
})
