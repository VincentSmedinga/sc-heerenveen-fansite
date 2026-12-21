import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { predictionRulesPath } from '#src/fans-paths'
import { tieRule } from '#src/fans/prediction-rules'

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

describe('the page with the rules of Foarsizzing (#2268)', () => {
  it('has the address under the game, one h1 and a link back to the game', () => {
    const html = render()

    expect(predictionRulesPath).toBe('/fans/foarsizzing/spelregels')
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Spelregels Foarsizzing<\/h1>/)
    expect(linkText(html, '/fans/foarsizzing')).toBe('Foarsizzing')
    expect(html.indexOf('href="/fans/foarsizzing"')).toBeLessThan(html.indexOf('<h1'))
  })

  it('has the explanation in a card with the watermark of the game, then the cards with the points and the example', () => {
    const cards = render().split('<section').slice(1)

    expect(cards).toHaveLength(3)
    expect(cards[0]).toContain('hf-card-game-prognose')
    expect(cards[0]).toMatch(/<h2[^>]*>Zo speel je<\/h2>/)
    expect(cards[1]).toMatch(/<h2[^>]*>Punten<\/h2>/)
    expect(cards[2]).toMatch(/<h2[^>]*>Een voorbeeld<\/h2>/)
  })

  it('keeps the heading levels in order and names no link "hier"', () => {
    const html = render()
    const levels = [...html.matchAll(/<h([1-6])/g)].map((match) => Number(match[1]))

    expect(levels.every((level, index) => index === 0 || level - (levels[index - 1] ?? 0) <= 1)).toBe(true)
    expect(html).not.toMatch(/>hier</)
  })

  it('shows the rules of the Foarsizzing: three matches, 90 minutes, no prizes, the editors decide, the tie rule', () => {
    const html = render()

    expect(html).toContain('90 minuten plus blessuretijd')
    expect(html).toContain(
      'Je voorspelt de eerste drie wedstrijden van sc Heerenveen 1 die nog niet begonnen zijn: competitie, beker, play-offs en Europa.',
    )
    expect(html).toContain('Begint een wedstrijd of wordt hij afgelast, dan komt de volgende erbij.')
    expect(html).toContain('Je kunt je voorspelling wijzigen tot de aftrap. Daarna staat hij vast.')
    expect(html).toContain('Er zijn geen prijzen. Bij een onenigheid beslist de redactie.')
    expect(html).toContain(tieRule)
    expect(tieRule).toBe(
      'Gelijk? Meer precieze eindstanden eerst, dan meer precieze ruststanden, anders delen jullie een plaats.',
    )
    expect(html).toContain('Een perfecte voorspelling is 30 punten waard.')
    expect(html).toContain('href="/fans/foarsizzing/stand"')
  })

  it('shows the table of the scoring with the outcomes as rows and Rust and Eind as columns', () => {
    const table = tableOf('Punten per onderdeel')
    const numbers = [...table.matchAll(/<td[^>]*>(\d+)<\/td>/g)].map((match) => Number(match[1]))

    expect(numbers).toEqual([10, 20, 5, 10, 2, 5])
    expect(table).toContain('Eén doelpuntental goed')
    expect(table).not.toContain('abbr')
  })

  it('shows the example as a table with a caption, and the points 30, 17, 12, 5 and 5', () => {
    const table = tableOf('Voorbeeld')
    const totals = [...table.matchAll(/<tr[^>]*>.*?<td[^>]*>(\d+)<\/td><\/tr>/gs)].map((match) => Number(match[1]))

    expect(table).toContain('ruststand was 1–0 en de eindstand 2–1')
    expect(table).toContain('<th')
    expect(totals).toEqual([30, 17, 12, 5, 5])
  })
})
