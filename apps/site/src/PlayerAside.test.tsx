import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerAside as PlayerAsideData } from './player-aside'
import type { CareerMatch } from './player-seasons'

import { PlayerAside } from './PlayerAside'
import { withoutIcons } from './without-icons'

const match = (id: number, extra: Partial<CareerMatch> = {}): CareerMatch => ({
  clubSlug: 'testdorp-fc',
  competition: 'Eredivisie',
  goalsAgainst: 3,
  goalsFor: 1,
  home: false,
  id,
  matchDate: '2003-02-04',
  neutral: false,
  opponent: 'Stormvogels Testdorp',
  round: String(id),
  season: '2002/03',
  ...extra,
})

const empty: PlayerAsideData = {
  assistGiver: undefined,
  competitions: undefined,
  europe: undefined,
  firstGoal: undefined,
  opponents: [],
}

const full: PlayerAsideData = {
  assistGiver: { assists: 3, name: 'Ad Maat', slug: 'ad-maat' },
  competitions: {
    rows: [
      { competition: 'Eredivisie', count: 12 },
      { competition: 'KNVB Beker', count: 1 },
    ],
    title: 'Doelpunten per competitie',
  },
  europe: { championsLeague: 2, matches: 5, partial: true },
  firstGoal: { match: match(1), minute: 12, stoppage: undefined },
  opponents: [{ goals: 6, name: 'Testdorp FC', slug: 'testdorp-fc' }],
}

const render = (aside: PlayerAsideData, hrefs = true) =>
  withoutIcons(
    renderToStaticMarkup(
      <PlayerAside
        aside={aside}
        credit={<p>Bron: de bron</p>}
        matchHref={({ id }) => (hrefs ? `/wedstrijden/2002-03/wedstrijd-${id}` : undefined)}
      />,
    ),
  )

describe('the side column of a player', () => {
  it('names the stories too when the card Fan ’e tribune is in it (#2233)', () => {
    const html = renderToStaticMarkup(
      <PlayerAside aside={full} credit={null} matchHref={() => undefined} stories={<p>Verhalen</p>} />,
    )

    expect(html).toMatch(/^<section[^>]*aria-label="Meer cijfers en verhalen over deze speler"/)
  })

  it('puts the card with the results above the other cards (#2474)', () => {
    const html = renderToStaticMarkup(
      <PlayerAside aside={full} credit={null} matchHref={() => undefined} record={<p>Uitslagen</p>} />,
    )

    expect(html.indexOf('<p>Uitslagen</p>')).toBeLessThan(html.indexOf('>Doelpunten per competitie<'))
  })

  it('is a named section with every card, and the credit last', () => {
    const html = render(full)

    expect(html).toMatch(/^<section[^>]*aria-label="Meer cijfers over deze speler"/)
    const order = ['>Doelpunten per competitie<', '>Vaakst raak tegen<', '>Meer cijfers<', 'Bron: de bron'].map(
      (text) => html.indexOf(text),
    )

    expect(order.every((at) => at >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('puts his matches under the competition and names the seasons without every line-up (#2016)', () => {
    const html = render({
      ...empty,
      competitions: {
        missing: '1990/91 t/m 1994/95',
        rows: [
          { competition: 'Eredivisie', count: 12, matches: 80 },
          { competition: 'KNVB Beker', count: 1, matches: 1 },
          { competition: 'UEFA Cup', count: 1, matches: 0 },
        ],
        title: 'Doelpunten per competitie',
      },
    })

    expect(html).toContain(
      'Eredivisie<span class="hf-meta hf-figure-list-note">80 wedstrijden</span></span><span class="hf-figure-list-figure">12<span class="hf-visually-hidden"> doelpunten</span>',
    )
    expect(html).toContain('KNVB Beker<span class="hf-meta hf-figure-list-note">1 wedstrijd</span>')
    expect(html).toContain('<span class="hf-figure-list-name">UEFA Cup</span>')
    expect(html).toContain(
      'Van 1990/91 t/m 1994/95 hebben we niet alle opstellingen. De wedstrijden tellen alleen de opstellingen die we hebben.',
    )
  })

  it('gives each row a name and a number, with the clubs as links to their page', () => {
    const html = render(full)

    expect(html).toContain(
      '<span class="hf-figure-list-name">Eredivisie</span><span class="hf-figure-list-figure">12</span>',
    )
    expect(html).toContain('<a href="/tegenstanders/testdorp-fc">Testdorp FC</a>')
    expect(html).toContain('<ol class="hf-figure-list"')
  })

  it('has the facts that we know, with links to the match and to the player who gave the assist', () => {
    const html = render(full)

    expect(html).toContain(
      '4 februari 2003, uit bij <a href="/wedstrijden/2002-03/wedstrijd-1">Stormvogels Testdorp (3–1)</a>',
    )
    expect(html).toContain('<a href="/spelers/ad-maat">Ad Maat</a>, 3 assists')
    expect(html).toContain('5, waarvan 2 in de Champions League (volgens de opstellingen die we hebben)')
  })

  it('leaves out a card that has nothing, and has no "Meer cijfers" without a fact', () => {
    const html = render(empty)

    expect(html).not.toContain('<h2')
    expect(html).toContain('Bron: de bron')
    expect(render({ ...empty, europe: { championsLeague: 0, matches: 1, partial: false } })).toContain('>Meer cijfers<')
  })
})
