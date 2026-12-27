import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CupEliminatedByCard } from './CupEliminatedByCard'
import { withoutIcons } from './without-icons'

const card = (clubs: Parameters<typeof CupEliminatedByCard>[0]['clubs']) =>
  withoutIcons(renderToStaticMarkup(<CupEliminatedByCard clubs={clubs} />))

const clubs = [
  { name: 'Proefstad', seasons: 7, slug: 'proefstad' },
  { name: 'Testdorp FC', seasons: 2, slug: 'testdorp-fc' },
  { name: 'FC Maquette', seasons: 1, slug: 'fc-maquette' },
  { name: 'Oefenstad FC', seasons: 1, slug: 'oefenstad-fc' },
  { name: 'SV Voorbeelddorp', seasons: 1, slug: 'sv-voorbeelddorp' },
]

/** The text of each row of the table: the club and the number. */
const rowsOf = (html: string) =>
  [...html.matchAll(/<tr>(.*?)<\/tr>/gs)]
    .slice(1)
    .map(([, row]) =>
      [...(row ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, '')),
    )

describe('the card Uitgeschakeld door', () => {
  it('has the heading of level 2 with its anchor, on the soft surface, and a table with a caption', () => {
    const html = card(clubs)

    expect(html).toMatch(/<section class="[^"]*hf-card-soft[^"]*" aria-labelledby="uitgeschakeld-door"/)
    expect(html).toMatch(/<h2[^>]* id="uitgeschakeld-door"[^>]*>(?:<[^>]+>)*Uitgeschakeld door/)
    expect(html).toContain('Alleen de beker. Elk seizoen telt de club die ons als laatste versloeg')
    expect(html).toContain('<caption class="hf-visually-hidden">De clubs die sc Heerenveen twee keer')
    expect(html).toContain('<th scope="col">Club</th><th class="hf-numeric" scope="col">Keer</th>')
  })

  it('has a row for each club of two or more, the most first, with a link to its page under Tegenstanders', () => {
    const html = card(clubs)

    expect(rowsOf(html)).toEqual([
      ['Proefstad', '7'],
      ['Testdorp FC', '2'],
    ])
    expect(html).toContain('<a href="/tegenstanders/proefstad">')
    expect(html).toContain('<a href="/tegenstanders/testdorp-fc">')
  })

  it('names the clubs of one time in a sentence under the table, each a link to its page, and says what it counts', () => {
    const html = card(clubs)
    const sentence = html.match(/<p class="hf-meta">Eén keer: (.*?)<\/p>/)?.[1] ?? ''

    expect(sentence.replaceAll(/<[^>]*>/g, '')).toBe('FC Maquette, Oefenstad FC en SV Voorbeelddorp.')
    expect(sentence).toContain('<a href="/tegenstanders/fc-maquette">FC Maquette</a>')
    expect(sentence).toContain('<a href="/tegenstanders/oefenstad-fc">Oefenstad FC</a>')
    expect(sentence).toContain('<a href="/tegenstanders/sv-voorbeelddorp">SV Voorbeelddorp</a>')
    expect(html).toContain('Elk seizoen telt de club die ons als laatste versloeg, ook in de finale.')
  })

  it('has no table without a club of two or more, only the sentence of one time', () => {
    const html = card([{ name: 'FC Maquette', seasons: 1, slug: 'fc-maquette' }])

    expect(html).not.toContain('<table')
    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Eén keer: FC Maquette.')
  })

  it('has no sentence of one time when every club did it more often', () => {
    expect(card(clubs.slice(0, 2))).not.toContain('Eén keer')
  })

  it('is left out without a season we went out in', () => {
    expect(card([])).toBe('')
  })
})
