import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { pointsOfSeason, pointsOverSeasons } from './points'
import { matchData } from './test-matches'
import { WeekdaysCard } from './WeekdaysCard'
import { withoutIcons } from './without-icons'

const [first] = matchData.matches
const played = (matchDate: string, values: Partial<PublicMatch> = {}) =>
  ({
    ...first!,
    competition: 'Eredivisie',
    goalsAgainst: 0,
    goalsFor: 1,
    matchDate,
    status: 'played',
    ...values,
  }) as PublicMatch

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) =>
  // Each word of a row header stands in a span that keeps it whole (#2747), and a day has its
  // first two letters too, for a narrow card (#2976).
  withoutIcons(renderToStaticMarkup(element))
    .replaceAll(
      /<span class="hf-data-table-row-long">([^<]*)<\/span><span aria-hidden="true" class="hf-data-table-row-short">[^<]*<\/span>/g,
      '$1',
    )
    .replaceAll(/<span class="hf-data-table-whole">([^<]*)<\/span>/g, '$1')
const plain = (markup: string) => markup.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

describe('the card Speelmoment', () => {
  const matches = [played('2026-10-24'), played('2026-10-25')]

  it('has a caption, the day as the header of its row and a legend with the short columns', () => {
    const card = html(<WeekdaysCard competition="all" matches={matches} />)

    expect(card).toContain(
      '<caption class="hf-visually-hidden">De uitslagen van sc Heerenveen per dag van de week dit seizoen',
    )
    expect(card).toContain('<th scope="row">Zaterdag</th>')
    expect(card).toContain('<th scope="row">Zondag</th>')
    expect(plain(card)).toContain('gespeeld winst gelijk verlies punten per wedstrijd')
    expect(card).toContain('id="speelmoment"')
    expect(plain(card)).toContain('Speelmoment')
  })

  it('has no points per match for a cup match, and a column for them without', () => {
    const cup = [...matches, played('2026-10-28', { competition: 'KNVB Beker' })]

    expect(html(<WeekdaysCard competition="all" matches={cup} />)).not.toContain('punten per wedstrijd')
    expect(html(<WeekdaysCard competition="league" matches={cup} />)).toContain('punten per wedstrijd')
  })

  it('says under the table which matches it counts', () => {
    expect(plain(html(<WeekdaysCard competition="league" matches={matches} />))).toContain(
      'Telt de gespeelde wedstrijden met een uitslag in de Eredivisie.',
    )
  })

  it('has no switch and no list without a single known kick-off, and shows the days', () => {
    const card = html(
      <WeekdaysCard
        competition="all"
        matches={[played('2026-10-24', { kickoffAt: null }), played('2026-10-25', { kickoffAt: null })]}
      />,
    )

    expect(card).not.toContain('<select')
    expect(card).not.toContain('Welke tabel')
    expect(card).not.toContain('role="status"')
    expect(card).toContain('<th scope="row">Zaterdag</th>')
    expect(card).not.toContain('aftraptijd')
  })

  it('shows the days with all times, and controls that only keep their place, before it is live', () => {
    const card = html(<WeekdaysCard competition="all" matches={matches} />)

    // The class hides them until the page is live: a link further down stays in place (#2747).
    expect(card.match(/hf-awaits-script/g)).toHaveLength(2)
    expect(card).toContain('role="status"')
    expect(card).toContain('<th scope="row">Zaterdag</th>')
  })

  it('says of how many matches it does not know the day', () => {
    const card = plain(html(<WeekdaysCard competition="all" matches={[...matches, played('')]} />))

    expect(card).toContain('Van 1 van de 3 wedstrijden kennen we de dag niet.')
  })

  it('says the rule of the points when a season gave two for a win', () => {
    const early = [{ ...played('1993-10-23'), season: '1993/94' }]

    expect(
      plain(
        html(<WeekdaysCard competition="league" matches={early} points={pointsOfSeason('1993/94')} season="1993/94" />),
      ),
    ).toContain('Punten: 2 voor winst en 1 voor gelijk.')
    // The sentence is part of the one line at the foot of the card, not a paragraph of its own.
    expect(
      html(<WeekdaysCard competition="league" matches={early} points={pointsOfSeason('1993/94')} season="1993/94" />),
    ).toContain('in de Eredivisie. Punten: 2 voor winst en 1 voor gelijk.</p>')
    expect(
      plain(
        html(<WeekdaysCard competition="league" matches={early} points={pointsOverSeasons(early)} since="1993/94" />),
      ),
    ).toContain('Punten: 3 voor winst en 1 voor gelijk, ook tot en met')
    expect(plain(html(<WeekdaysCard competition="league" matches={matches} />))).not.toContain('Punten:')
  })

  it('names a season that is over, and is a sentence without a table when there is no result', () => {
    expect(html(<WeekdaysCard competition="all" matches={[]} season="2007/08" />)).toContain(
      'Van 2007/08 hebben we geen uitslagen.',
    )
    expect(html(<WeekdaysCard competition="all" matches={[]} />)).not.toContain('<table')
    expect(html(<WeekdaysCard competition="all" matches={matches} season="2007/08" />)).toContain('in 2007/08')
    expect(html(<WeekdaysCard competition="all" matches={[]} />)).not.toContain('data-hf-card-share')
  })
})
