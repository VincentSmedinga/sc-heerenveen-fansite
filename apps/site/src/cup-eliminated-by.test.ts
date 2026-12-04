import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { cupEliminatedByOf } from './cup-eliminated-by'
import { cupSeasonsOf } from './cup-europe-seasons'
import { earlierResults } from './test-results'

const [, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const current = '2026/27'

/** A cup match against a club, by its name of now; a win unless `own` says otherwise. */
const cup = (season: string, matchDate: string, round: string, club: string, own: Partial<AllMatch> = {}) => ({
  ...cupDefeat,
  clubName: club,
  clubSlug: club.toLowerCase().replaceAll(' ', '-'),
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate,
  opponent: club,
  round,
  season,
  status: 'played' as const,
  ...own,
})

const lost = { goalsAgainst: 3, goalsFor: 1 }

const eliminatedBy = (matches: AllMatch[]) => cupEliminatedByOf(cupSeasonsOf(matches, current))

describe('cupEliminatedByOf', () => {
  it('counts per season the club that beat us last, a lost final and a lost shoot-out too', () => {
    expect(
      eliminatedBy([
        cup('2011/12', '2012-01-31', 'Kwartfinale', 'Testdorp FC'),
        cup('2011/12', '2012-03-21', 'Halve finale', 'Proefstad', lost),
        cup('1992/93', '1993-05-20', 'Finale', 'Proefstad', lost),
        cup('2012/13', '2012-12-19', 'Derde ronde', 'Oefenstad FC', {
          goalsAgainst: 2,
          goalsFor: 2,
          penaltiesAgainst: 7,
          penaltiesFor: 6,
        }),
      ]),
    ).toEqual([
      { name: 'Proefstad', seasons: 2, slug: 'proefstad' },
      { name: 'Oefenstad FC', seasons: 1, slug: 'oefenstad-fc' },
    ])
  })

  it('counts the semi-final for a season that ends in the Verliezersfinale, as in 1997/98', () => {
    expect(
      eliminatedBy([
        cup('1997/98', '1998-05-07', 'Halve finale', 'Ajax Proef', lost),
        cup('1997/98', '1998-05-14', 'Verliezersfinale', 'FC Twente Proef', { goalsAgainst: 1, goalsFor: 3 }),
      ]),
    ).toEqual([{ name: 'Ajax Proef', seasons: 1, slug: 'ajax-proef' }])
  })

  it('counts nothing for a cup we won, a cup still going, a match without a result or a cancelled one', () => {
    expect(
      eliminatedBy([
        cup('2008/09', '2009-04-19', 'Finale', 'Proefstad', {
          goalsAgainst: 2,
          goalsFor: 2,
          penaltiesAgainst: 4,
          penaltiesFor: 5,
        }),
        cup(current, '2026-10-28', 'Eerste ronde', 'Proefstad'),
        cup(current, '2026-12-16', 'Tweede ronde', 'Testdorp FC', {
          goalsAgainst: null,
          goalsFor: null,
          status: 'scheduled',
        }),
        cup('2016/17', '2016-10-26', 'Tweede ronde', 'Proefstad', {
          goalsAgainst: null,
          goalsFor: null,
          status: 'result_unknown',
        }),
        cup('2020/21', '2021-01-20', 'Achtste finale', 'Proefstad', { ...lost, status: 'cancelled' }),
      ]),
    ).toEqual([])
  })

  it('counts the current season once we are out of it', () => {
    expect(
      eliminatedBy([
        cup(current, '2026-10-28', 'Eerste ronde', 'Testdorp FC'),
        cup(current, '2026-12-16', 'Tweede ronde', 'Proefstad', lost),
      ]),
    ).toEqual([{ name: 'Proefstad', seasons: 1, slug: 'proefstad' }])
  })

  it('counts a club by its club, under the name Tegenstanders gives it, whatever its name that day', () => {
    expect(
      eliminatedBy([
        cup('1999/00', '2000-02-01', 'Kwartfinale', 'Proefstad', { ...lost, opponent: 'Proefstad Lwd.' }),
        cup('2003/04', '2004-02-01', 'Kwartfinale', 'Proefstad', { ...lost, opponent: 'Proefstad *' }),
      ]),
    ).toEqual([{ name: 'Proefstad', seasons: 2, slug: 'proefstad' }])
  })

  it('puts the most first, and on an equal number the clubs by name', () => {
    expect(
      eliminatedBy([
        cup('2001/02', '2002-02-01', 'Kwartfinale', 'Zuiderdorp', lost),
        cup('2002/03', '2003-02-01', 'Kwartfinale', 'Zuiderdorp', lost),
        cup('2003/04', '2004-02-01', 'Kwartfinale', 'Avondstad', lost),
        cup('2004/05', '2005-02-01', 'Kwartfinale', 'Avondstad', lost),
        cup('2005/06', '2006-02-01', 'Kwartfinale', 'Middendorp', lost),
        cup('2006/07', '2007-02-01', 'Kwartfinale', 'Middendorp', lost),
        cup('2007/08', '2008-02-01', 'Kwartfinale', 'Middendorp', lost),
        cup('2009/10', '2010-02-01', 'Kwartfinale', 'Oosterdorp', lost),
        cup('2010/11', '2011-02-01', 'Kwartfinale', 'Bergdorp', lost),
      ]).map(({ name, seasons }) => `${name} ${seasons}`),
    ).toEqual(['Middendorp 3', 'Avondstad 2', 'Zuiderdorp 2', 'Bergdorp 1', 'Oosterdorp 1'])
  })
})
