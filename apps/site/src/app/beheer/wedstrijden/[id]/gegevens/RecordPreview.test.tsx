// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import type { RecordPreviewMatch } from '#src/beheer/record-preview'

import {
  emptyRow,
  emptySide,
  noFormation,
  type RecordFormState,
  type RecordValues,
  type Row,
} from '#src/beheer/record-fields'

import { RecordErrorSummary, RecordFormProvider } from './RecordForm'
import { RecordViewSwitch, RecordWorkspace } from './RecordPreview'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
})

const squad = Array.from({ length: 13 }, (_, index) => ({
  id: index + 1,
  name: `Speler ${index + 1}`,
  searchTerm: `Speler ${index + 1}`,
  shirtNumber: index + 1,
}))
const player = (keuze: string, rol = 'basis'): Row => ({ ...emptyRow('speler'), keuze, rol })

// Eleven of ours in the line-up, a goal of player 9 in the 12th minute, none of theirs.
const values: RecordValues = {
  bron: '',
  formatie: { wij: { eigen: '', keuze: '4-3-3' }, zij: noFormation() },
  ruststand: { wij: '', zij: '' },
  status: 'bezig',
  tegenstander: 'nee',
  wij: {
    ...emptySide(),
    doelpunt: [{ ...emptyRow('doelpunt'), minuut: '12', speler: 'wij-9' }],
    speler: squad.slice(0, 11).map((one) => player(String(one.id))),
  },
  zij: emptySide(),
}
const initial: RecordFormState = { errors: {}, values, version: 0, warnings: {} }
const preview: RecordPreviewMatch = {
  afterNinety: null,
  extraTime: false,
  facts: [{ label: 'Competitie', value: 'Eredivisie' }],
  home: true,
  opponent: 'Testclub',
  penalties: null,
}

const provider = (withPreview = true, match: RecordPreviewMatch = preview) => (
  <RecordFormProvider
    action={() => Promise.resolve(initial)}
    choices={{
      home: true,
      matchHref: '/beheer/wedstrijden/7',
      opponent: 'Testclub',
      ...(withPreview ? { preview: match } : {}),
      series: null,
      showDelay: 'binnen vijf minuten',
      squad,
    }}
    initial={initial}
    title="Dit is nog niet af"
  >
    <RecordViewSwitch />
    <RecordWorkspace />
  </RecordFormProvider>
)

const aside = () => document.querySelector('[aria-labelledby="voorbeeld-kop"]') as HTMLElement
const main = () => document.querySelector('form')?.parentElement as HTMLElement
const field = (name: string) => document.querySelector(`[name="${name}"]`) as HTMLInputElement
const course = () => aside().textContent

describe('the preview next to the form of a record', () => {
  it('is a region with a name, titled "Voorbeeld — Zo ziet de pagina eruit", hidden until the switch says so', () => {
    render(provider())

    expect(
      within(aside()).getByRole('heading', { hidden: true, name: 'Voorbeeld — Zo ziet de pagina eruit' }),
    ).not.toBeNull()
    expect(aside().getAttribute('aria-labelledby')).toBe('voorbeeld-kop')
    expect(aside().hasAttribute('hidden')).toBe(true)
    expect(main().hasAttribute('hidden')).toBe(false)
  })

  it('says Live and the stand so far for a match that is being played, as the page does', () => {
    render(provider(true, { ...preview, phase: 'live' }))

    expect(aside().querySelector('.hf-match-header-live')?.textContent).toBe('Live')
    expect(course()).toContain('Tussenstand: 1 tegen 0')
    expect(course()).not.toContain('Eindstand')
    expect(course()).not.toContain('Gewonnen')
  })

  it('says the match has not begun for a match with a record before its kick-off', () => {
    render(provider(true, { ...preview, phase: 'upcoming' }))

    expect(course()).toContain('Nog niet begonnen')
    expect(aside().querySelector('.hf-match-header-live')).toBeNull()
  })

  it('is not a live region, so a screen reader does not read the page again at every key', () => {
    render(provider())

    expect(aside().querySelector('[aria-live]')).toBeNull()
    expect(aside().getAttribute('aria-live')).toBeNull()
  })

  it('is the page of the match: the clubs, the facts, the score bar, the pitch and the course of the match', () => {
    render(provider())

    const headings = within(aside())
      .getAllByRole('heading', { hidden: true })
      .map((heading) => heading.textContent)

    expect(headings).toContain('Wedstrijdverloop')
    expect(headings).toContain('Opstelling')
    expect(headings).toContain('Verloop')
    expect(course()).toContain('Eredivisie')
    expect(aside().querySelector('.hf-match-pitch')).not.toBeNull()
  })

  it('has the notice that the record is still being filled in while the status is Bezig, and not when it is Klaar', () => {
    render(provider())
    expect(course()).toContain('We vullen de gegevens van deze wedstrijd nog aan')

    fireEvent.change(field('status'), { target: { value: 'klaar' } })

    return waitFor(() => expect(course()).not.toContain('We vullen de gegevens van deze wedstrijd nog aan'))
  })

  it('has no h1 and no anchor of its own, since the page it is in has them', () => {
    render(provider())

    expect(aside().querySelector('h1')).toBeNull()
    expect(aside().querySelector('a[href^="#"]')).toBeNull()
  })

  it('follows a change of a minute, and of a name, at once', async () => {
    render(provider())
    expect(course()).toContain('Speler 9')

    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '33' } })

    await waitFor(() => expect(aside().querySelector('.hf-match-event-minute')?.textContent).toBe('33’'))

    fireEvent.change(field('doelpunt-wij-1-speler'), { target: { value: 'wij-10' } })

    await waitFor(() => expect(course()).toContain('Speler 10'))
  })

  it('shows a goal that is added, and keeps the score and the bar with the goals', async () => {
    render(provider())
    expect(aside().querySelector('.hf-match-header-goals')?.textContent).toBe('1')

    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '' } })

    // A goal without a minute stays in the preview, in a block of its own, and the score stays.
    await waitFor(() => expect(course()).toContain('Minuut onbekend'))
    expect(aside().querySelector('.hf-match-header-goals')?.textContent).toBe('1')
    expect(aside().querySelector('.hf-match-event-minute')?.textContent).toBe('–')

    // A goal without a scorer is not finished: it leaves the preview, and the score goes down.
    fireEvent.change(field('doelpunt-wij-1-speler'), { target: { value: '' } })

    await waitFor(() => expect(aside().querySelector('.hf-match-header-goals')?.textContent).toBe('0'))
    expect(aside().querySelector('.hf-match-event')).toBeNull()

    fireEvent.change(field('doelpunt-wij-1-speler'), { target: { value: 'wij-9' } })

    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '70' } })

    await waitFor(() => expect(aside().querySelector('.hf-match-header-goals')?.textContent).toBe('1'))
    expect(course()).toContain('Wedstrijdverloop')
  })

  it('puts a frame on the line of the row that was changed', async () => {
    render(provider())
    expect(aside().querySelector('.hf-match-event-highlighted')).toBeNull()

    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '14' } })

    await waitFor(() => expect(aside().querySelector('.hf-match-event-highlighted')).not.toBeNull())
    expect(aside().querySelector('.hf-match-event-highlighted')?.textContent).toContain('Speler 9')
  })

  it('does not frame a line when a field of a player was changed', async () => {
    render(provider())
    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '14' } })
    await waitFor(() => expect(aside().querySelector('.hf-match-event-highlighted')).not.toBeNull())

    fireEvent.change(field('speler-wij-3-rol'), { target: { value: 'basis' } })

    await waitFor(() => expect(aside().querySelector('.hf-match-event-highlighted')).toBeNull())
  })
})

describe('the switch Formulier/Voorbeeld', () => {
  it('are two buttons, Formulier and Voorbeeld, in a group with a name, and Formulier is pressed first', () => {
    const { getByRole } = render(provider())
    const group = getByRole('group', { name: 'Formulier of voorbeeld' })

    expect(within(group).getByRole('button', { name: 'Formulier' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(group).getByRole('button', { name: 'Voorbeeld' }).getAttribute('aria-pressed')).toBe('false')
    expect(main().hasAttribute('hidden')).toBe(false)
    expect(aside().hasAttribute('hidden')).toBe(true)
  })

  it('show the preview and hide the form, which stays in the page and keeps what was typed', () => {
    const { getByRole } = render(provider())

    fireEvent.change(field('doelpunt-wij-1-minuut'), { target: { value: '44' } })
    fireEvent.click(getByRole('button', { name: 'Voorbeeld' }))

    expect(aside().hasAttribute('hidden')).toBe(false)
    expect(main().hasAttribute('hidden')).toBe(true)
    expect(getByRole('button', { name: 'Voorbeeld' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(getByRole('button', { name: 'Formulier' }))

    expect(main().hasAttribute('hidden')).toBe(false)
    expect(field('doelpunt-wij-1-minuut').value).toBe('44')
  })
})

describe('the switch after an answer of the server', () => {
  it('show the form again after a save with errors, so the focus can reach a field or the list of errors', async () => {
    const answered: RecordFormState = {
      ...initial,
      errors: { 'doelpunt-wij-1-minuut': 'Doelpunt 1: vul de minuut in.' },
      focus: 'fouten',
      version: 1,
    }
    const { getByRole } = render(
      <RecordFormProvider
        action={() => Promise.resolve(answered)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          preview,
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={initial}
        title="Dit is nog niet af"
      >
        <RecordViewSwitch />
        <RecordWorkspace />
      </RecordFormProvider>,
    )

    fireEvent.click(getByRole('button', { name: 'Voorbeeld' }))
    expect(main().hasAttribute('hidden')).toBe(true)

    const save = document.querySelector('button[name="knop"][value="opslaan"]') as HTMLButtonElement

    await act(async () => {
      save.click()
    })

    await waitFor(() => expect(main().hasAttribute('hidden')).toBe(false))
    expect(aside().hasAttribute('hidden')).toBe(true)
    expect(getByRole('button', { name: 'Formulier' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('the page without a preview', () => {
  it('has only the form for a server that makes the page and a browser without JavaScript', () => {
    const html = renderToStaticMarkup(provider())

    expect(html).toContain('name="doelpunt-wij-1-minuut"')
    expect(html).not.toContain('Voorbeeld')
    expect(html).not.toContain('hf-segmented-control')
    expect(html).not.toContain('voorbeeld-kop')
  })

  it('has no preview and no switch for a screen that gives no match to preview', () => {
    const { container } = render(provider(false))

    expect(container.querySelector('[aria-labelledby="voorbeeld-kop"]')).toBeNull()
    expect(container.querySelector('.hf-segmented-control')).toBeNull()
    expect(field('doelpunt-wij-1-minuut')).not.toBeNull()
  })
})

describe('a link of the list of errors while the preview is shown', () => {
  it('shows the form again, so there is a field to go to', () => {
    const wrong: RecordFormState = { ...initial, errors: { 'doelpunt-wij-1-minuut': 'Vul de minuut in.' } }
    const { getByRole } = render(
      <RecordFormProvider
        action={() => Promise.resolve(wrong)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          preview,
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={wrong}
        title="Dit is nog niet af"
      >
        <RecordErrorSummary />
        <RecordViewSwitch />
        <RecordWorkspace />
      </RecordFormProvider>,
    )

    fireEvent.click(getByRole('button', { name: 'Voorbeeld' }))
    expect(main().hasAttribute('hidden')).toBe(true)

    fireEvent.click(getByRole('link', { name: 'Vul de minuut in.' }))

    expect(main().hasAttribute('hidden')).toBe(false)
  })
})
