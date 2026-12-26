import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SquadSeasonsCard } from './AllTimePlayersCards'

// The card Meeste seizoenen in de selectie with a group too large for its top five (#2611).

const row = {
  goals: 11,
  players: [{ givenName: 'Jan', href: undefined, id: '1', name: 'Jan Proef', surname: 'Proef', years: '2015–2026' }],
  position: 1,
} as const

describe('SquadSeasonsCard', () => {
  it('says the group after the table', () => {
    const html = renderToStaticMarkup(
      <SquadSeasonsCard left={{ count: 7, seasons: 8 }} rows={[{ ...row, players: [row.players[0]] }]} total={8} />,
    )

    expect(html).toMatch(/<\/table>.*<p[^>]*>en 7 spelers met 8 seizoenen<\/p>/s)
  })

  it('says only the sentence when it is the first group', () => {
    const html = renderToStaticMarkup(<SquadSeasonsCard left={{ count: 30, seasons: 2 }} rows={[]} total={30} />)

    expect(html).toContain('>30 spelers met 2 seizoenen</p>')
    expect(html).not.toContain('<table')
  })

  it('ends with a link to every player, only with more than five (#2646)', () => {
    const cardOf = (total: number) =>
      renderToStaticMarkup(<SquadSeasonsCard left={{ count: 0, seasons: 0 }} rows={[]} total={total} />)

    const html = cardOf(481)

    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Alle 481 spelers')
    expect(html.indexOf('niet zijn wedstrijden')).toBeLessThan(html.indexOf('href="/spelers/selecties/seizoenen"'))
    expect(cardOf(5)).not.toContain('href="/spelers/selecties/seizoenen"')
  })
})
