import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerAside as PlayerAsideData } from './player-aside'

import { PlayerAside } from './PlayerAside'
import { withoutIcons } from './without-icons'

const empty: PlayerAsideData = {
  assistGiver: undefined,
  competitions: undefined,
  counts: 'goals',
  europe: undefined,
  opponents: { all: [], left: [], shown: [] },
}

const full: PlayerAsideData = {
  assistGiver: { assists: 3, name: 'Ad Maat', slug: 'ad-maat' },
  competitions: {
    rows: [
      { competition: 'Eredivisie', count: 12, matches: 0 },
      { competition: 'KNVB Beker', count: 1, matches: 0 },
    ],
  },
  counts: 'goals',
  europe: { championsLeague: 2, matches: 5, partial: true },
  opponents: {
    all: [
      { count: 6, name: 'Testdorp FC', slug: 'testdorp-fc' },
      { count: 3, name: 'Proefstad', slug: 'proefstad' },
      { count: 2, name: 'SC Voorbeeld', slug: 'sc-voorbeeld' },
    ],
    left: [],
    shown: [
      { count: 6, name: 'Testdorp FC', slug: 'testdorp-fc' },
      { count: 3, name: 'Proefstad', slug: 'proefstad' },
      { count: 2, name: 'SC Voorbeeld', slug: 'sc-voorbeeld' },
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

  it('puts the card per competition right below the opponents, after the charts (#2796)', () => {
    const html = renderToStaticMarkup(<PlayerAside aside={full} charts={<p>Grafieken</p>} credit={null} />)
    const order = ['<p>Grafieken</p>', '>Vaakst raak tegen<', '>Doelpunten per competitie<', '>Meer cijfers<'].map(
      (text) => html.indexOf(text),
    )

    expect(order.every((at) => at >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))

    // Without the card of the opponents it keeps its place, after the charts.
    const without = renderToStaticMarkup(
      <PlayerAside aside={{ ...full, opponents: empty.opponents }} charts={<p>Grafieken</p>} credit={null} />,
    )

    expect(without.indexOf('<p>Grafieken</p>')).toBeLessThan(without.indexOf('>Doelpunten per competitie<'))
    expect(without.indexOf('>Doelpunten per competitie<')).toBeLessThan(without.indexOf('>Meer cijfers<'))
  })

  it('puts the card with the results above the other cards (#2474)', () => {
    const html = renderToStaticMarkup(<PlayerAside aside={full} credit={null} record={<p>Uitslagen</p>} />)

    expect(html.indexOf('<p>Uitslagen</p>')).toBeLessThan(html.indexOf('>Doelpunten per competitie<'))
  })

  it('is a named section with every card, and the credit last', () => {
    const html = render(full)

    expect(html).toMatch(/^<section[^>]*aria-label="Meer cijfers over deze speler"/)
    const order = ['>Vaakst raak tegen<', '>Doelpunten per competitie<', '>Meer cijfers<', 'Bron: de bron'].map(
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
      '<span class="hf-figure-list-name">Eredivisie</span><span class="hf-figure-list-figure">12<span class="hf-visually-hidden"> doelpunten</span></span>',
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
  const club = (name: string, count: number) => ({ count, name, slug: name.toLowerCase() })
  const textOf = (opponents: PlayerAsideData['opponents']) =>
    render({ ...full, opponents })
      .replaceAll('<!-- -->', '')
      .replaceAll(/<[^>]*>/g, '')

  /** The clubs as the side column gets them: all of them, and those of the first places. */
  const clubs = (shown: ReturnType<typeof club>[], later: ReturnType<typeof club>[] = [], left = later) => ({
    all: [...shown, ...later],
    left,
    shown,
  })

  it('is a sentence with links for one or two clubs, not a list (#2611)', () => {
    const two = render({ ...full, opponents: clubs([club('Aa', 3), club('Bb', 2)]) })

    expect(textOf(clubs([club('Aa', 3), club('Bb', 2)]))).toContain('3 doelpunten tegen Aa en 2 tegen Bb')
    expect(textOf(clubs([club('Aa', 3)]))).toContain('3 doelpunten tegen Aa')
    expect(two).toContain('href="/tegenstanders/aa"')
    expect(two).not.toContain('<ol')
    expect(two).not.toContain('Toon alle')
  })

  it('has every club in the list, the ones after the first places behind a button (#2647)', () => {
    const later = ['Cc', 'Dd', 'Ee', 'Ff', 'Gg'].map((name) => club(name, 4))
    const html = render({ ...full, opponents: clubs([club('Aa', 5), club('Bb', 5), club('Hh', 5)], later) })

    expect(html).toContain('>Toon alle 8 clubs</button>')
    for (const name of ['aa', 'bb', 'hh', 'cc', 'dd', 'ee', 'ff', 'gg']) {
      expect(html).toContain(`href="/tegenstanders/${name}"`)
    }
    // The button hides the clubs after the third, and the sentence stands while it is closed.
    expect(html).toContain('.hf-figure-list > li:nth-child(n + 4)')
    expect(html).toContain('class="hf-show-all-note">en 5 clubs met 4 doelpunten</p>')
  })

  it('says how many clubs share the first place when they are too many, above the button', () => {
    const later = ['Aa', 'Bb', 'Cc', 'Dd', 'Ee'].map((name) => club(name, 4))
    const html = textOf(clubs([], later))

    expect(html).toContain('5 clubs met 4 doelpunten')
    expect(html).toContain('Toon alle 5 clubs')
  })

  it('has no button when the list has every club', () => {
    const html = render({ ...full, opponents: clubs([club('Aa', 5), club('Bb', 4), club('Cc', 2)]) })

    expect(html).not.toContain('Toon alle')
    expect(html).toContain('<ol')
  })
})

describe('the cards with the clean sheets (#2796)', () => {
  const club = (name: string, count: number) => ({ count, name, slug: name.toLowerCase() })
  const sheets: PlayerAsideData = {
    ...empty,
    competitions: {
      missing: '1993/94 t/m 1997/98',
      rows: [
        { competition: 'Eredivisie', count: 54, matches: 200 },
        { competition: 'KNVB Beker', count: 1, matches: 1 },
      ],
    },
    counts: 'cleanSheets',
    opponents: {
      all: [club('Aa', 3), club('Bb', 2)],
      left: [],
      missing: '1993/94 t/m 1997/98',
      shown: [club('Aa', 3), club('Bb', 2)],
    },
  }
  const textOf = (aside: PlayerAsideData) =>
    render(aside)
      .replaceAll('<!-- -->', '')
      .replaceAll(/<[^>]*>/g, '')

  it('names them for the clean sheet, with the anchor of the heading', () => {
    const html = render(sheets)

    expect(html).toContain('id="vaakst-de-nul-tegen">Vaakst de nul tegen<')
    expect(html).toContain('>De nul per competitie<')
    expect(html).not.toContain('Vaakst raak tegen')
    expect(html).not.toContain('Doelpunten per competitie')
  })

  it('has a screen reader hear "keer de nul" after the number of a competition', () => {
    expect(render(sheets)).toContain('54<span class="hf-visually-hidden"> keer de nul</span>')
  })

  it('names the seasons without every line-up under both cards', () => {
    const sentence =
      'Van 1993/94 t/m 1997/98 hebben we niet alle opstellingen. De nul telt alleen de opstellingen die we hebben.'

    expect(textOf(sheets).split(sentence)).toHaveLength(3)
  })

  it('is a sentence for one or two clubs', () => {
    expect(textOf(sheets)).toContain('3 keer de nul tegen Aa en 2 keer tegen Bb')
  })

  it('says how often each of a large group on a shared place kept one', () => {
    const later = ['Cc', 'Dd', 'Ee', 'Ff', 'Gg'].map((name) => club(name, 6))
    const shown = [club('Aa', 8)]
    const html = textOf({ ...sheets, opponents: { all: [...shown, ...later], left: later, shown } })

    expect(html).toContain('en 5 clubs met elk 6 keer de nul')
  })
})
