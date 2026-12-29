import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PenaltiesCard } from './PenaltiesCard'

const none = { against: 0, for: 0 }

describe('PenaltiesCard', () => {
  it('has a heading and the two numbers, for and against, with what they are', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={3} for={5} known={39} missed={none} played={39} />)

    expect(html).toContain('id="strafschoppen"')
    expect(html).toContain('hf-card-soft')
    expect(html).toContain('>Voor ons, benut<')
    expect(html).toContain('>Tegen ons, benut<')
    expect(html).toContain('<dt class="hf-meta">Voor ons, benut</dt><dd><p>5</p></dd>')
    expect(html).toContain('<dt class="hf-meta">Tegen ons, benut</dt><dd><p>3</p></dd>')
  })

  it('puts the two pairs next to each other, for before against', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={3} for={5} known={39} missed={none} played={39} />)

    expect(html).toContain('<dl class="hf-description-list hf-description-list-short">')
    expect(html.indexOf('Voor ons, benut')).toBeLessThan(html.indexOf('Tegen ons, benut'))
  })

  it('says that there are more missed penalties than we know, and how many matches it is based on', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={1} for={2} known={30} missed={none} played={39} />)

    expect(html).toContain(
      'Een gemiste strafschop kennen we alleen als Wikipedia of de wedstrijdgegevens hem noemen. Er zijn er in werkelijkheid meer.',
    )
    expect(html).toContain('Van 9 van de 39 wedstrijden kennen we de doelpunten niet.')
  })

  it('stays, without a list, when there is no penalty', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={0} for={0} known={10} missed={none} played={10} />)

    expect(html).toContain('id="strafschoppen"')
    expect(html).toContain('Geen strafschoppen')
    expect(html).not.toContain('<dl')
    expect(html).toContain(
      'Een gemiste strafschop kennen we alleen als Wikipedia of de wedstrijdgegevens hem noemen. Er zijn er in werkelijkheid meer.',
    )
  })

  it('keeps a zero when the other side has penalties', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={0} for={2} known={10} missed={none} played={10} />)

    expect(html).not.toContain('Geen strafschoppen')
    expect(html).toContain('>0<')
  })

  it('shows the missed penalties under the scored ones, without a share of them', () => {
    const html = renderToStaticMarkup(
      <PenaltiesCard against={3} for={5} known={39} missed={{ against: 1, for: 2 }} played={39} />,
    )

    expect(html).toContain('<dt class="hf-meta">Voor ons, gemist</dt><dd><p>2</p></dd>')
    expect(html).toContain('<dt class="hf-meta">Tegen ons, gemist</dt><dd><p>1</p></dd>')
    expect(html.indexOf('Tegen ons, benut')).toBeLessThan(html.indexOf('Voor ons, gemist'))
    expect(html.match(/hf-description-list-short/g)).toHaveLength(2)
    expect(html).not.toMatch(/%| van \d/)
  })

  it('has no pairs for missed penalties when we know none', () => {
    const html = renderToStaticMarkup(<PenaltiesCard against={3} for={5} known={39} missed={none} played={39} />)

    expect(html).not.toContain(', gemist')
  })

  it('shows zeroes for the scored ones when we only know a missed penalty', () => {
    const html = renderToStaticMarkup(
      <PenaltiesCard against={0} for={0} known={10} missed={{ against: 0, for: 1 }} played={10} />,
    )

    expect(html).not.toContain('Geen strafschoppen')
    expect(html).toContain('<dt class="hf-meta">Voor ons, benut</dt><dd><p>0</p></dd>')
    expect(html).toContain('<dt class="hf-meta">Voor ons, gemist</dt><dd><p>1</p></dd>')
  })
})
