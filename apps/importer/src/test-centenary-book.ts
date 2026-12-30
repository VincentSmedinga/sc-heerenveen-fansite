// Made-up files of the centenary book for the tests: two seasons with made-up players,
// clubs and numbers. Nothing here comes from the book: the book has no match on these days.
import type { CentenaryBookMatch, CentenaryBookSeason } from './centenary-book-file.ts'

/** Our made-up players: a goalkeeper, ten field players and two substitutes. */
export const madeUpPlayers = [
  'Ane Keeper',
  'Bauke Back',
  'Cor Centrum',
  'Dirk Dekker',
  'Eelke Flank',
  'Fokke Midden',
  'Gerrit Spil',
  'Hylke Loper',
  'Jan Spits',
  'Klaas Punt',
  'Lolke Vleugel',
  'Meindert Wissel',
  'Nanne Reserve',
] as const

/** A match with eleven starters in a 4-4-2, no substitutions, cards or goals, and a 0-0. */
export function madeUpMatch(match: Partial<CentenaryBookMatch> = {}): CentenaryBookMatch {
  return {
    attendance: 1234,
    cards: [],
    competition: 'Eredivisie',
    date: '1990-09-04',
    goals: [],
    home: true,
    lineup: {
      defenders: ['Bauke Back', 'Cor Centrum', 'Dirk Dekker', 'Eelke Flank'],
      forwards: ['Klaas Punt', 'Lolke Vleugel'],
      goalkeeper: 'Ane Keeper',
      midfielders: ['Fokke Midden', 'Gerrit Spil', 'Hylke Loper', 'Jan Spits'],
    },
    opponent: 'Hoofdstad FC',
    referee: 'De Fluiter',
    result: { against: 0, extraTime: false, for: 0, penalties: null },
    round: null,
    substitutions: [],
    ...match,
  }
}

/**
 * Two made-up seasons. In 1990/91 two league matches, the home match against Hoofdstad FC
 * later than the away match against Havenstad, which it was before in the archive; a 2-1 with
 * a goal against us and a substitution, and a red card without a minute in the other. In
 * 1991/92 a league match against a club the database doesn't have and a cup match.
 */
export function madeUpSeasons(): CentenaryBookSeason[] {
  return [
    {
      matches: [
        madeUpMatch({
          date: '1990-09-16',
          goals: [
            { minute: 12, ours: true, ownGoal: false, penalty: false, player: 'Klaas Punt' },
            { minute: 40, ours: false, ownGoal: false, penalty: false, player: 'Gast Scorer' },
            { minute: 80, ours: true, ownGoal: false, penalty: true, player: 'Meindert Wissel' },
          ],
          result: { against: 1, extraTime: false, for: 2, penalties: null },
          substitutions: [{ in: 'Meindert Wissel', minute: 60, out: 'Lolke Vleugel' }],
        }),
        madeUpMatch({
          attendance: null,
          cards: [
            { kind: 'geel', player: 'Bauke Back' },
            { kind: 'rood', player: 'Cor Centrum' },
          ],
          date: '1990-09-09',
          home: false,
          opponent: 'Havenstad',
          referee: null,
        }),
      ],
      season: '1990/91',
      version: 1,
    },
    {
      matches: [
        madeUpMatch({ competition: 'Eerste divisie', date: '1991-08-25', opponent: 'VV Nieuwdorp' }),
        madeUpMatch({
          competition: 'KNVB Beker',
          date: '1991-10-08',
          goals: [{ minute: 30, ours: true, ownGoal: true, penalty: false, player: 'Gast Pech' }],
          home: false,
          opponent: 'Havenstad',
          result: { against: 0, extraTime: false, for: 1, penalties: null },
          round: 'Vierde ronde',
        }),
      ],
      season: '1991/92',
      version: 1,
    },
  ]
}
