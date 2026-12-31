import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { allPlayersCardLinks, allPlayersColumns } from './all-players-table'
import { AllPlayersCard, GoalkeepersCard, noAssistListSentence, RankingCard } from './RecordFiguresCards'
import { figuresData, noRecords, recordPlayer } from './test-record-figures'
import { withoutIcons } from './without-icons'

const common = { competitions: ['Eredivisie'], figures: figuresData, season: '2025/26' }

const hrefsOf = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gs)].map(([, href, text]) => [href, text!.trim()])

const cards = (competition: 'all' | 'league' = 'all') => [
  ...(Object.keys(allPlayersCardLinks) as (keyof typeof allPlayersCardLinks)[])
    // The minutes per goal are a column of Doelpuntenmakers, not a card of their own (#2484).
    .filter((figure) => figure !== 'cleanSheets' && figure !== 'minutesPerGoal')
    .map((figure) => ({
      figure,
      html: withoutIcons(
        renderToStaticMarkup(<RankingCard {...common} competition={competition} figure={figure as 'assists'} />),
      ),
    })),
  {
    figure: 'cleanSheets' as const,
    html: withoutIcons(renderToStaticMarkup(<GoalkeepersCard {...common} competition={competition} />)),
  },
]

describe('the links of the cards of Speeltijd to the table of all players (#2310)', () => {
  it('gives each card a link with its own text to the column of the card', () => {
    for (const { figure, html } of cards()) {
      const { slug, text } = allPlayersCardLinks[figure]

      expect(hrefsOf(html)).toContainEqual([expect.stringMatching(/\/alle-spelers\?sorteer=/u), text])
      expect(html).toContain(`alle-spelers?sorteer=${slug}"`)
    }
  })

  it('keeps the season and the chosen competition in the address', () => {
    const { html } = cards('league').find(({ figure }) => figure === 'minutes')!

    expect(html).toContain('href="/spelers/speeltijd/2025-26/alle-spelers?competitie=eredivisie&amp;sorteer=minuten"')
  })

  it('gives the texts that differ from each other, each naming the column', () => {
    const texts = Object.values(allPlayersCardLinks).map(({ text }) => text)

    expect(new Set(texts).size).toBe(texts.length)
    expect(texts.every((text) => text.startsWith('Alle spelers op '))).toBe(true)
  })

  it('only links to a value that the page knows', () => {
    const known = allPlayersColumns.map(({ slug }) => slug)

    for (const { slug } of Object.values(allPlayersCardLinks)) {
      expect(known).toContain(slug)
    }
  })

  it('keeps the link out of the image of the share button', () => {
    for (const { html } of cards()) {
      expect(html).toMatch(/<a [^>]*data-hf-card-share-skip=""/u)
    }
  })

  it('has no link on a card without players', () => {
    const empty = renderToStaticMarkup(
      <RankingCard {...common} competition="all" figure="minutes" figures={noRecords} />,
    )

    expect(empty).not.toContain('sorteer=')
  })

  it('gives the table Alle spelers one link, without a sort order', () => {
    const html = withoutIcons(renderToStaticMarkup(<AllPlayersCard {...common} competition="league" />))

    expect(hrefsOf(html)).toContainEqual([
      '/spelers/speeltijd/2025-26/alle-spelers?competitie=eredivisie',
      'Alle cijfers',
    ])
    expect(html).not.toContain('sorteer=')
  })
})

describe('the card Assists under the limit (#2609)', () => {
  const partly = { ...figuresData, players: [recordPlayer(1, 'Jan Aal', { assists: 6, goals: 50 })] }
  const card = (whole: typeof partly) =>
    withoutIcons(renderToStaticMarkup(<RankingCard {...common} competition="all" figure="assists" whole={whole} />))

  it('is no card, and the sentence is the one for the bottom of the page (#2707)', () => {
    expect(card(partly)).toBe('')
    expect(noAssistListSentence({ competition: 'all', figures: partly, whole: partly })).toBe(
      'Van de 50 doelpunten zonder strafschop kennen we er bij 6 de assist.',
    )
  })

  it('is no card without an assist, and names a season that is over', () => {
    const none = { ...figuresData, players: [] }

    expect(noAssistListSentence({ competition: 'all', figures: none, whole: none })).toBe(
      'Er is nog geen assist in de wedstrijdgegevens.',
    )
    expect(noAssistListSentence({ competition: 'all', figures: none, seasonOnImage: '2025/26', whole: none })).toBe(
      'In de wedstrijdgegevens van 2025/26 staat geen assist.',
    )
  })

  it('has the list when the whole season is known well enough', () => {
    expect(card(figuresData)).toContain('<table')
  })
})

describe('a group too large for the top five on a card (#2611)', () => {
  const scorers = (count: number, values: (index: number) => Parameters<typeof recordPlayer>[2]) => ({
    ...figuresData,
    players: Array.from({ length: count }, (_, index) => recordPlayer(index + 1, `Speler ${index + 1}`, values(index))),
  })
  const htmlOf = (figure: 'assists' | 'cards' | 'substituteGoals', figures: typeof figuresData) =>
    withoutIcons(renderToStaticMarkup(<RankingCard {...common} competition="all" figure={figure} figures={figures} />))

  it('says it after the table, in the words of the figure', () => {
    const figures = scorers(9, (index) => ({ yellowCards: index === 0 ? 3 : 1 }))
    const html = htmlOf('cards', figures)

    expect(html).toMatch(/<\/table>.*<p[^>]*>en 8 spelers met één kaart<\/p>/s)
  })

  it('says only the sentence when the first group is already too large', () => {
    const html = htmlOf(
      'assists',
      scorers(6, () => ({ assists: 2 })),
    )

    expect(html).toContain('>6 spelers met 2 assists</p>')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('gaven een assist')
  })

  it('keeps the goals of all substitutes above the sentence', () => {
    const figures = { ...scorers(6, () => ({ substituteGoals: 1 })), goalsFor: 48 }
    const html = htmlOf('substituteGoals', figures)

    expect(html).toContain('Invallers maakten 6 van de 48 doelpunten.')
    expect(html).toContain('>6 spelers met één doelpunt</p>')
    expect(html).not.toContain('<table')
  })
})

describe('the bars of the minutes on the card of Speeltijd (#2784)', () => {
  it('are as long as the share of the playing time, so only every minute fills one', () => {
    const figures = {
      ...figuresData,
      maxMinutes: 1000,
      players: [recordPlayer(1, 'Een Alleen', { minutes: 875 }), recordPlayer(2, 'Twee Alleen', { minutes: 250 })],
    }
    const html = renderToStaticMarkup(<RankingCard {...common} competition="all" figure="minutes" figures={figures} />)

    expect([...html.matchAll(/--hf-bar-share:([\d.]+)/g)].map(([, share]) => share)).toEqual(['87.5', '25'])
  })
})

describe('the cards with minutes when a match is missing', () => {
  const figures = {
    ...figuresData,
    players: [recordPlayer(1, 'Jan Aal', { matches: 2, minutes: 90, personLine: 'doelman', unknownMinutes: [7] })],
  }
  const note = 'Van 1 wedstrijd kennen we niet alle minuten.'
  const props = { ...common, competition: 'all' as const, figures }

  it.each([
    ['Minuten', <RankingCard {...props} figure="minutes" key="minutes" />],
    ['Doelmannen', <GoalkeepersCard {...props} key="keepers" />],
    ['Alle spelers', <AllPlayersCard {...props} key="all" />],
  ])('says so under %s', (_, card) => {
    expect(renderToStaticMarkup(card)).toContain(note)
  })
})
