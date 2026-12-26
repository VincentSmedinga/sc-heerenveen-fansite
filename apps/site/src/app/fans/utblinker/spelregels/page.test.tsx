import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ratingRulesPath } from '#src/fans-paths'

import RulesPage from './page'

const render = () => renderToStaticMarkup(<RulesPage />)

/** The words of the link to the address, without the markup of its icon. */
const linkText = (html: string, href: string) =>
  (new RegExp(`<a href="${href}">(.*?)</a>`, 's').exec(html)?.[1] ?? '').replaceAll(/<[^>]*>/g, '')

describe('the page with the rules of Útblinker (#2268)', () => {
  it('has the address under the game, one h1, an intro and a link back to the game', () => {
    const html = render()

    expect(ratingRulesPath).toBe('/fans/utblinker/spelregels')
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Spelregels Útblinker<\/h1>/)
    expect(html).toContain(
      'Geef de spelers en de trainer na een wedstrijd een cijfer. Wie het hoogst scoort, is de uitblinker.',
    )
    expect(linkText(html, '/fans/utblinker')).toBe('Útblinker')
  })

  it('has one card with the watermark of the game and the rules', () => {
    const html = render()
    const cards = html.split('<section').slice(1)

    expect(cards).toHaveLength(1)
    expect(cards[0]).toContain('hf-card-game-uitblinker')
    expect(html).toContain('een cijfer van 3 tot 9½, en ook de trainer')
    expect(html).toContain('Je kunt je cijfers in die tijd wijzigen.')
    expect(html).toContain(
      'De uitblinker is wie het hoogste gemiddelde heeft, speler of trainer. Een speler telt mee vanaf 5 cijfers, de trainer ook.',
    )
    expect(html).not.toContain('nooit de uitblinker')
    expect(html).toContain(
      'Dit seizoen beginnen de cijfers pas na de winterstop. Zo komt elke tegenstander één keer aan bod.',
    )
  })
})
