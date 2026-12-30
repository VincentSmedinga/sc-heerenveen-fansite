// @vitest-environment jsdom
import type { PublicMatch } from '@fansite/db/queries'

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { matchData } from './test-matches'
import { WeekdaysCard } from './WeekdaysCard'

afterEach(cleanup)

const [first] = matchData.matches
const played = (matchDate: string, kickoffAt: null | string, values: Partial<PublicMatch> = {}) =>
  ({
    ...first!,
    competition: 'Eredivisie',
    goalsAgainst: 0,
    goalsFor: 1,
    kickoffAt: kickoffAt === null ? null : new Date(kickoffAt),
    matchDate,
    status: 'played',
    ...values,
  }) as PublicMatch

// In winter time: two Saturdays at 20:00 and one Sunday at 14:30. A Saturday, a Sunday and a
// Friday each have a match without a kick-off.
const matches = [
  played('2026-12-05', '2026-12-05T19:00:00Z'),
  played('2026-12-12', '2026-12-12T19:00:00Z'),
  played('2026-12-13', '2026-12-13T13:30:00Z'),
  played('2026-12-19', null),
  played('2026-12-20', null),
  played('2026-12-18', null),
]

const show = (given = matches) => render(<WeekdaysCard competition="all" matches={given} />)

/** The header of the first column and the headers of the rows of the table. */
const table = () => ({
  caption: screen.getByRole('table').querySelector('caption')?.textContent,
  column: screen.getAllByRole('columnheader')[0]?.textContent,
  // A day has its first two letters too, for a narrow card: the whole word is what counts.
  rows: screen
    .getAllByRole('rowheader')
    .map((header) => header.querySelector('.hf-data-table-row-long')?.textContent ?? header.textContent),
})

const list = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })

const offered = (name: string) =>
  within(list(name))
    .getAllByRole('option')
    .map((option) => option.textContent)

const choose = (name: string, value: string) => fireEvent.change(list(name), { target: { value } })

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

/** What a screen reader hears of the choice: the button for an image of the card is silent. */
const announced = () =>
  screen
    .getAllByRole('status')
    .map((status) => status.textContent)
    .join('')

/** What the card says, as one line of text. */
const words = () => document.body.textContent

describe('the switch of the card Speelmoment', () => {
  it('starts with the days, all times, and a group with a name', () => {
    show()

    expect(within(screen.getByRole('group', { name: 'Welke tabel' })).getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Dag van de week' }).getAttribute('aria-pressed')).toBe('true')
    expect(table()).toMatchObject({ column: 'Dag', rows: ['Vrijdag', 'Zaterdag', 'Zondag'] })
    expect(offered('Aftrap')).toEqual(['Alle tijden', '14 uur', '20 uur'])
    expect(list('Aftrap').value).toBe('all')
    expect(list('Aftrap').required).toBe(false)
    expect(words()).not.toContain('kennen we de aftraptijd niet')
    expect(words()).not.toContain('Alleen de wedstrijden')
    expect(announced()).toBe('')
  })

  it('filters the days on the hour, and says so under the table and to a screen reader', () => {
    show()
    choose('Aftrap', '14')

    expect(table().rows).toEqual(['Zondag'])
    expect(words()).toContain(
      'Alleen de wedstrijden met een aftrap tussen 14:00 en 15:00. Van 3 van de 6 wedstrijden kennen we de aftraptijd niet.',
    )
    expect(announced()).toBe('14 uur gekozen')
  })

  it('switches to the hours, from early to late, with its own list, caption and first column', () => {
    show()
    press('Tijd van de dag')

    expect(table()).toEqual({
      caption: 'De uitslagen van sc Heerenveen per uur van de aftrap dit seizoen',
      column: 'Aftrap',
      rows: ['14 uur', '20 uur'],
    })
    // Friday has no match with a known kick-off, so it is not offered.
    expect(offered('Dag')).toEqual(['Alle dagen', 'Zaterdag', 'Zondag'])
    expect(words()).toContain('De aftrap is in Nederlandse tijd: 14:30 telt bij 14 uur.')
    expect(words()).toContain('Van 3 van de 6 wedstrijden kennen we de aftraptijd niet.')
    expect(announced()).toBe('Tijd van de dag gekozen')
  })

  it('counts only the matches of the chosen day in the line about unknown kick-offs', () => {
    show()
    press('Tijd van de dag')
    choose('Dag', 'Zaterdag')

    expect(table().rows).toEqual(['20 uur'])
    expect(words()).toContain(
      'Alleen de wedstrijden op zaterdag. Van 1 van de 3 wedstrijden kennen we de aftraptijd niet.',
    )
    expect(announced()).toBe('Zaterdag gekozen')
  })

  it('keeps the choice of each table when switching, and the focus on the control', () => {
    show()
    list('Aftrap').focus()
    choose('Aftrap', '20')
    expect(document.activeElement).toBe(list('Aftrap'))

    press('Tijd van de dag')
    expect(list('Dag').value).toBe('all')
    choose('Dag', 'Zondag')

    press('Dag van de week')
    expect(list('Aftrap').value).toBe('20')
    expect(table().rows).toEqual(['Zaterdag'])

    press('Tijd van de dag')
    expect(list('Dag').value).toBe('Zondag')
    expect(table().rows).toEqual(['14 uur'])
  })

  it('falls back to everything when another competition lacks the chosen hour or day', () => {
    // A Wednesday evening in the cup, at 18:45.
    const cup = played('2026-12-16', '2026-12-16T17:45:00Z', { competition: 'KNVB Beker' })
    const card = (competition: 'all' | 'league') => (
      <WeekdaysCard competition={competition} matches={[...matches, cup]} />
    )
    const { rerender } = render(card('all'))

    choose('Aftrap', '18')
    press('Tijd van de dag')
    choose('Dag', 'Woensdag')

    rerender(card('league'))
    expect(list('Dag').value).toBe('all')
    expect(table().rows).toEqual(['14 uur', '20 uur'])
    expect(announced()).toBe('Alle dagen gekozen')

    press('Dag van de week')
    expect(list('Aftrap').value).toBe('all')
    expect(table().rows).toEqual(['Vrijdag', 'Zaterdag', 'Zondag'])
  })

  it('has the points per match in both tables or in neither, whatever the list has chosen', () => {
    const cup = played('2026-12-16', '2026-12-16T17:45:00Z', { competition: 'KNVB Beker' })

    show([...matches, cup])
    choose('Aftrap', '14')
    expect(words()).not.toContain('punten per wedstrijd')

    press('Tijd van de dag')
    expect(words()).not.toContain('punten per wedstrijd')

    cleanup()
    show()
    expect(words()).toContain('punten per wedstrijd')
    press('Tijd van de dag')
    expect(words()).toContain('punten per wedstrijd')
  })

  it('leaves the list off paper and out of the image of the card', () => {
    show()

    const wrapper = list('Aftrap').closest('[data-hf-card-share-skip]')

    expect(wrapper?.className).toContain('hf-screen-only')
  })
})
