import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { cupSeasonsOf } from './cup-europe-seasons'
import { cupRoundsOf } from './cup-rounds'
import { earlierResults } from './test-results'

const [, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const cup = (season: string, matchDate: string, round: string, own: Partial<AllMatch> = {}): AllMatch => ({
  ...cupDefeat,
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate,
  round,
  season,
  status: 'played',
  ...own,
})

const lost = { goalsAgainst: 3, goalsFor: 1 }

const current = '2026/27'

/** The rows of the card for these matches, through the seasons of Per seizoen. */
const roundsOf = (matches: AllMatch[]) => cupRoundsOf(cupSeasonsOf(matches, current), current)

describe('cupRoundsOf', () => {
  it('counts each season once, in the row of its last round, from the Finale to Eerder', () => {
    expect(
      roundsOf([
        cup('2008/09', '2009-04-19', 'Finale', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
        cup('2008/09', '2009-03-04', 'Halve finale'),
        cup('1992/93', '1993-05-20', 'Finale', lost),
        cup('2011/12', '2012-03-21', 'Halve finale', lost),
        cup('2011/12', '2012-01-31', 'Kwartfinale'),
        cup('2022/23', '2023-02-08', 'Kwartfinale', lost),
        cup('2024/25', '2025-01-15', 'Achtste finale', lost),
        cup('2023/24', '2023-11-01', 'Tweede ronde', lost),
        cup('2013/14', '2013-10-30', 'Derde ronde', lost),
        cup('2016/17', '2016-09-21', 'Eerste ronde', lost),
        cup('2000/01', '2000-12-20', 'Vijfde ronde', lost),
      ]),
    ).toEqual([
      // A won final and a lost one are both a Finale.
      { round: 'Finale', seasons: 2 },
      { round: 'Halve finale', seasons: 1 },
      { round: 'Kwartfinale', seasons: 1 },
      { round: 'Achtste finale', seasons: 1 },
      { round: 'Eerder', seasons: 4 },
    ])
  })

  it('counts the Vierde ronde as the Achtste finale in the seasons where it was the last sixteen', () => {
    expect(
      roundsOf([
        cup('1992/93', '1992-12-15', 'Vierde ronde', lost),
        cup('2008/09', '2009-01-20', 'Vierde ronde', lost),
        cup('2009/10', '2009-12-16', 'Vierde ronde', lost),
        cup('2009/10', '2009-11-11', 'Derde ronde'),
        cup('2024/25', '2025-01-15', 'Achtste finale', lost),
      ]),
    ).toEqual([{ round: 'Achtste finale', seasons: 4 }])
  })

  it('counts the Vierde ronde of 2010/11, the last 32, as Eerder', () => {
    expect(
      roundsOf([cup('2010/11', '2010-11-09', 'Vierde ronde', lost), cup('2010/11', '2010-09-22', 'Derde ronde')]),
    ).toEqual([{ round: 'Eerder', seasons: 1 }])
  })

  it('counts a season that ends in the Verliezersfinale, won or lost, as the Halve finale', () => {
    expect(
      roundsOf([
        cup('1997/98', '1998-05-14', 'Verliezersfinale', { goalsAgainst: 1, goalsFor: 3 }),
        cup('1997/98', '1998-05-07', 'Halve finale', lost),
      ]),
    ).toEqual([{ round: 'Halve finale', seasons: 1 }])
  })

  it('counts a season that ends in the group stage as Eerder', () => {
    expect(roundsOf([cup('1995/96', '1995-08-23', 'Groepsfase, wedstrijd 3', lost)])).toEqual([
      { round: 'Eerder', seasons: 1 },
    ])
  })

  it('leaves out the rows without a season', () => {
    expect(roundsOf([cup('2020/21', '2021-04-18', 'Finale', lost)])).toEqual([{ round: 'Finale', seasons: 1 }])
  })

  it('counts the current season only once we are out of the cup or have played the final', () => {
    const won = cup(current, '2026-10-28', 'Eerste ronde')

    // Won the first round, and the next is to come: the cup is still going.
    expect(roundsOf([won, cup(current, '2026-12-16', 'Tweede ronde', { status: 'scheduled' })])).toEqual([])
    // Won the first round, and nothing after it yet: still going too.
    expect(roundsOf([won])).toEqual([])
    // Out in the second round.
    expect(roundsOf([won, cup(current, '2026-12-16', 'Tweede ronde', lost)])).toEqual([{ round: 'Eerder', seasons: 1 }])
    // The final is played, even when we do not know the result yet.
    expect(roundsOf([cup(current, '2027-04-18', 'Finale', { status: 'result_unknown' })])).toEqual([
      { round: 'Finale', seasons: 1 },
    ])
  })

  it('counts an earlier season by its last played match, without the cancelled one', () => {
    expect(
      roundsOf([
        cup('2019/20', '2020-03-04', 'Halve finale', { status: 'cancelled' }),
        cup('2019/20', '2020-02-12', 'Kwartfinale'),
      ]),
    ).toEqual([{ round: 'Kwartfinale', seasons: 1 }])
    // A season with only a cancelled match has no cup.
    expect(roundsOf([cup('2020/21', '2021-04-18', 'Finale', { status: 'cancelled' })])).toEqual([])
  })

  it('leaves out a season whose last round we cannot place', () => {
    expect(roundsOf([cup('1990/91', '1990-10-14', 'Wedstrijd 1', lost)])).toEqual([])
  })
})
