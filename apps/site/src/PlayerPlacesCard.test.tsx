import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PlayerPlacesCard } from './PlayerPlacesCard'

const places = { places: [{ name: 'Spits' as const, percentage: 100, starts: 48 }], starts: 48 }

describe('the card Plek op het veld (#3078)', () => {
  it('says how often he began, and the places', () => {
    const html = renderToStaticMarkup(<PlayerPlacesCard places={places} />)

    expect(html).toContain('>Plek op het veld<')
    expect(html).toContain('48 keer in de basis met een bekende plek.')
    expect(html).toMatch(/Spits(<!-- -->)?: /)
    expect(html).not.toContain('ook bij een andere keuze')
  })

  it('says that it does not follow the choice of competition', () => {
    const html = renderToStaticMarkup(<PlayerPlacesCard hasChoice places={places} />)

    expect(html).toContain('Alle competities, ook bij een andere keuze')
  })

  it('says which seasons miss line-ups', () => {
    const html = renderToStaticMarkup(<PlayerPlacesCard missing="2003/04" places={places} />)

    expect(html).toContain(
      'Van 2003/04 hebben we niet alle opstellingen. De plekken tellen alleen de opstellingen die we hebben.',
    )
  })
})
