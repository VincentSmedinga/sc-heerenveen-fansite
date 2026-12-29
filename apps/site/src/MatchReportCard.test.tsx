import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatchReportCard, type MatchReportText } from './MatchReportCard'
import { withoutIcons } from './without-icons'

const nothing: MatchReportText = {
  conclusion: null,
  firstHalf: null,
  reactions: null,
  secondHalf: null,
  summary: null,
}

const full: MatchReportText = {
  conclusion: 'Een verzonnen conclusie.',
  firstHalf: 'Een verzonnen eerste alinea.\nEen verzonnen tweede alinea.\n\nEen derde.',
  reactions: 'Een verzonnen reactie.',
  secondHalf: 'Een verzonnen tweede helft.',
  summary: 'Een verzonnen samenvatting.',
}

const render = (report: MatchReportText) =>
  withoutIcons(renderToStaticMarkup(<MatchReportCard report={report} season="2000/01" />))

const headingsOf = (html: string) =>
  [...html.matchAll(/<(h[1-6])[^>]*>(.*?)<\/\1>/gu)].map(
    ([, level, text]) => `${level} ${(text ?? '').replaceAll(/<[^>]*>/gu, '')}`,
  )

describe('the card "Verslag" (#2872)', () => {
  it('has the summary as a bold lead, the parts in order and the line about the archive', () => {
    const html = render(full)

    expect(headingsOf(html)).toEqual([
      'h2 Verslag',
      'h3 Eerste helft',
      'h3 Tweede helft',
      'h3 Reacties',
      'h3 Conclusie',
    ])
    expect(html).toMatch(/<p class="hf-intro"><b><strong[^>]*>Een verzonnen samenvatting\./u)
    expect(html.indexOf('Een verzonnen samenvatting.')).toBeLessThan(html.indexOf('Eerste helft'))
    expect(html).toContain('Uit het archief van de Fansite, seizoen 2000/01.')
  })

  it('makes a paragraph of every line', () => {
    const html = render({ ...nothing, firstHalf: full.firstHalf })

    expect(html).toContain('>Een verzonnen eerste alinea.</p>')
    expect(html).toContain('>Een verzonnen tweede alinea.</p>')
    expect(html).toContain('>Een derde.</p>')
  })

  it('leaves out a missing part with its heading', () => {
    const html = render({ ...full, firstHalf: null, reactions: null })

    expect(headingsOf(html)).toEqual(['h2 Verslag', 'h3 Tweede helft', 'h3 Conclusie'])
  })

  it('has a summary alone as normal text', () => {
    const html = render({ ...nothing, summary: 'Een verzonnen samenvatting.' })

    expect(headingsOf(html)).toEqual(['h2 Verslag'])
    expect(html).toContain('>Een verzonnen samenvatting.</p>')
    expect(html).not.toContain('hf-intro')
    expect(html).not.toContain('<strong')
    expect(html).toContain('Uit het archief van de Fansite, seizoen 2000/01.')
  })

  it('reads nothing in the text as HTML or as a link', () => {
    const html = render({ ...nothing, summary: '<img src=x onerror=alert(1)> https://voorbeeld.test/' })

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; https://voorbeeld.test/')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('href="https://voorbeeld.test/')
  })

  it('never cuts off or folds a long text', () => {
    const long = 'verzonnen '.repeat(900).trim()
    const html = render({ ...nothing, firstHalf: long })

    expect(html).toContain(long)
    expect(html).not.toContain('<details')
  })
})
