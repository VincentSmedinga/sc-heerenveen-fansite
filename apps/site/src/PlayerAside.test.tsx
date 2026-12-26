import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerAside as PlayerAsideData } from './player-aside'

import { PlayerAside } from './PlayerAside'
import { withoutIcons } from './without-icons'

const empty: PlayerAsideData = {
  assistGiver: undefined,
  competitions: undefined,
  europe: undefined,
  opponents: { left: [], shown: [] },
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
  opponents: {
    left: [],
    shown: [
      { goals: 6, name: 'Testdorp FC', slug: 'testdorp-fc' },
      { goals: 3, name: 'Proefstad', slug: 'proefstad' },
      { goals: 2, name: 'SC Voorbeeld', slug: 'sc-voorbeeld' },
    ],
  },
}

const render = (aside: PlayerAsideData) =>
  withoutIcons(renderToStaticMarkup(<PlayerAside aside={aside} credit={<p>Bron: de bron</p>} />))

describe('the side column of a player', () => {
  it('names the stories too when the card Fan ’e tribune is in it (#2233)', () => {
    const html = renderToStaticMarkup(<PlayerAside aside={full} credit={null} stories={<p>Verhalen</p>} />)

    expect(html).toMatch(/^<section[^>]*aria-label="Meer cijfers en verhalen over deze speler"/)
  })

  it('puts the card with the results above the other cards (#2474)', () => {
    const html = renderToStaticMarkup(<PlayerAside aside={full} credit={null} record={<p>Uitslagen</p>} />)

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

  it('has the facts that we know, with a link to the player who gave the assist, and no first goal', () => {
    const html = render(full)

    expect(html).not.toContain('Eerste doelpunt')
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

describe('Vaakst raak tegen', () => {
  const club = (name: string, goals: number) => ({ goals, name, slug: name.toLowerCase() })
  const textOf = (opponents: PlayerAsideData['opponents']) =>
    render({ ...full, opponents })
      .replaceAll('<!-- -->', '')
      .replaceAll(/<[^>]*>/g, '')

  it('is a sentence with links for one or two clubs, not a list (#2611)', () => {
    const two = render({ ...full, opponents: { left: [], shown: [club('Aa', 3), club('Bb', 2)] } })

    expect(textOf({ left: [], shown: [club('Aa', 3), club('Bb', 2)] })).toContain('3 doelpunten tegen Aa en 2 tegen Bb')
    expect(textOf({ left: [], shown: [club('Aa', 3)] })).toContain('3 doelpunten tegen Aa')
    expect(two).toContain('href="/tegenstanders/aa"')
    expect(two).not.toContain('<ol')
  })

  it('ends the list with the clubs that are too many to name', () => {
    const left = ['Cc', 'Dd', 'Ee', 'Ff', 'Gg'].map((name) => club(name, 4))

    expect(textOf({ left, shown: [club('Aa', 5), club('Bb', 5), club('Hh', 5)] })).toContain(
      'en 5 clubs met 4 doelpunten',
    )
  })
})
