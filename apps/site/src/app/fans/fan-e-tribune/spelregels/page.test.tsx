import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { storyRulesPath } from '#src/fans-paths'

import RulesPage from './page'

const render = () => renderToStaticMarkup(<RulesPage />)

/** The words of the link to the address, without the markup of its icon. */
const linkText = (html: string, href: string) =>
  (new RegExp(`<a href="${href}">(.*?)</a>`, 's').exec(html)?.[1] ?? '').replaceAll(/<[^>]*>/g, '')

describe('the page with what may be written in Fan ’e tribune (#2268)', () => {
  it('has the address under Fan ’e tribune, one h1 and a link back', () => {
    const html = render()

    expect(storyRulesPath).toBe('/fans/fan-e-tribune/spelregels')
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h1[^>]*>Spelregels Fan ’e tribune<\/h1>/)
    expect(linkText(html, '/fans/fan-e-tribune')).toBe('Fan ’e tribune')
  })

  it('says what may be written and how often, and has no watermark: it is no game', () => {
    const html = render()

    expect(html).toContain('Schrijf over het voetbal, niet over iemands privéleven of gezondheid.')
    expect(html).toContain('Geen beschuldigingen, beledigingen of gegevens van anderen.')
    expect(html).toContain('hoogstens 320 tekens')
    expect(html).toContain('De redactie leest het eerst. Je schermnaam staat erbij.')
    expect(html).toContain('Je kunt je verhaal wijzigen en verwijderen.')
    expect(html).not.toContain('hf-card-game')
  })
})
