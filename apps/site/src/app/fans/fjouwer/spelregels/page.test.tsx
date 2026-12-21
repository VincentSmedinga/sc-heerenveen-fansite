import { cardExamples, exampleFacts, fullMatchExample, minutesExamples } from '@fansite/shared/fantasy-examples'
import { fantasyPoints, fantasyScoring } from '@fansite/shared/fantasy-points'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { fjouwerRulesPath } from '#src/fans-paths'

import RulesPage from './page'

const render = () => renderToStaticMarkup(<RulesPage />)

/** The words of the link to the address, without the markup of its icon. */
const linkText = (html: string, href: string) =>
  (new RegExp(`<a href="${href}">(.*?)</a>`, 's').exec(html)?.[1] ?? '').replaceAll(/<[^>]*>/g, '')

/** The markup of the table whose caption starts with the text. */
const tableOf = (caption: string) =>
  render()
    .split('<table')
    .find((part) => part.includes(`>${caption}`)) ?? ''

describe('the page with the rules of Fjouwer (#2268)', () => {
  it('has the address under the game, one h1 and a link back to the game', () => {
    const html = render()

    expect(fjouwerRulesPath).toBe('/fans/fjouwer/spelregels')
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Spelregels Fjouwer<\/h1>/)
    expect(linkText(html, '/fans/fjouwer')).toBe('Fjouwer')
  })

  it('has the explanation in a card with the watermark, then the cards with the points and the examples', () => {
    const cards = render().split('<section').slice(1)

    expect(cards).toHaveLength(3)
    expect(cards[0]).toContain('hf-card-game-fjouwer')
    expect(cards[0]).toMatch(/<h2[^>]*>Zo speel je<\/h2>/)
    expect(cards[1]).toMatch(/<h2[^>]*>Punten<\/h2>/)
    expect(cards[2]).toMatch(/<h2[^>]*>Voorbeelden<\/h2>/)
  })

  it('says how to choose: four players, two per line, until the kick-off, ten times', () => {
    const html = render()

    expect(html).toContain('Je kiest 4 spelers uit de selectie, hoogstens 2 per linie')
    expect(html).toContain('Je kunt je keuze wijzigen tot de aftrap.')
    expect(html).toContain('houd je de vier van de vorige wedstrijd')
    expect(html).toContain('hoogstens 10 wedstrijden per seizoen')
    expect(html).toContain('Je krijgt geen vervanger.')
  })

  it('shows the table of the points with the numbers that the sum uses', () => {
    const table = tableOf('Wat een speler oplevert')
    const numbers = [...table.matchAll(/<td[^>]*>([^<]+)<\/td>/g)].map((match) => match[1])
    const { goal } = fantasyScoring
    const minus = (n: number) => (n < 0 ? `−${-n}` : String(n))

    expect(numbers).toEqual(
      [
        fantasyScoring.playedShort,
        fantasyScoring.fullGame,
        goal.aanvaller,
        goal.middenvelder,
        goal.verdediger,
        fantasyScoring.assist,
        fantasyScoring.cleanSheet,
        fantasyScoring.yellow,
        fantasyScoring.red,
        fantasyScoring.ownGoal,
      ].map(minus),
    )
  })

  it('says what does not count and what stands out', () => {
    const html = render()

    expect(html).toContain('Een strafschop in een beslissende reeks telt niet')
    expect(html).toContain('De verlenging telt wel mee')
    expect(html).toContain('Blessuretijd telt niet als minuten')
    expect(html).toContain('geeft −8 en niet −11')
    expect(html).toContain('kijkt naar de hele wedstrijd')
    expect(html).toContain('Dat kan negatief zijn.')
  })

  it('says that the report decides, and when the points come', () => {
    const html = render()

    expect(html).toContain('De punten komen uit het verslag van de wedstrijd dat de redactie maakt.')
    expect(html).toContain('Een assist is het oordeel van de bron')
    expect(html).toContain('verschijnen als het verslag klaar is')
    expect(html).toContain('een correctie in het verslag corrigeert')
  })

  it('says how the ranking counts and when a name shows', () => {
    const html = render()

    expect(html).toContain('telt per seizoen en alleen de wedstrijden met een klaar verslag.')
    expect(html).toContain('href="/fans/fjouwer/stand"')
    expect(html).toContain('Je naam staat alleen in een stand als je dat wilt')
  })

  it('shows three examples as tables with a caption, with the points of the sum', () => {
    for (const [caption, examples, extra] of [
      ['Voorbeeld: een hele wedstrijd', fullMatchExample, 40],
      ['Voorbeeld: kaarten', cardExamples, undefined],
      ['Voorbeeld: minuten en tegendoelpunten', minutesExamples, undefined],
    ] as const) {
      const table = tableOf(caption)
      const cells = [...table.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((match) => match[1])

      const expected = examples.map((example) => {
        const total = fantasyPoints(exampleFacts(example.facts))?.total ?? 0

        return total < 0 ? `−${-total}` : String(total)
      })

      expect(table).toContain('<th')
      expect(cells.slice(0, examples.length)).toEqual(expected)
      expect(examples.map((example) => example.points)).toEqual(
        examples.map((example) => fantasyPoints(exampleFacts(example.facts))?.total),
      )

      if (extra !== undefined) {
        expect(cells.at(-1)).toBe(String(extra))
      }
    }
  })
})
