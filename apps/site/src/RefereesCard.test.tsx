import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { RefereesCard } from './RefereesCard'
import { legendsOf } from './test-legend'

const rows = [
  { drawn: 12, lost: 20, name: 'Bas Nijhuis', played: 44, won: 12 },
  { drawn: 9, lost: 14, name: 'Danny Makkelie', played: 41, won: 18 },
]

describe('RefereesCard', () => {
  it('is nothing without a referee', () => {
    expect(renderToStaticMarkup(<RefereesCard known={0} played={14} referees={0} rows={[]} surface="soft" />)).toBe('')
  })

  it('has a heading, a table with a caption and column headers, and the names as text', () => {
    const html = renderToStaticMarkup(<RefereesCard known={85} played={85} referees={2} rows={rows} surface="soft" />)

    expect(html).toContain('id="scheidsrechters"')
    expect(html).toContain('<caption')
    expect(html).toContain('>Scheidsrechter<')
    expect(html).toContain('>Bas Nijhuis<')
    expect(html).toContain('>Danny Makkelie<')
    expect(html).not.toContain('<th scope="row"><a')
    expect(html.indexOf('Bas Nijhuis')).toBeLessThan(html.indexOf('Danny Makkelie'))
  })

  it('explains the short columns', () => {
    expect(
      legendsOf(renderToStaticMarkup(<RefereesCard known={85} played={85} referees={2} rows={rows} surface="soft" />)),
    ).toEqual(['gespeeld, winst, gelijk, verlies, punten per wedstrijd'])
  })

  it('shows the points per match with a decimal comma', () => {
    const html = renderToStaticMarkup(<RefereesCard known={85} played={85} referees={2} rows={rows} surface="soft" />)

    expect(html).toContain('>1,09<')
    expect(html).toContain('>1,54<')
  })

  it('says how many of the played matches it counts', () => {
    expect(
      renderToStaticMarkup(<RefereesCard known={80} played={85} referees={2} rows={rows} surface="soft" />),
    ).toContain('Van 5 van de 85 wedstrijden kennen we de scheidsrechter niet.')
    expect(
      renderToStaticMarkup(<RefereesCard known={85} played={85} referees={2} rows={rows} surface="soft" />),
    ).not.toContain('kennen we')
  })

  const topOf = (referees: number, cardRows = rows) =>
    renderToStaticMarkup(<RefereesCard known={85} played={85} referees={referees} rows={cardRows} surface="soft" top />)

  it('says which referees the top of all seasons is of', () => {
    expect(topOf(158)).toContain(
      '>De top 5 op punten per wedstrijd van de 158 scheidsrechters met minstens 5 wedstrijden.</p>',
    )
    expect(topOf(6)).toContain(
      '>De top 5 op punten per wedstrijd van de 6 scheidsrechters met minstens 5 wedstrijden.</p>',
    )
    expect(
      renderToStaticMarkup(<RefereesCard known={85} played={85} referees={158} rows={rows} surface="soft" />),
    ).not.toContain('minstens')
  })

  it('does not speak of a top when no more than 5 take part', () => {
    expect(topOf(5)).toContain('>De 5 scheidsrechters met minstens 5 wedstrijden, op punten per wedstrijd.</p>')
    expect(topOf(2)).toContain('>De 2 scheidsrechters met minstens 5 wedstrijden, op punten per wedstrijd.</p>')
  })

  it('says it in the singular when only one takes part', () => {
    expect(topOf(1, rows.slice(0, 1))).toContain('>De enige scheidsrechter met minstens 5 wedstrijden.</p>')
  })

  it('says the minimum and what we do not know in one line, the minimum first', () => {
    expect(
      renderToStaticMarkup(<RefereesCard known={80} played={85} referees={158} rows={rows} surface="soft" top />),
    ).toContain(
      '>De top 5 op punten per wedstrijd van de 158 scheidsrechters met minstens 5 wedstrijden. Van 5 van de 85 wedstrijden kennen we de scheidsrechter niet.</p>',
    )
  })

  it('has a sentence instead of the table when nobody has 5 matches', () => {
    const html = topOf(0, [])

    expect(html).toContain('>Geen scheidsrechter floot minstens 5 van deze wedstrijden.</p>')
    expect(html).toContain('id="scheidsrechters"')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('op punten per wedstrijd')
    expect(html).not.toContain('De 0')
  })
})
