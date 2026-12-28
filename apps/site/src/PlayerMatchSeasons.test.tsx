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

const render = (own: Partial<CareerMatch>, href?: string, withoutReport = false) =>
  renderToStaticMarkup(
    <PlayerMatchSeasons
      amount={(count) => `${count} doelpunt`}
      events={() => <p>Zijn doelpunt</p>}
      matchHref={() => href}
      missing="We weten niet alles."
      name="De doelpunten van Testspeler"
      nothing="Niets."
      played={() => undefined}
      seasonLink={{ href: () => undefined, prefix: 'Doelpunten van' }}
      seasons={[
        { count: 1, incomplete: false, matches: [{ events: [], match: { ...match, ...own } }], season: '2008/09' },
      ]}
      withoutReport={() => withoutReport}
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

describe('the matches of a player, short (#2830)', () => {
  it('have the short line, then the day, the competition and the round, then what he did', () => {
    const html = render({ home: false, neutral: false })

    expect(html).toContain('class="hf-short-match"')
    expect(html).not.toContain('hf-match-clubs')
    expect(html).toContain('Testclub uit')
    // The home club first: away, so the goals of the opponent come first.
    expect(html).toContain('>0–1<')
    expect(html).toMatch(/hf-short-match.*17 mei 2009.*KNVB Beker.*Finale.*Zijn doelpunt/s)
    expect(html).toContain('hf-list-lines')
    // Without a page it is plain text, and a screen reader hears the day.
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('aria-hidden="true" dateTime')
  })

  it('link to the page of the match with a name that says the day', () => {
    const html = render({}, '/wedstrijd')

    expect(html).toContain('href="/wedstrijd"')
    expect(html).toContain('>, verslag, 17 mei 2009<')
    expect(html).toContain('aria-hidden="true" dateTime="2009-05-17"')
  })

  it('call the page of a match without a report "wedstrijd"', () => {
    expect(render({}, '/wedstrijd', true)).toContain('>, wedstrijd, 17 mei 2009<')
  })
})
