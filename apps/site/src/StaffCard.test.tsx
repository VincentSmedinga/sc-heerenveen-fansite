import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StaffCard } from './StaffCard'

const html = renderToStaticMarkup(
  <StaffCard
    groups={[
      {
        key: 'hoofdtrainers',
        label: 'Hoofdtrainers',
        people: [
          { givenName: 'Henk', key: '1', period: 'tot 14 mrt', surname: 'de Vries' },
          { givenName: 'Piet', key: '2', period: 'vanaf 15 mrt', surname: 'Jansen' },
        ],
      },
    ]}
  />,
)

describe('StaffCard', () => {
  it('has the heading Staf at level 2, with the anchor staf', () => {
    expect(html).toMatch(/<h2 [^>]*id="staf"[^>]*>.*href="#staf"/)
    expect(html.match(/<h2.*?<\/h2>/)?.[0].replaceAll(/<[^>]*>/g, '')).toBe('Staf')
  })

  it('gives each function as the term of its names, each name in a paragraph with its period', () => {
    expect(html).toContain('<dt class="hf-meta">Hoofdtrainers</dt><dd><p')
    expect(html.match(/<p[ >]/g)).toHaveLength(2)
    expect(html).toContain('<span class="hf-meta hf-player-name-meta">tot 14 mrt</span>')
  })

  it('has no link but the anchor of the heading', () => {
    expect(html.match(/<a /g)).toHaveLength(1)
  })
})
