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
      <SquadSeasonsCard left={{ count: 7, seasons: 8 }} rows={[{ ...row, players: [row.players[0]] }]} />,
    )

    expect(html).toMatch(/<\/table>.*<p[^>]*>en 7 spelers met 8 seizoenen<\/p>/s)
  })

  it('says only the sentence when it is the first group', () => {
    const html = renderToStaticMarkup(<SquadSeasonsCard left={{ count: 30, seasons: 2 }} rows={[]} />)

    expect(html).toContain('>30 spelers met 2 seizoenen</p>')
    expect(html).not.toContain('<table')
  })
})
