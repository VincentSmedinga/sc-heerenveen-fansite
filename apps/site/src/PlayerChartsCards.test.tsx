import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { HowHePlayed, HowPerMatch } from './player-charts'

import {
  howSentence,
  PlayerHowCard,
  PlayerQuartersCard,
  PlayerRecordCard,
  PlayerSeasonBarsCard,
  rowSentence,
} from './PlayerChartsCards'
import { withoutIcons } from './without-icons'

/** The words of the legend of the card Basis of bank, in their order. */
const legendOf = (html: string) =>
  [...html.matchAll(/<span class="hf-match-bars-legend-item"><span [^>]*><\/span>([^<]+)<\/span>/g)].map(
    ([, word]) => word,
  )

const goalsLink = {
  href: (season: string) => `/spelers/doelpunten/${season.replace('/', '-')}`,
  prefix: 'Doelpunten van',
} as const

describe('PlayerChartsCards', () => {
  it('gives each season as a link with its number as text', () => {
    const html = withoutIcons(
      renderToStaticMarkup(
        <PlayerSeasonBarsCard
          bars={{ kind: 'goals', rows: [{ season: '2003/04', value: 19 }], title: 'Doelpunten per seizoen' }}
          seasonLink={goalsLink}
        />,
      ),
    )

    expect(html).toContain('Doelpunten per seizoen')
    expect(html).toContain(
      '<a href="/spelers/doelpunten/2003-04"><span class="hf-visually-hidden">Doelpunten van </span>2003/04</a>',
    )
    expect(html).toContain('<span class="hf-bar-list-value">19</span>')
  })

  it('keeps a season without a page as plain text', () => {
    const html = renderToStaticMarkup(
      <PlayerSeasonBarsCard
        bars={{ kind: 'goals', rows: [{ season: '1989/90', value: 3 }], title: 'Doelpunten per seizoen' }}
        seasonLink={{ href: () => undefined, prefix: 'Doelpunten van' }}
      />,
    )

    expect(html).toContain('<span class="hf-bar-list-label">1989/90</span>')
    expect(html).not.toContain('<a ')
  })

  it('links the season of each row of Basis of bank to its Speeltijd, when it has a page', () => {
    const html = renderToStaticMarkup(
      <PlayerHowCard
        how={how({})}
        perMatch={{
          places: 12,
          rows: [
            { label: '2003/04', places: ['not-played'] },
            { label: '2004/05', text: 'geen opstellingen' },
          ],
        }}
        seasonLink={{
          href: (season) => (season === '2003/04' ? '/spelers/speeltijd/2003-04' : undefined),
          prefix: 'Speeltijd van',
        }}
      />,
    )

    expect(html).toContain(
      '<a href="/spelers/speeltijd/2003-04"><span class="hf-visually-hidden">Speeltijd van </span>2003/04</a>',
    )
    expect(html.match(/<a /gu)).toHaveLength(1)
  })

  it('puts the matches behind each number, says what both are and reads them as one sentence', () => {
    const html = renderToStaticMarkup(
      <PlayerSeasonBarsCard
        bars={{
          kind: 'goals',
          rows: [
            { matches: 38, season: '2003/04', value: 16 },
            { season: '2004/05', value: 1 },
          ],
          title: 'Doelpunten per seizoen',
        }}
        seasonLink={goalsLink}
      />,
    )

    expect(html).toContain('<span aria-hidden="true" class="hf-bar-list-total">/38</span>')
    expect(html).toContain('<span class="hf-visually-hidden">16 doelpunten in 38 wedstrijden</span>')
    expect(html).toContain('Doelpunten / gespeelde wedstrijden')
  })

  it('reads the clean sheets as keer de nul, and has no line without a total', () => {
    const card = (matches: number | undefined) =>
      renderToStaticMarkup(
        <PlayerSeasonBarsCard
          bars={{ kind: 'cleanSheets', rows: [{ matches, season: '2003/04', value: 6 }], title: 'De nul per seizoen' }}
          seasonLink={goalsLink}
        />,
      )

    expect(card(33)).toContain('6 keer de nul in 33 wedstrijden')
    expect(card(33)).toContain('De nul / gespeelde wedstrijden')
    expect(card(undefined)).not.toContain('gespeelde wedstrijden')
  })

  describe('the matches of a defender against the season of the club (#2784)', () => {
    const card = (rows: Parameters<typeof PlayerSeasonBarsCard>[0]['bars']['rows']) =>
      renderToStaticMarkup(
        <PlayerSeasonBarsCard
          bars={{ kind: 'played', rows, title: 'Wedstrijden per seizoen' }}
          seasonLink={goalsLink}
        />,
      )
    const gapped = { matches: 36, noLineUp: 8, recorded: 28, season: '1993/94', toPlay: 0, value: 3 }
    const going = { matches: 19, noLineUp: 0, recorded: 19, season: '2026/27', toPlay: 18, value: 19 }

    it('reads the number, the matches and what we miss or what is to come as one sentence', () => {
      const html = card([gapped, going])

      expect(html).toContain('3 wedstrijden gespeeld van 36, van 8 geen opstelling')
      expect(html).toContain('19 wedstrijden gespeeld van 19, nog 18 te spelen')
      expect(html).toContain('Wedstrijden / gespeelde wedstrijden')
      expect(html).toContain('class="hf-bar-list-unknown"')
      expect(html).toContain('class="hf-bar-list-to-play"')
    })

    it('names only the parts the card has in its key, and says for how many matches we miss the line-up', () => {
      const words = (html: string) =>
        [...html.matchAll(/hf-bar-list-legend-item"><span [^>]*><\/span>([^<]+)</g)].map(([, word]) => word)

      expect(words(card([gapped, going]))).toEqual(['Geen opstelling', 'Nog te spelen'])
      expect(words(card([going]))).toEqual(['Nog te spelen'])
      expect(card([{ ...going, toPlay: 0 }])).not.toContain('hf-bar-list-legend')
      expect(card([gapped, going])).toContain('Van 8 van de 55 wedstrijden kennen we de opstelling niet.')
      expect(card([going])).not.toContain('kennen we')
    })

    it('counts per season under the card what the two parts of the tracks show (#2795)', () => {
      const early = { matches: 40, noLineUp: 3, recorded: 37, season: '1994/95', toPlay: 0, value: 20 }
      const html = card([gapped, early, going])

      expect(html).toContain('Geen opstelling: 8 in 1993/94 en 3 in 1994/95. Nog te spelen: 18 in 2026/27.')
      // As in the track, a line-up can't be missing of a match he played.
      expect(card([{ ...early, value: 39 }])).toContain('Geen opstelling: 1 in 1994/95.')
      expect(card([{ ...going, toPlay: 0 }])).not.toContain('Geen opstelling:')
      expect(card([{ ...going, toPlay: 0 }])).not.toContain('Nog te spelen:')
    })

    it('has no track or total for a season we don’t fully know, and says what we miss', () => {
      const html = card([gapped, { missingLeague: { played: 38, unknown: 34 }, season: '1991/92', value: 4 }])
      const rows = [...html.matchAll(/<li class="hf-bar-list-row">.*?<\/li>/g)].map(([row]) => row)

      expect(rows[1]).not.toContain('hf-bar-list-whole')
      expect(rows[1]).toContain('<span class="hf-bar-list-number">4</span>')
      expect(html).toContain('Van 34 van de 38 competitiewedstrijden van 1991/92 kennen we de uitslag niet.')
    })
  })

  it('splits the quarters over two tables, a half each, with one legend under them', () => {
    const html = renderToStaticMarkup(
      <PlayerQuartersCard quarters={{ counts: [1, 1, 1, 1, 1, 0], total: 5, unknown: 0 }} />,
    )

    expect(html.match(/<table/gu)).toHaveLength(2)
    expect(html).toContain('de eerste helft, van minuut 1 tot en met 45</caption>')
    expect(html).toContain('de tweede helft, van minuut 46 tot en met 90</caption>')
    expect(html.match(/hf-bar-legend/gu)).toHaveLength(1)
    expect(html).toContain('hf-card-columns-compact')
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

  it.each([
    ['outside the squad', false, 'Wanneer hij scoorde'],
    ['in the squad', true, 'Wanneer hij scoort'],
  ])('names the card of the quarters after a player %s, with one id', (_, inSquadNow, title) => {
    const html = renderToStaticMarkup(
      <PlayerQuartersCard inSquadNow={inSquadNow} quarters={{ counts: [1, 1, 1, 1, 1, 0], total: 5, unknown: 0 }} />,
    )

    // The card is named by its heading, so a screen reader hears the same title.
    expect(html).toMatch(/^<section[^>]*aria-labelledby="wanneer-hij-scoort"/)
    expect(html).toMatch(new RegExp(`<h2[^>]*id="wanneer-hij-scoort"[^>]*>${title}</h2>`))
  })

  it('puts every card on the soft surface of the side column', () => {
    const cards = [
      <PlayerSeasonBarsCard
        bars={{ kind: 'goals', rows: [{ season: '2003/04', value: 19 }], title: 'Doelpunten per seizoen' }}
        key="seasons"
        seasonLink={goalsLink}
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

  it('says in one line that it counts all competitions, on a page with a choice (#2705)', () => {
    const card = renderToStaticMarkup(
      <PlayerRecordCard hasChoice record={{ draws: 1, losses: 1, title: 'Uitslagen', wins: 2 }} />,
    )

    expect(card).toContain(
      'Alle competities, ook bij een andere keuze. Telt de wedstrijden waarvan we de opstelling hebben.',
    )
  })

  it('has no bar with up to 3 matches, only the sentence and the line, and a bar from 4 on', () => {
    const card = (wins: number) =>
      renderToStaticMarkup(<PlayerRecordCard record={{ draws: 1, losses: 1, title: 'Uitslagen', wins }} />)

    expect(card(1)).not.toContain('hf-split-bar')
    expect(card(1)).toContain('1 gewonnen, 1 gelijk en 1 verloren.')
    expect(card(1)).toContain('Telt de wedstrijden waarvan we de opstelling hebben.')
    expect(card(2)).toContain('hf-split-bar')
  })

  it('shows a season without a figure with a dash and the word, never a nought (#2608)', () => {
    const html = renderToStaticMarkup(
      <PlayerSeasonBarsCard
        bars={{
          kind: 'cleanSheets',
          rows: [{ season: '2002/03', value: undefined }],
          title: 'De nul per seizoen',
        }}
        seasonLink={goalsLink}
      />,
    )

    expect(html).toContain('<span aria-hidden="true">–</span><span class="hf-visually-hidden">niet bekend</span>')
    expect(html).not.toContain('hf-bar-list-track')
  })

  it('shows the three results as numbers in the bar, which is hidden from a screen reader', () => {
    const html = renderToStaticMarkup(
      <PlayerRecordCard record={{ draws: 23, losses: 25, title: 'Uitslagen met hem in het veld', wins: 52 }} />,
    )

    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers hf-split-bar-lettered">')
    expect(html).toContain(
      '<span class="hf-split-bar-part hf-chart-tone-positive" style="--hf-split-bar-count:52">W 52</span>',
    )
    expect(html).not.toContain('hf-split-bar-legend')
  })
})

const how = (extra: Partial<HowHePlayed>): HowHePlayed => ({
  benched: 0,
  cameOn: 8,
  counted: 100,
  played: 100,
  playedBeforeBench: false,
  sentOff: 0,
  substituted: 18,
  whole: 74,
  ...extra,
})

describe('the card Basis of bank', () => {
  /** The numbers of the bar, each with its tone, in the order of the bar. */
  const barOf = (html: string) =>
    [...html.matchAll(/class="hf-split-bar-part ([^"]+)"[^>]*>(\d+)</g)].map(([, tone, n]) => `${tone} ${n}`)

  it('has a bar with numbers and one legend under it, both hidden from a screen reader, and the numbers as hidden text', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ cameOn: 9, sentOff: 2, whole: 71 })} />)

    expect(html).toMatch(/<h2[^>]*id="basis-of-bank"[^>]*>Basis of bank<\/h2>/)
    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers">')
    expect(barOf(html)).toEqual([
      'hf-split-bar-tone-whole 71',
      'hf-split-bar-tone-substituted 18',
      'hf-split-bar-tone-came-on 9',
      'hf-split-bar-tone-sent-off 2',
    ])
    expect(html).toContain('<div aria-hidden="true" class="hf-match-bars-legend">')
    expect(html.match(/hf-match-bars-legend"/g)).toHaveLength(1)
    expect(legendOf(html)).toEqual(['De hele wedstrijd', 'Gewisseld', 'Ingevallen', 'Weggestuurd'])
    expect(html).toMatch(
      /<p class="[^"]*hf-visually-hidden[^"]*">De hele wedstrijd 71, gewisseld 18, ingevallen 9, weggestuurd 2\.<\/p>/,
    )
    expect(html).not.toContain('speelde hij de hele wedstrijd')
  })

  it('has a grey part for the matches on the bench, last in the bar and the sentence, with Op de bank', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ benched: 11 })} />)

    expect(barOf(html).at(-1)).toBe('hf-split-bar-tone-theirs 11')
    expect(legendOf(html)).toEqual(['De hele wedstrijd', 'Gewisseld', 'Ingevallen', 'Op de bank'])
    expect(html).toContain('De hele wedstrijd 74, gewisseld 18, ingevallen 8, op de bank 11.')
    expect(html).not.toContain('Wie op de bank zat')
  })

  it('has no grey part and no Op de bank when he never stayed on the bench', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ playedBeforeBench: true })} />)

    expect(html).not.toContain('theirs')
    expect(html).not.toContain('Op de bank')
    expect(html).not.toContain('op de bank')
    expect(html).not.toContain('Wie op de bank zat')
  })

  it('says since when we know the bench, when it also counts matches from before', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ benched: 3, playedBeforeBench: true })} />)

    expect(html).toContain('Wie op de bank zat, weten we sinds 2020/21.')
  })

  it('says both what limits the card in one line', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ benched: 3, played: 131, playedBeforeBench: true })} />)

    expect(html).toContain(
      '>Wie op de bank zat, weten we sinds 2020/21. Van 31 van de 131 wedstrijden kennen we de opstelling niet.</p>',
    )
  })

  it('keeps a bar with one part a bar', () => {
    const html = renderToStaticMarkup(
      <PlayerHowCard how={how({ cameOn: 0, counted: 30, substituted: 0, whole: 30 })} />,
    )

    expect(barOf(html)).toEqual(['hf-split-bar-tone-whole 30'])
    expect(html).toContain('De hele wedstrijd 30.')
  })

  it('leaves Weggestuurd out of the bar, the legend and the sentence when it never happened', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} />)

    expect(html).not.toContain('sent-off')
    expect(html).not.toContain('Weggestuurd')
    expect(html).not.toContain('weggestuurd')
  })

  it('leaves a part of 0 out of the sentence, and starts with a capital whichever part is first', () => {
    expect(howSentence(how({ benched: 1, cameOn: 4, substituted: 0, whole: 0 }))).toBe('Ingevallen 4, op de bank 1.')
  })

  it('says how many of his matches it counts when a season has the figures of Wikipedia, and nothing when all are counted', () => {
    expect(renderToStaticMarkup(<PlayerHowCard how={how({ played: 131 })} />)).toContain(
      'Van 31 van de 131 wedstrijden kennen we de opstelling niet.',
    )
    expect(renderToStaticMarkup(<PlayerHowCard how={how({})} />)).not.toContain('kennen we')
  })
})

describe('the rows per match of the card Basis of bank', () => {
  const perMatch: HowPerMatch = {
    places: 34,
    rows: [
      { label: '2005/06', places: [{ height: 1, tone: 'whole' }, 'not-played', 'no-line-up'] },
      { label: '2007/08', text: 'geen opstellingen' },
      { label: '2026/27', places: [{ height: 0.5, tone: 'came-on' }] },
    ],
  }

  it('puts the legend between the bar and the rows, hidden from a screen reader, with no label or table', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} perMatch={perMatch} />)

    expect(html).toMatch(/<div aria-hidden="true" class="hf-match-bars" style="--hf-match-bars-places:34">/)
    expect(html.indexOf('hf-split-bar-numbers')).toBeLessThan(html.indexOf('hf-match-bars-legend"'))
    expect(html.indexOf('hf-match-bars-legend"')).toBeLessThan(html.indexOf('hf-match-bars"'))
    expect(html).not.toContain('Per wedstrijd')
    expect(html).not.toContain('In cijfers per seizoen')
    expect(html).not.toMatch(/<table|<details/)
  })

  it('gives a screen reader a sentence per season with the numbers of its bars', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({})} perMatch={perMatch} />)
    const list = html.match(/<ul class="[^"]*hf-visually-hidden[^"]*">(.*?)<\/ul>/)?.[1] ?? ''

    expect([...list.matchAll(/<li>(.*?)<\/li>/g)].map(([, text]) => text)).toEqual([
      '2005/06: 1 keer de hele wedstrijd, 1 keer niet gespeeld, van 1 wedstrijd geen opstelling.',
      '2007/08: geen opstellingen.',
      '2026/27: 1 keer ingevallen.',
    ])
  })

  it('names the parts of a season in the order of the bar, and leaves a part of 0 out', () => {
    const whole = { height: 1, tone: 'whole' } as const
    const substituted = { height: 0.8, tone: 'substituted' } as const
    const sentOff = { height: 0.3, tone: 'sent-off' } as const

    expect(
      rowSentence({
        label: '2004/05',
        places: ['no-line-up', sentOff, substituted, whole, whole, 'no-line-up', 'no-line-up'],
      }),
    ).toBe(
      '2004/05: 2 keer de hele wedstrijd, 1 keer gewisseld, 1 keer weggestuurd, van 3 wedstrijden geen opstelling.',
    )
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
    // With the bench, Op de bank stands before the words of the rows only.
    expect(legendOf(renderToStaticMarkup(<PlayerHowCard how={how({ benched: 2 })} perMatch={perMatch} />))).toEqual([
      'De hele wedstrijd',
      'Gewisseld',
      'Ingevallen',
      'Op de bank',
      'Niet gespeeld',
      'Geen opstelling',
    ])
  })
})

describe('Basis of bank with minutes nobody knows', () => {
  const perMatch: HowPerMatch = {
    places: 1,
    rows: [{ label: '2003/04', places: [{ height: null, tone: 'came-on' }] }],
    unknownMinutes: 1,
  }

  it('says how many matches, and keys the question mark', () => {
    const html = renderToStaticMarkup(<PlayerHowCard how={how({ cameOn: 1 })} perMatch={perMatch} />)

    expect(html).toContain('Van 1 wedstrijd kennen we de minuten niet.')
    expect(legendOf(html)).toContain('Minuten onbekend')
  })
})
