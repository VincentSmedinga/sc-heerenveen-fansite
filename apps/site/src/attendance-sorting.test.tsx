// @vitest-environment jsdom
import type { PublicClubMatch, PublicMatch } from '@fansite/db/queries'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AttendanceCard } from './MatchViews'
import { clubAttendanceOf } from './opponents'
import { ClubAttendanceCard } from './OpponentViews'
import { testclub } from './test-opponents'

// The table with the crowd of each home match sorts its column Wedstrijd on the day, so a
// screen reader hears old and new there, not A to Z (#1762).
const matches = [
  { day: '2025-08-10', opponent: 'Zeeclub', season: '2025/26' },
  // The card of a club has its table from four known crowds.
  { day: '2025-08-17', opponent: 'Miclub', season: '2025/26' },
  { day: '2025-08-31', opponent: 'Noclub', season: '2025/26' },
  { day: '2025-09-14', opponent: 'Aaclub', season: '2025/26' },
].map(({ day, opponent, season }, index): PublicClubMatch => ({
  ...testclub.matches[0]!,
  attendance: 1000 * (index + 1),
  competition: 'Eredivisie',
  home: true,
  id: index + 1,
  matchDate: day,
  opponent,
  season,
  status: 'played',
}))

afterEach(cleanup)

describe.each([
  {
    card: () => <AttendanceCard competition="all" matches={matches as unknown as PublicMatch[]} />,
    name: 'the card Toeschouwers of Cijfers',
  },
  {
    card: () => <ClubAttendanceCard attendance={clubAttendanceOf(matches, 'all')} choice="all" name="Testclub" />,
    name: 'the card Toeschouwers of the page of a club',
  },
])('$name', ({ card }) => {
  it('sorts the column Wedstrijd on the day, and says from old to new', () => {
    render(card())

    const button = () => screen.getByRole('button', { hidden: true, name: /^Wed\u00ad?strijd$/ })
    const days = () => screen.getAllByRole('rowheader', { hidden: true }).map((header) => header.textContent)
    // The line that says what happened is beside the table, in its block.
    const said = () => button().closest('table')?.parentElement?.querySelector('[role="status"]')?.textContent

    fireEvent.click(button())

    expect(days()[0]).toContain('10 augustus')
    expect(said()?.replace('\u00ad', '')).toBe('Gesorteerd op Wedstrijd, van oud naar nieuw')

    fireEvent.click(button())

    expect(days()[0]).toContain('14 september')
    expect(said()?.replace('\u00ad', '')).toBe('Gesorteerd op Wedstrijd, van nieuw naar oud')
  })
})

// "Zonder publiek" on one line made the table of the card wider than the card (#2893).
it('lets the words for a match without an audience wrap', () => {
  // Four known crowds above zero make the table, and a fifth match had no audience.
  const empty = [...matches, { ...matches[0]!, attendance: 0, id: 9, matchDate: '2025-09-28' }]

  render(<ClubAttendanceCard attendance={clubAttendanceOf(empty, 'all')} choice="all" name="Testclub" />)

  expect(screen.getByText('Zonder publiek').closest('td')?.className).toContain('hf-cell-wraps')
})
