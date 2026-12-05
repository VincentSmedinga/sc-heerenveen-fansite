import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { HowHePlayed } from './player-charts'

import {
  howSentence,
  PlayerHowCard,
  PlayerQuartersCard,
  PlayerRecordCard,
  PlayerSeasonBarsCard,
} from './PlayerChartsCards'
import { withoutIcons } from './without-icons'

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

  it('gives the goals per quarter as text and says how many have no minute', () => {
    const html = withoutIcons(
      renderToStaticMarkup(<PlayerQuartersCard quarters={{ counts: [12, 10, 10, 6, 5, 7], total: 52, unknown: 2 }} />),
    )

    expect(html.replaceAll(/\u2060/gu, '').replaceAll('\u00A0', ' ')).toContain(
      '1–15: 12 · 16–30: 10 · 31–45: 10 · 46–60: 6 · 61–75: 5 · 76–90: 7',
    )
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
    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar-legend">')
    expect(
      [...html.matchAll(/<span class="hf-split-bar-legend-item">.*?<\/span>([^<]+)<\/span>/g)].map(([, word]) => word),
    ).toEqual(['De hele wedstrijd', 'Gewisseld', 'Ingevallen', 'Weggestuurd'])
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
