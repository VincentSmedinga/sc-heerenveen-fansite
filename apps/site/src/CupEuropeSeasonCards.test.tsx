import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CupSeason, EuropeSeason } from './cup-europe-seasons'
import type { AllMatch } from './matches'

import { CupBySeasonCard, EuropeBySeasonCard } from './CupEuropeSeasonCards'
import { matchPageKey } from './match-pages'
import { earlierResults } from './test-results'
import { withoutIcons } from './without-icons'

const [, , cupDefeat] = earlierResults as [AllMatch, AllMatch, AllMatch]

const lastMatch = (season: string, own: Partial<AllMatch> = {}): AllMatch => ({
  ...cupDefeat,
  home: true,
  season,
  ...own,
})

/** A season we went out of the cup in, in `round`, with `last` as the match that did it. */
const lostSeason = (season: string, round: string, own: Partial<AllMatch>, line: string): CupSeason => {
  const last = lastMatch(season, { round, ...own })

  return { last, outBy: last, outIn: round, progress: { kind: 'text', text: line }, season }
}

const cupSeasons: CupSeason[] = [
  {
    last: lastMatch('2008/09', {
      extraTime: true,
      goalsAgainst: 2,
      goalsFor: 2,
      opponent: 'Testdorp FC',
      penaltiesAgainst: 4,
      penaltiesFor: 5,
      round: 'Finale',
    }),
    outBy: undefined,
    outIn: undefined,
    progress: { kind: 'text', text: 'Gewonnen' },
    season: '2008/09',
  },
  {
    last: undefined,
    outBy: undefined,
    outIn: undefined,
    progress: { kind: 'text', text: 'Nog bezig' },
    season: '2026/27',
  },
  lostSeason(
    '2001/02',
    'Achtste finale',
    { extraTime: true, goalsAgainst: 3, goalsFor: 2, opponent: 'Quick Proef' },
    'Uitgeschakeld in de achtste finale',
  ),
  // The line of Wikipedia ends with an asterisk.
  lostSeason(
    '1992/93',
    'Finale',
    { goalsAgainst: 6, goalsFor: 2, opponent: 'Voorbeeld United *' },
    'Verloren in de finale',
  ),
]

const matchPages = new Map([
  [matchPageKey(cupSeasons[0]!.last!), { href: '/wedstrijden/2008-09/finale', live: false, preview: false }],
])

const cupCard = (without: string[] = ['2007/08', '2010/11']) =>
  withoutIcons(
    renderToStaticMarkup(
      <CupBySeasonCard current="2026/27" matchPages={matchPages} seasons={cupSeasons} without={without} />,
    ),
  )

const europeSeasons: EuropeSeason[] = [
  { progress: { kind: 'text', text: 'Groepsfase' }, season: '2008/09', tournaments: ['Intertoto Cup', 'UEFA Cup'] },
  { progress: { kind: 'unnamed' }, season: '2000/01', tournaments: ['Champions League'] },
]

const europeCard = () =>
  withoutIcons(renderToStaticMarkup(<EuropeBySeasonCard current="2026/27" seasons={europeSeasons} />))

/** The text of each cell of each row of the table, as the eye and a screen reader get it. */
const rowsOf = (html: string) =>
  [...(html.match(/<tbody>(.*?)<\/tbody>/s)?.[1] ?? '').matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...(row ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
  )

const rowLinksOf = (html: string) =>
  [...html.matchAll(/<th scope="row"><a [^>]*href="([^"]+)"/g)].map(([, href]) => href)

const footnote = 'Van de Europese wedstrijden tot en met 2006/07 kennen we de ronde niet.'

describe('the card Per seizoen on Beker', () => {
  it('has the heading Per seizoen of level 2 with its anchor, and a caption that says what it counts', () => {
    const html = cupCard()

    expect(html).toMatch(/<h2[^>]* id="per-seizoen"[^>]*>(?:<[^>]+>)*Per seizoen/)
    expect(html).toContain('De seizoenen van sc Heerenveen in de KNVB Beker')
    expect(html).toContain('<p class="hf-meta">Alleen de beker')
  })

  it('links each season to its cup results, without an anchor when none is played yet', () => {
    expect(rowLinksOf(cupCard())).toEqual([
      '/wedstrijden/2008-09#uitslagen-knvb-beker',
      '/wedstrijden',
      '/wedstrijden/2001-02#uitslagen-knvb-beker',
      '/wedstrijden/1992-93#uitslagen-knvb-beker',
    ])
    // The link says where it goes, and the screen shows only the season.
    expect(cupCard()).toContain('<span class="hf-visually-hidden">Uitslagen in de beker van </span>')
  })

  it('says per season how far we got and the last match of ours at home, with the shoot-out', () => {
    const rows = rowsOf(cupCard())

    // The shoot-out is short for the eye and in full for a screen reader.
    expect(rows[0]).toEqual([
      'Uitslagen in de beker van 2008/09',
      'Gewonnen',
      'Testdorp FC thuis 2–2, 2 tegen 2, na verlenging, na strafschoppen 5 tegen 4, gewonnen (5–4\u00a0n.s.), KNVB Beker 2008/09',
    ])
    expect(rows[1]).toEqual(['Uitslagen in de beker van 2026/27', 'Nog bezig', 'Nog niet gespeeld'])
  })

  it('puts the home club first for an away match, and names the stadium on neutral ground', () => {
    const away = (own: Partial<AllMatch>) => {
      const last = lastMatch('2008/09', { goalsAgainst: 0, goalsFor: 3, home: false, neutral: false, ...own })
      const season = { ...cupSeasons[0]!, last }

      return rowsOf(
        withoutIcons(
          renderToStaticMarkup(
            <CupBySeasonCard current="2026/27" matchPages={new Map()} seasons={[season]} without={[]} />,
          ),
        ),
      )[0]?.[2]
    }
    const shootOut = { extraTime: true, goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }

    expect(away({ opponent: 'Testdorp FC' })).toBe('Testdorp FC uit 0–3, 0 tegen 3, gewonnen, KNVB Beker 2008/09')
    expect(away({ opponent: 'Testdorp FC', ...shootOut })).toBe(
      'Testdorp FC uit 2–2, 2 tegen 2, na verlenging, na strafschoppen 4 tegen 5, gewonnen (4–5\u00a0n.s.), KNVB Beker 2008/09',
    )
    expect(away({ neutral: true, opponent: 'Testdorp FC', stadium: 'Teststadion' })).toBe(
      'Testdorp FC (Teststadion) 0–3, 0 tegen 3, gewonnen, KNVB Beker 2008/09',
    )
  })

  it('says only the round we went out in, with a capital, and Finale for a lost final', () => {
    const rows = rowsOf(cupCard())

    expect(rows.map((row) => row[1])).toEqual(['Gewonnen', 'Nog bezig', 'Achtste finale', 'Finale'])
    expect(cupCard()).not.toMatch(/Uitgeschakeld in de|Verloren in de/)
  })

  it('writes n.v. after extra time and n.s. after a shoot-out, without n.v., in full for a screen reader', () => {
    const html = cupCard()

    expect(rowsOf(html)[2]?.[2]).toBe(
      'Quick Proef thuis 2–3, 2 tegen 3, na verlenging, verloren\u00a0n.v., KNVB Beker 2001/02',
    )
    expect(html).toContain('<abbr title="Na verlenging">n.v.</abbr>')
    expect(html).toContain('<abbr title="Na strafschoppen">n.s.</abbr>')
    // The shoot-out of 2008/09 was after extra time too, and says no n.v.
    expect(rowsOf(html)[0]?.[2]).not.toContain('n.v.')
  })

  it('gives the full words of only the abbreviations in the table, in a line under it', () => {
    expect(cupCard()).toContain('<p class="hf-meta">n.v. na verlenging, n.s. na strafschoppen</p>')

    const shootOutOnly = renderToStaticMarkup(
      <CupBySeasonCard current="2026/27" matchPages={matchPages} seasons={cupSeasons.slice(0, 2)} without={[]} />,
    )

    expect(shootOutOnly).toContain('>n.s. na strafschoppen</p>')
    expect(shootOutOnly).not.toContain('n.v. na verlenging')

    const neither = renderToStaticMarkup(
      <CupBySeasonCard current="2026/27" matchPages={matchPages} seasons={cupSeasons.slice(3)} without={[]} />,
    )

    expect(neither).not.toMatch(/na verlenging|na strafschoppen/)
  })

  it('links a last match with a page of its own, and names the season in the link', () => {
    const html = cupCard()

    expect(html).toContain('href="/wedstrijden/2008-09/finale"')
    expect(html).toContain('<span class="hf-visually-hidden">, KNVB Beker 2008/09</span></a>')
    // The match without a page is text alone.
    expect(html.match(/<a class="hf-short-match-link"/g)).toHaveLength(1)
  })

  it('says how far the old seasons got, in words, with no footnote about a round without a name', () => {
    const html = cupCard()

    expect(rowsOf(html)[3]).toEqual([
      'Uitslagen in de beker van 1992/93',
      'Finale',
      'Voorbeeld United thuis 2–6, 2 tegen 6, verloren, KNVB Beker 1992/93',
    ])
    expect(html).not.toContain(footnote)
    expect(html).not.toMatch(/Wedstrijd \d/)
  })

  it('says the result is unknown for a last match without one', () => {
    const html = renderToStaticMarkup(
      <CupBySeasonCard
        current="2026/27"
        matchPages={new Map()}
        seasons={[
          {
            last: lastMatch('2016/17', { goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
            outBy: undefined,
            outIn: undefined,
            progress: { kind: 'unknown' },
            season: '2016/17',
          },
        ]}
        without={[]}
      />,
    )

    expect(rowsOf(html)[0]).toEqual([
      'Uitslagen in de beker van 2016/17',
      '–niet bekend',
      'Voorbeeld United thuis, uitslag onbekend',
    ])
    expect(html).toContain('Een streepje: hoe ver we kwamen weten we niet.')
    expect(html).not.toContain(footnote)
  })

  it('puts the last match behind Toon meer', () => {
    const html = cupCard()

    expect(html).toContain('class="hf-data-table-more hf-flow"')
    expect(html.match(/<th class="hf-more-column"[^>]*>(.*?)<\/th>/)?.[1]).toBe('Laatste wedstrijd')
  })

  it('names the seasons without a cup match under the table, and says nothing when there is none', () => {
    expect(cupCard()).toContain('Van 2007/08 en 2010/11 hebben we geen bekerwedstrijden.')
    expect(cupCard([])).not.toContain('geen bekerwedstrijden')
  })

  it('is left out without a cup match', () => {
    expect(
      renderToStaticMarkup(<CupBySeasonCard current="2026/27" matchPages={new Map()} seasons={[]} without={[]} />),
    ).toBe('')
  })
})

describe('the card Per seizoen on Europa', () => {
  it('has the heading Per seizoen of level 2 with its anchor, and a link per season to the results of the tournament we played first', () => {
    const html = europeCard()

    expect(html).toMatch(/<h2[^>]* id="per-seizoen"[^>]*>(?:<[^>]+>)*Per seizoen/)
    expect(html).toContain('<p class="hf-meta">Alleen Europa</p>')
    expect(rowLinksOf(html)).toEqual([
      '/wedstrijden/2008-09#uitslagen-intertoto-cup',
      '/wedstrijden/2000-01#uitslagen-champions-league',
    ])
  })

  it('says the tournaments and how far we got, with the footnote for a round without a name', () => {
    const html = europeCard()

    expect(rowsOf(html)).toEqual([
      ['2008/09', 'Intertoto Cup, UEFA Cup', 'Groepsfase'],
      ['2000/01', 'Champions League', `–niet bekend*, ${footnote}`],
    ])
    expect(html).toContain(`<span aria-hidden="true">*</span> ${footnote}`)
  })

  it("says under the table what a dash means, for a season of which we don't know how far we got", () => {
    const html = renderToStaticMarkup(
      <EuropeBySeasonCard
        current="2026/27"
        seasons={[{ progress: { kind: 'unknown' }, season: '2000/01', tournaments: ['Champions League'] }]}
      />,
    )

    expect(html).toContain('Een streepje: hoe ver we kwamen weten we niet.')
    expect(europeCard()).not.toContain('Een streepje: hoe ver we kwamen weten we niet.')
  })

  it('puts the tournament behind Toon meer only where the card is too narrow for it', () => {
    expect(europeCard().match(/<th class="hf-more-narrowest"[^>]*>(.*?)<\/th>/)?.[1]).toBe('Toernooi')
  })

  it('has a row with a vertical ellipsis between two seasons that do not follow each other', () => {
    const gapsOf = (html: string) =>
      [...html.matchAll(/<tr class="hf-data-table-gap">(.*?)<\/tr>/gs)].map(([, row]) => row)
    const gaps = gapsOf(europeCard())

    expect(gaps).toHaveLength(1)
    expect(gaps[0]).toContain('<span aria-hidden="true">⋮</span>')
    expect(gaps[0]).toContain(
      '<span class="hf-visually-hidden">geen Europees voetbal van 2001/02 tot en met 2007/08</span>',
    )
    // The gap stands between the two seasons.
    expect(europeCard().indexOf('2008/09')).toBeLessThan(europeCard().indexOf('geen Europees voetbal'))
    expect(europeCard().indexOf('geen Europees voetbal')).toBeLessThan(europeCard().indexOf('2000/01'))

    const one = renderToStaticMarkup(
      <EuropeBySeasonCard
        current="2026/27"
        seasons={[
          { progress: { kind: 'text', text: 'Groepsfase' }, season: '2010/11', tournaments: ['Europa League'] },
          { progress: { kind: 'text', text: 'Groepsfase' }, season: '2009/10', tournaments: ['Europa League'] },
          { progress: { kind: 'text', text: 'Groepsfase' }, season: '2007/08', tournaments: ['UEFA Cup'] },
        ]}
      />,
    )

    // Seasons that follow each other have no row between them, and one skipped season is named.
    expect(gapsOf(one)).toHaveLength(1)
    expect(one).toContain('<span class="hf-visually-hidden">geen Europees voetbal in 2008/09</span>')
  })

  it('is left out without a European match', () => {
    expect(renderToStaticMarkup(<EuropeBySeasonCard current="2026/27" seasons={[]} />)).toBe('')
  })
})
