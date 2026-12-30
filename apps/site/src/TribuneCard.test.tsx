import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { dots } from '#src/test-dots'

import { TribuneCard, type TribunePlace } from './TribuneCard'
import { withoutIcons } from './without-icons'

// The card "Fan ’e tribune" on the page of a match (#2232).

const stories = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    screenName: `Testfan ${index + 1}`,
    submittedAt: new Date('2026-12-20T10:00:00Z'),
    text: `Stukje ${index + 1}.`,
  }))

const match = { season: '2026-27', slug: '2026-12-19-fc-twente' }

const show = (count: number, place: TribunePlace = match) =>
  withoutIcons(renderToStaticMarkup(<TribuneCard place={place} stories={stories(count)} />))

const all = 'href="/wedstrijden/2026-27/2026-12-19-fc-twente/tribune"'
const write = 'href="/fans/fan-e-tribune/wedstrijden/2026-27/2026-12-19-fc-twente"'

describe('the card Fan ’e tribune', () => {
  it('says there are no stories and invites to write the first, without the removal line', () => {
    const html = show(0)

    expect(html).toContain('Fan ’e tribune')
    expect(html).toContain('Nog geen stukjes bij deze wedstrijd.')
    expect(html).toContain('Schrijf het')
    expect(html).toContain(write)
    expect(html).not.toContain(all)
    expect(html).not.toContain('weghalen')
  })

  it('shows three or fewer as quotes, with the name as plain text and no link to all', () => {
    const html = show(3)

    expect(html.match(/<blockquote/g)).toHaveLength(3)
    expect(html).toContain(dots('Testfan 1 · 20 december 2026'))
    expect(html).not.toMatch(/<a[^>]*>[^<]*Testfan/)
    expect(html).not.toContain(all)
    expect(html).toContain('Schrijf zelf een')
    expect(html).toContain(write)
    expect(html).toContain('href="/contact?onderwerp=verwijderen"')
  })

  it('shows the first three of more, and a link to all with their number', () => {
    const html = show(7)

    expect(html.match(/<blockquote/g)).toHaveLength(3)
    expect(html).toContain('Stukje 3.')
    expect(html).not.toContain('Stukje 4.')
    expect(html).toContain('Alle 7')
    expect(html).toContain(all)
  })

  it('is a white game card of the tribune, with the stories side by side where there is room', () => {
    const html = show(3)

    expect(html).toContain('<section class="hf-card hf-card-game hf-card-game-tribune" aria-labelledby="tribune">')
    expect(html).toContain('hf-list-across-three')
    // The way to have a story taken away stands before the links (#2950).
    expect(html.indexOf('weghalen')).toBeLessThan(html.indexOf('Schrijf zelf een stukje'))
  })

  it('speaks of the player on the page of a player, and leads to his pages (#2233)', () => {
    const none = show(0, { player: 'jan-de-vries' })

    expect(none).toContain('Nog geen stukjes bij deze speler.')
    expect(none).toContain('href="/fans/fan-e-tribune/spelers/jan-de-vries"')
    expect(show(4, { player: 'jan-de-vries' })).toContain('href="/spelers/jan-de-vries/tribune"')
  })
})
