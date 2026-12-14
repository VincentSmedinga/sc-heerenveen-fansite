import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { HowHePlayed, HowPerMatch } from './player-charts'

import {
  howSentence,
  PlayerHowCard,
  PlayerQuartersCard,
  PlayerRecordCard,
  PlayerSeasonBarsCard,
} from './PlayerChartsCards'
import { withoutIcons } from './without-icons'

/** The words of the legend of the card Hoe hij speelde, in their order. */
const legendOf = (html: string) =>
  [...html.matchAll(/<span class="hf-match-bars-legend-item"><span [^>]*><\/span>([^<]+)<\/span>/g)].map(
    ([, word]) => word,
  )

describe('PlayerChartsCards', () => {
  it('gives each season as a link with its number as text', () => {
    const html = withoutIcons(
      renderToStaticMarkup(
        <PlayerSeasonBarsCard
          address={(season) => `/spelers/${season.replace('/', '-')}`}
          bars={{ kind: 'goals', rows: [{ season: '2003/04', value: 19 }], title: 'Doelpunten per seizoen' }}
        />,
      ),
    )

    expect(html).toContain('Doelpunten per seizoen')
    expect(html).toContain('href="/spelers/2003-04"')
    expect(html).toContain('<span class="hf-bar-list-value">19</span>')
  })

  it('gives the goals per quarter in a table to see and says how many have no minute', () => {
    const html = withoutIcons(
      renderToStaticMarkup(<PlayerQuartersCard quarters={{ counts: [12, 10, 10, 6, 5, 7], total: 52, unknown: 2 }} />),
    )
    const rows = [...html.matchAll(/<tr[^>]*><th scope="row"[^>]*>([^<]+)<\/th><td[^>]*>([^<]+)<\/td><\/tr>/g)]

    expect(rows.map(([, quarter, count]) => `${quarter}: ${count}`)).toEqual([
      '1–15: 12',
      '16–30: 10',
      '31–45: 10',
      '46–60: 6',
      '61–75: 5',
      '76–90: 7',
    ])
    // The figures are text to see: the line that only a screen reader got is gone.
    expect(html).not.toMatch(/<p class="[^"]*hf-visually-hidden/u)
    expect(html).toContain('Van 2 van de 52 doelpunten kennen we de minuut niet.')
  })

  it('puts every card on the soft surface of the side column', () => {
    const cards = [
      <PlayerSeasonBarsCard
        address={() => '#'}
        bars={{ kind: 'goals', rows: [{ season: '2003/04', value: 19 }], title: 'Doelpunten per seizoen' }}
        key="seasons"
      />,
      <PlayerQuartersCard key="quarters" quarters={{ counts: [1, 1, 1, 1, 1, 0], total: 5, unknown: 0 }} />,
      <PlayerRecordCard key="record" record={{ draws: 1, losses: 1, title: 'Uitslagen', wins: 2 }} />,
      <PlayerHowCard how={how({})} key="how" />,
    ]

    for (const card of cards) {
      expect(renderToStaticMarkup(card)).toMatch(/^<section class="hf-card hf-card-soft"/)
    }
  })

  it('leaves the sentence about the minute out when every goal has one', () => {
    const html = renderToStaticMarkup(
      <PlayerQuartersCard quarters={{ counts: [1, 1, 1, 1, 1, 0], total: 5, unknown: 0 }} />,
    )

    expect(html).not.toContain('kennen we de minuut niet')
  })

  it('says the three results in words next to the bar', () => {
    const html = renderToStaticMarkup(
      <PlayerRecordCard record={{ draws: 61, losses: 82, title: 'Uitslagen met hem in het veld', wins: 114 }} />,
    )

    expect(html).toContain('114 gewonnen, 61 gelijk en 82 verloren.')
    expect(html).toContain('Uitslagen met hem in het veld')
  })

  it('shows the three results as numbers in the bar, which is hidden from a screen reader', () => {
    const html = renderToStaticMarkup(
      <PlayerRecordCard record={{ draws: 23, losses: 25, title: 'Uitslagen met hem in het veld', wins: 52 }} />,
    )

    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers">')
    expect(html).toContain(
      '<span class="hf-split-bar-part hf-chart-tone-positive" style="--hf-split-bar-count:52">52</span>',
    )
    expect(html).not.toContain('hf-split-bar-legend')
  })
})

const how = (extra: Partial<HowHePlayed>): HowHePlayed => ({
  cameOn: 8,
  counted: 100,
  played: 100,
  sentOff: 0,
  substituted: 18,
  whole: 74,
  ...extra,
})

describe('the card Hoe hij speelde', () => {
  it('has a bar with numbers and a legend, both hidden from a screen reader, and a sentence with every number', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ cameOn: 9, sentOff: 2, whole: 71 })} />)

    expect(html).toMatch(/<h2[^>]*id="hoe-hij-speelde"[^>]*>Hoe hij speelde<\/h2>/)
    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers">')
    expect(
      [...html.matchAll(/class="hf-split-bar-part ([^"]+)"[^>]*>(\d+)</g)].map(([, tone, n]) => `${tone} ${n}`),
    ).toEqual([
      'hf-split-bar-tone-whole 71',
      'hf-split-bar-tone-substituted 18',
      'hf-split-bar-tone-came-on 9',
      'hf-split-bar-tone-sent-off 2',
    ])
    expect(html).toContain('<div aria-hidden="true" class="hf-match-bars-legend">')
    expect(legendOf(html)).toEqual(['De hele wedstrijd', 'Gewisseld', 'Ingevallen', 'Weggestuurd'])
    expect(html).toContain(
      'In 71 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld, 9 keer viel hij in en 2 keer werd hij weggestuurd.',
    )
  })

  it('leaves Weggestuurd out of the bar, the legend and the sentence when it never happened', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} />)

    expect(html).not.toContain('sent-off')
    expect(html).not.toContain('Weggestuurd')
    expect(html).toContain(
      'In 74 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld en 8 keer viel hij in.',
    )
  })

  it('leaves a part of 0 out of the sentence, as the bar does, with no "en" for one part left', () => {
    expect(howSentence(how({ cameOn: 0, counted: 100, sentOff: 0, substituted: 18, whole: 82 }))).toBe(
      'In 82 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld.',
    )
    expect(howSentence(how({ cameOn: 8, counted: 100, sentOff: 2, substituted: 0, whole: 90 }))).toBe(
      'In 90 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 8 keer viel hij in en 2 keer werd hij weggestuurd.',
    )
    expect(howSentence(how({ cameOn: 0, counted: 30, sentOff: 0, substituted: 0, whole: 30 }))).toBe(
      'In 30 van zijn 30 wedstrijden speelde hij de hele wedstrijd.',
    )
  })

  it('says "1 keer" for a single one', () => {
    expect(howSentence(how({ cameOn: 1, counted: 6, sentOff: 1, substituted: 1, whole: 3 }))).toBe(
      'In 3 van zijn 6 wedstrijden speelde hij de hele wedstrijd. 1 keer werd hij gewisseld, 1 keer viel hij in en 1 keer werd hij weggestuurd.',
    )
  })

  it('says how many of his matches it counts when a season has the figures of Wikipedia, and nothing when all are counted', () => {
    expect(renderToStaticMarkup(<PlayerHowCard how={how({ played: 131 })} />)).toContain(
      'Van 31 van de 131 wedstrijden kennen we de opstelling niet.',
    )
    expect(renderToStaticMarkup(<PlayerHowCard how={how({})} />)).not.toContain('kennen we')
  })
})

describe('the rows per match of the card Hoe hij speelde', () => {
  const perMatch: HowPerMatch = {
    places: 34,
    rows: [
      { label: '2005/06', places: [{ height: 1, tone: 'whole' }, 'not-played', 'no-line-up'] },
      { label: '2007/08', text: 'geen opstellingen' },
      { label: '2026/27', places: [{ height: 0.5, tone: 'came-on' }] },
    ],
    seasons: [
      { how: { cameOn: 0, sentOff: 0, substituted: 18, whole: 70 }, season: '2005/06', someLineups: true },
      { how: { cameOn: 8, sentOff: 0, substituted: 0, whole: 4 }, season: '2026/27', someLineups: false },
    ],
  }

  it('puts the rows under the bar with "Per wedstrijd" above them, all hidden from a screen reader', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} perMatch={perMatch} />)

    expect(html).toContain('<p class="hf-meta" aria-hidden="true"><strong>Per wedstrijd</strong></p>')
    expect(html).toMatch(/<div aria-hidden="true" class="hf-match-bars" style="--hf-match-bars-places:34">/)
    expect(html.indexOf('hf-split-bar-numbers')).toBeLessThan(html.indexOf('Per wedstrijd'))
    expect(html.indexOf('hf-match-bars"')).toBeLessThan(html.indexOf('hf-match-bars-legend'))
    expect(html.indexOf('hf-match-bars-legend')).toBeLessThan(html.indexOf('In 74 van zijn'))
    expect(html).toContain('geen opstellingen')
  })

  it('names Niet gespeeld and Geen opstelling in the legend only when the rows have them', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} perMatch={perMatch} />)

    expect(legendOf(html)).toEqual(['De hele wedstrijd', 'Gewisseld', 'Ingevallen', 'Niet gespeeld', 'Geen opstelling'])

    const played: HowPerMatch = { ...perMatch, rows: [{ label: '2026/27', places: [{ height: 1, tone: 'whole' }] }] }

    expect(legendOf(renderToStaticMarkup(<PlayerHowCard how={how({})} perMatch={played} />))).toEqual([
      'De hele wedstrijd',
      'Gewisseld',
      'Ingevallen',
    ])
  })

  it('has a closed block with the parts per season, the oldest first, the total of the bar, and a footnote', () => {
    const full = renderToStaticMarkup(
      <PlayerHowCard how={how({ counted: 100, substituted: 18, whole: 74 })} perMatch={perMatch} />,
    )
    const html = withoutIcons(full)
    const rows = [...html.matchAll(/<tr[^>]*><th scope="row"[^>]*>(.*?)<\/th>(.*?)<\/tr>/g)].map(
      ([, header, cells]) => [
        header?.replace(/<[^>]+>/g, ''),
        ...[...(cells ?? '').matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => cell),
      ],
    )

    expect(html).toMatch(/<details class="hf-disclosure"><summary>In cijfers per seizoen/)
    expect(html).not.toMatch(/<details[^>]* open/)
    expect(rows).toEqual([
      ['2005/06*, Telt alleen de wedstrijden met een opstelling.', '70', '18', '0', '0'],
      ['2026/27', '4', '0', '8', '0'],
      ['Totaal', '74', '18', '8', '0'],
    ])
    // Gewisseld and Ingevallen are the columns of tableColumns, with their icons and words.
    const head = full.slice(full.indexOf('<thead'), full.indexOf('</thead>'))

    expect([...head.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map(([, cell]) => cell?.replace(/<[^>]+>/g, ''))).toEqual([
      'Seizoen',
      'Hde hele wedstrijd',
      'gewisseld',
      'ingevallen',
      'Wgweggestuurd',
    ])
    expect(head).toContain('hf-match-icon-arrow-out')
    expect(head).toContain('hf-match-icon-arrow-in')
    expect(full.replace(/<[^>]+>/g, '')).toContain(' gewisseld ingevallen. H: de hele wedstrijd · Wg: weggestuurd.')
    expect(html).toContain('Telt alleen de wedstrijden met een opstelling.')
  })
})
