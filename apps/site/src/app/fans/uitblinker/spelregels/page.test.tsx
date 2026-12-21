import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ratingRulesPath } from '#src/fans-paths'

import RulesPage from './page'

const render = () => renderToStaticMarkup(<RulesPage />)

/** The words of the link to the address, without the markup of its icon. */
const linkText = (html: string, href: string) =>
  (new RegExp(`<a href="${href}">(.*?)</a>`, 's').exec(html)?.[1] ?? '').replaceAll(/<[^>]*>/g, '')

describe('the page with the rules of Uitblinker (#2268)', () => {
  it('has the address under the game, one h1, an intro and a link back to the game', () => {
    const html = render()

    expect(ratingRulesPath).toBe('/fans/uitblinker/spelregels')
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Spelregels Uitblinker<\/h1>/)
    expect(html).toContain('Geef de spelers na een wedstrijd een cijfer. Wie het hoogst scoort, is de uitblinker.')
    expect(linkText(html, '/fans/uitblinker')).toBe('Uitblinker')
  })

  it('has one card with the watermark of the game and the three rules', () => {
    const html = render()
    const cards = html.split('<section').slice(1)

    expect(cards).toHaveLength(1)
    expect(cards[0]).toContain('hf-card-game-uitblinker')
    expect(html).toContain('een cijfer van 3 tot 9½, en ook de trainer')
    expect(html).toContain('Je kunt je cijfers in die tijd wijzigen.')
    expect(html).toContain('Een speler telt mee vanaf 5 cijfers. De trainer is nooit de uitblinker.')
  })
})
