import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CareerMatch } from './player-seasons'

import { PlayerMatchSeasons } from './PlayerMatchSeasons'

const match: CareerMatch = {
  competition: 'KNVB Beker',
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  id: 1,
  matchDate: '2009-05-17',
  neutral: true,
  opponent: 'Testclub',
  round: 'Finale',
  season: '2008/09',
  stadium: 'Teststadion',
}

const render = (own: Partial<CareerMatch>) =>
  renderToStaticMarkup(
    <PlayerMatchSeasons
      amount={(count) => `${count} doelpunt`}
      events={() => null}
      matchHref={() => undefined}
      missing="We weten niet alles."
      name="De doelpunten van Testspeler"
      nothing="Niets."
      played={() => undefined}
      seasonLink={{ href: () => undefined, prefix: 'Doelpunten van' }}
      seasons={[
        { count: 1, incomplete: false, matches: [{ events: [], match: { ...match, ...own } }], season: '2008/09' },
      ]}
    />,
  )

describe('the matches of a player, on neutral ground (#2823)', () => {
  it('name the stadium', () => {
    expect(render({})).toContain('Teststadion')
  })

  it('leave it out for a match that is not on neutral ground', () => {
    expect(render({ neutral: false })).not.toContain('Teststadion')
  })
})
