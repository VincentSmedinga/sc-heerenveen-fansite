import { describe, expect, it } from 'vitest'

import {
  compareCentenaryBook,
  countCentenaryBookSeason,
  formatCentenaryBookCheck,
  statisticsSeasonsOf,
} from './centenary-book-check.ts'
import { madeUpPlayers, madeUpSeasons } from './test-centenary-book.ts'

/** A made-up page of a season, with one table under "Aantal wedstrijden/doelpunten". */
function statisticsPage(rows: readonly (readonly [string, number, number])[]): string {
  return [
    '===Aantal wedstrijden/doelpunten===',
    '{| width=75%',
    '| width=25% align=left valign=top |',
    "'''Competitie'''",
    '{| class="wikitable"',
    '|- valign=top',
    '! width=15% align=center | #',
    '! width=65% align=center | Naam',
    '!AW',
    '! align="center" width="20%" | {{goal}}',
    ...rows.map(
      ([name, matches, goals]) =>
        `|- valign="top"\n| align="center" |1.\n|[[${name}]]\n|${matches}\n| align="center" |${goals}`,
    ),
    '|}',
    '|}',
  ].join('\n')
}

const [season1990] = madeUpSeasons()
const title = 'Sc Heerenveen in het seizoen 1990/91'

describe('the centenary book next to the table of Wikipedia', () => {
  it('counts a starter and a substitute who came on, and our goals but not an own goal', () => {
    const counts = countCentenaryBookSeason(season1990!)

    expect(counts.get('klaas punt')).toEqual({ appearances: 2, goals: 1, name: 'Klaas Punt' })
    expect(counts.get('meindert wissel')).toEqual({ appearances: 1, goals: 1, name: 'Meindert Wissel' })
    expect(counts.has('nanne reserve')).toBe(false)
    expect(countCentenaryBookSeason(madeUpSeasons()[1]!).get('gast pech')).toBeUndefined()
  })

  it('asks for the page of each season', () => {
    expect(statisticsSeasonsOf(madeUpSeasons())).toEqual([
      { competition: 'Eredivisie', season: '1990/91', title },
      { competition: 'Eerste divisie', season: '1991/92', title: 'Sc Heerenveen in het seizoen 1991/92' },
    ])
  })

  it('names each player whose numbers differ, and the players on one side only', () => {
    const rows = madeUpPlayers
      .filter((name) => name !== 'Meindert Wissel')
      .map((name) =>
        name === 'Klaas Punt'
          ? ([name, 2, 2] as const)
          : name === 'Nanne Reserve'
            ? ([name, 1, 0] as const)
            : ([name, 2, 0] as const),
      )
    const checks = compareCentenaryBook(madeUpSeasons(), [
      { competition: 'Eredivisie', kind: 'page', season: '1990/91', text: statisticsPage(rows), title },
    ])

    expect(checks).toHaveLength(1)
    expect(checks[0]?.players).toBe(13)
    // By default only how many: the report on the host is public.
    expect(formatCentenaryBookCheck(checks)).toContain('Verschillen bij 3 van de 13 spelers.')
    for (const name of madeUpPlayers) {
      expect(formatCentenaryBookCheck(checks)).not.toContain(name)
    }
    expect(formatCentenaryBookCheck(checks, { details: true })).toContain(
      [
        '### 1990/91',
        '',
        'Bron: [Sc Heerenveen in het seizoen 1990/91](https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_1990/91) op Wikipedia.',
        '',
        '- Klaas Punt: 2 wedstrijden en 1 doelpunt in het bestand, 2 wedstrijden en 2 doelpunten op Wikipedia.',
        '- Meindert Wissel: 1 wedstrijd en 1 doelpunt in het bestand, 0 wedstrijden en 0 doelpunten op Wikipedia (niet in de tabel).',
        '- Nanne Reserve: 0 wedstrijden en 0 doelpunten in het bestand, 1 wedstrijd en 0 doelpunten op Wikipedia (niet in het bestand).',
      ].join('\n'),
    )
  })

  it('says so when the numbers agree, and when a page cannot be read', () => {
    const rows = [...countCentenaryBookSeason(season1990!).values()].map(
      (player) => [player.name, player.appearances ?? 0, player.goals ?? 0] as const,
    )
    const text = formatCentenaryBookCheck(
      compareCentenaryBook(madeUpSeasons(), [
        { competition: 'Eredivisie', kind: 'page', season: '1990/91', text: statisticsPage(rows), title },
        {
          competition: 'Eerste divisie',
          kind: 'none',
          reason: 'de pagina Sc Heerenveen in het seizoen 1991/92 bestaat niet',
          season: '1991/92',
          title: 'Sc Heerenveen in het seizoen 1991/92',
        },
      ]),
    )

    expect(text).toContain('## Het jubileumboek naast de tabel van Wikipedia')
    expect(text).toContain('Geen verschillen bij de 12 spelers.')
    expect(text).toContain('De tabel is niet te lezen: de pagina Sc Heerenveen in het seizoen 1991/92 bestaat niet.')
  })

  it('writes nothing without files of the book', () => {
    expect(formatCentenaryBookCheck(compareCentenaryBook([], []))).toBe('')
  })
})
