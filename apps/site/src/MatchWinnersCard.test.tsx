import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatchWinnersCard } from './MatchWinnersCard'
import { withoutIcons } from './without-icons'

// The sentences of the card Matchwinnaars and its list of matches. The card is made up: the
// count itself is tested with `matchWinnersOf`.

type Win = Winners['winsOf'] extends Map<string, (infer Item)[]> ? Item : never
type Winners = Parameters<typeof MatchWinnersCard>[0]['winners']

/** Three wins, two of them by one goal, which we can't follow. */
const noPlayer: Winners = {
  all: [],
  close: 2,
  followed: 0,
  ownGoals: 0,
  top: { left: [], shown: [] },
  wins: 3,
  winsOf: new Map(),
}

/** The same wins, all of which we can follow. */
const followed: Winners = { ...noPlayer, followed: 2 }

const textOf = (props: Partial<Parameters<typeof MatchWinnersCard>[0]>, winners: Winners = noPlayer) =>
  renderToStaticMarkup(
    <MatchWinnersCard competition="all" matches={[]} reportHrefs={new Map()} winners={winners} {...props} />,
  )
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

describe('MatchWinnersCard', () => {
  it('has no card for a season without a win', () => {
    expect(textOf({}, { ...noPlayer, wins: 0 })).toBe('')
  })

  it('says what a match winner is, on the card of a season and of all seasons', () => {
    const explanation = 'De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd.'

    for (const allSeasons of [false, true]) {
      const html = renderToStaticMarkup(
        <MatchWinnersCard
          allSeasons={allSeasons}
          competition="all"
          matches={[]}
          reportHrefs={new Map()}
          winners={noPlayer}
        />,
      )

      // Right under the heading, before what the card shows.
      expect(html).toContain(`</div><p>${explanation}</p>`)
      expect(html.indexOf('</h2>')).toBeLessThan(html.indexOf(explanation))
    }
  })

  it.each([
    [
      'the season that runs',
      {},
      'Dit seizoen had nog geen zege een matchwinnaar.',
      'Van dit seizoen kennen we nog geen matchwinnaar.',
    ],
    [
      'a season that is over',
      { seasonOnImage: '2023/24' },
      'In 2023/24 had geen zege een matchwinnaar.',
      'Van 2023/24 kennen we geen matchwinnaar.',
    ],
    [
      'all seasons',
      { allSeasons: true },
      'Geen zege had een matchwinnaar.',
      'Van geen enkele zege kennen we de matchwinnaar.',
    ],
  ])('says for %s that no win had a match winner, or that we know none', (_, props, none, unknown) => {
    expect(textOf(props, followed)).toContain(none)
    expect(textOf(props, followed)).not.toContain(unknown)
    expect(textOf(props)).toContain(unknown)
    expect(textOf(props)).not.toContain(none)
    // A season in which no win was by one goal: there is nothing we can't follow.
    expect(textOf(props, { ...noPlayer, close: 0 })).toContain(none)
  })

  it('says of how many wins by one goal we don’t know whether there was a match winner', () => {
    expect(textOf({}, { ...noPlayer, close: 253, followed: 224 })).toContain(
      'Van 29 van de 253 zeges met één doelpunt verschil weten we niet of er een matchwinnaar was.',
    )
    expect(textOf({}, { ...noPlayer, close: 1, followed: 0 })).toContain(
      'Van de enige zege met één doelpunt verschil weten we niet of er een matchwinnaar was.',
    )
    expect(textOf({}, { ...noPlayer, close: 1200, followed: 100 })).toContain('Van 1.100 van de 1.200 zeges')
    expect(textOf({}, followed)).not.toContain('weten we niet')
    expect(textOf({}, { ...noPlayer, close: 0 })).not.toContain('weten we niet')
  })

  it('says in how many wins an own goal of the opponent decided, in the singular and the plural', () => {
    expect(textOf({}, { ...noPlayer, ownGoals: 1 })).toContain(
      'Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.',
    )
    expect(textOf({}, { ...noPlayer, ownGoals: 12 })).toContain(
      'Bij 12 zeges was een eigen doelpunt van de tegenstander beslissend.',
    )
  })

  it('says nothing about the data when we can follow every win by one goal and no own goal decided', () => {
    const player = {
      givenName: 'Pier',
      id: 'person:1',
      scorer: { givenName: 'Pier', player: 'Pier Dader', surname: 'Dader' },
    }
    const winners = {
      ...followed,
      all: [{ id: player.id, position: 1, scorer: player.scorer, times: 3 }],
      top: { left: [], shown: [{ id: player.id, position: 1, scorer: player.scorer, times: 3 }] },
    }
    const text = textOf({}, winners)

    expect(text).toContain('Dader')
    expect(text).not.toContain('weten we niet')
    // A card of a season leads nowhere.
    expect(text).not.toContain('matchwinnaars')
  })

  const scorer = { givenName: 'Pier', player: 'Pier Dader', surname: 'Dader' }
  const placeOf = (id: string) => ({ id, position: 1, scorer, times: 1 })
  const win: Win = {
    id: 'name:dader',
    match: {
      competition: 'Eredivisie',
      date: '2025-09-12',
      extraTime: false,
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      neutral: false,
      opponent: 'FC Proef',
      round: 'Speelronde 1',
      season: '2025/26',
    },
    minute: 12,
    penalty: false,
    scorer,
    stoppage: null,
  }
  const htmlOf = (count: number, competition: 'all' | 'cup' = 'all') => {
    const all = Array.from({ length: count }, (_, index) => placeOf(`player:${index}`))
    const winners = {
      ...followed,
      all,
      top: { left: [], shown: all.slice(0, 1) },
      winsOf: new Map([['player:0', [win]]]),
    }

    return renderToStaticMarkup(
      <MatchWinnersCard allSeasons competition={competition} matches={[]} reportHrefs={new Map()} winners={winners} />,
    )
  }

  it('ends the card of all seasons with the link to every match winner, with the number and the choice', () => {
    const words = (html: string) => html.replaceAll(/<[^>]*>/g, '')

    expect(htmlOf(149)).toContain('<a href="/spelers/doelpunten/matchwinnaars">')
    expect(words(htmlOf(149))).toContain('Alle 149 matchwinnaars')
    expect(htmlOf(149, 'cup')).toContain('href="/spelers/doelpunten/matchwinnaars?competitie=beker"')
    expect(words(htmlOf(1))).toContain('De matchwinnaar')
    expect(words(htmlOf(1))).not.toContain('Alle 1 ')
  })

  it('has no rows that open on the card of all seasons', () => {
    expect(htmlOf(2)).not.toContain('hf-top-scorers-panel')
    expect(htmlOf(2)).not.toContain('<details')
  })

  it('has no link when the card of all seasons shows no player', () => {
    const html = renderToStaticMarkup(
      <MatchWinnersCard allSeasons competition="all" matches={[]} reportHrefs={new Map()} winners={noPlayer} />,
    )

    expect(html).not.toContain('/matchwinnaars')
  })

  it('says how many share a place in a sentence when they are too many to name, and keeps the link (#2611)', () => {
    const all = Array.from({ length: 6 }, (_, index) => placeOf(`player:${index}`))
    const winners = { ...followed, all, top: { left: all, shown: [] } }
    const html = renderToStaticMarkup(
      <MatchWinnersCard allSeasons competition="all" matches={[]} reportHrefs={new Map()} winners={winners} />,
    )

    expect(html).toContain('6 spelers met één beslissende zege')
    expect(html).not.toContain('<table')
    expect(html).toContain('href="/spelers/doelpunten/matchwinnaars"')
  })

  describe('the list of matches on the card of a season', () => {
    const later: Win = {
      ...win,
      match: { ...win.match, date: '2025-11-08', goalsAgainst: 1, goalsFor: 2, home: false, round: 'Speelronde 12' },
      minute: 90,
      penalty: true,
      scorer: { givenName: 'Wouter', href: '/spelers/wouter-proefman', player: 'Wouter Proefman', surname: 'Proefman' },
      stoppage: 2,
    }
    const listOf = (wins: Win[], reportHrefs = new Map<string, string>()) =>
      withoutIcons(
        renderToStaticMarkup(
          <MatchWinnersCard
            competition="all"
            matches={[]}
            reportHrefs={reportHrefs}
            winners={{
              ...followed,
              all: [placeOf('name:dader')],
              top: { left: [], shown: [placeOf('name:dader')] },
              winsOf: new Map([['name:dader', wins]]),
            }}
          />,
        ),
      ).replaceAll('<!-- -->', '')

    it('says neutraal, and op neutraal terrein for a screen reader, on a match on neutral ground (#1855)', () => {
      const final = { ...win, match: { ...win.match, neutral: true, opponent: 'FC Twente' } }
      const html = listOf([final])

      expect(html).toContain('FC Twente ')
      expect(html).toContain('neutraal')
      expect(html).toContain('op neutraal terrein')
      expect(html).not.toContain('FC Twente thuis')
    })

    /** The items as the eye reads them, and as a screen reader hears them. */
    const itemsOf = (html: string, hidden: RegExp) =>
      [...html.matchAll(/<li>(.*?)<\/li>/g)].map(([, item]) =>
        item!
          .replaceAll(hidden, '')
          .replaceAll(/<\/?strong[^>]*>/g, '')
          .replaceAll(/<[^>]*>/g, ' ')
          .replaceAll(/\s+/g, ' ')
          .replaceAll(' ,', ',')
          .replaceAll('\u00a0', ' ')
          .trim(),
      )
    const seen = (html: string) => itemsOf(html, /<span class="hf-visually-hidden">[^<]*<\/span>/g)
    // The pieces of a goal are spans inside what is hidden: unwrap them first.
    const heard = (html: string) =>
      itemsOf(
        html.replaceAll(/<span class="hf-short-goal-piece">((?:(?!<\/span>).)*)<\/span>/g, '$1'),
        /<span aria-hidden="true">(?:(?!<\/span>).)*<\/span>|<span aria-hidden="true"><\/span>/g,
      )

    it('gives every player of a shared place a row of their own, which opens', () => {
      const places = [placeOf('name:dader'), placeOf('name:ander')]
      const html = renderToStaticMarkup(
        <MatchWinnersCard
          competition="all"
          matches={[]}
          reportHrefs={new Map()}
          winners={{
            ...followed,
            all: places,
            top: { left: [], shown: places },
            winsOf: new Map([
              ['name:ander', [later]],
              ['name:dader', [win]],
            ]),
          }}
        />,
      )

      expect(html.match(/<th scope="row">/g)).toHaveLength(2)
      expect(html.match(/class="hf-top-scorers-panel" hidden=""/g)).toHaveLength(2)
    })

    it('is a named list with lines, each win with the match and under it the day, the competition and the goal', () => {
      const html = listOf([later, win])

      expect(html).toContain('<ul class="hf-list-lines" aria-label="De zeges die Pier Dader besliste" role="list">')
      expect(seen(html)).toEqual([
        expect.stringMatching(/^FC Proef uit 1–2 8 nov 2025 · Eredivisie · 90\+2’ str\.$/),
        expect.stringMatching(/^FC Proef thuis 1–0 12 sep 2025 · Eredivisie · 12’$/),
      ])
      expect(heard(html)[0]).toContain('8 nov 2025, Eredivisie, Doelpunt, Minuut 90 plus 2, strafschop')
      expect(heard(html)[1]).toContain('12 sep 2025, Eredivisie, Doelpunt, Minuut 12')
      expect(heard(html)[1]).not.toContain('strafschop')
      expect(html).toContain('<time dateTime="2025-11-08">8 nov 2025</time>')
    })

    it('links the match when it has a page', () => {
      const html = listOf([later], new Map([['2025/26|Eredivisie|Speelronde 12', '/wedstrijden/2025-26/proef']]))

      expect(html).toContain('href="/wedstrijden/2025-26/proef"')
    })

    it('leaves the minute out of a goal that has none, without a loose dot', () => {
      const html = listOf([{ ...win, minute: null }])

      expect(seen(html)).toEqual(['FC Proef thuis 1–0 12 sep 2025 · Eredivisie'])
      expect(html).not.toMatch(/minuut/i)
      expect(html).not.toContain('str.')
    })

    it('keeps "str." for a penalty without a minute', () => {
      const html = listOf([{ ...win, minute: null, penalty: true }])

      expect(seen(html)).toEqual(['FC Proef thuis 1–0 12 sep 2025 · Eredivisie · str.'])
      expect(heard(html)[0]).toContain('Eredivisie, Doelpunt, Strafschop')
    })

    it('says what "str." is under the list when a penalty is in it, and only then', () => {
      expect(listOf([later])).toContain('str. strafschop')
      expect(listOf([win])).not.toContain('str. strafschop')
    })
  })

  /** Players who decided a win: `times` for each, the first places first. */
  const winnersOf = (times: number[], shown: number): Winners => {
    const all = times.map((count, index) => ({
      id: `name:speler-${index}`,
      position: index + 1,
      scorer: { givenName: 'Pier', player: `Pier Speler${index}`, surname: `Speler${index}` },
      times: count,
    }))

    return {
      ...followed,
      all,
      top: { left: [], shown: all.slice(0, shown) },
      winsOf: new Map(all.map(({ id }) => [id, [{ ...win, id }]])),
    }
  }

  // The last word of a button stands in a box with its arrow, so tags are taken out first.
  const cardOf = (winners: Winners) =>
    renderToStaticMarkup(<MatchWinnersCard competition="all" matches={[]} reportHrefs={new Map()} winners={winners} />)
      .replaceAll(/<svg.*?<\/svg>/g, '')
      .replaceAll(/<\/?span[^>]*>/g, '')

  it('has every match winner of a season, those after the top five behind a button (#2647)', () => {
    const html = cardOf(winnersOf([7, 6, 5, 4, 3, 2, 1], 5))

    expect(html).toContain('>Toon alle 7 matchwinnaars</button>')
    expect(html).toContain('Speler6')
    // Each opens to its wins, and the sixth row is the first that is hidden.
    expect(html).toContain('tbody &gt; tr:nth-child(n + 6 of :not(.hf-top-scorers-panel))'.replace('&gt;', '>'))
    expect(html).not.toContain('De top 5')
  })

  it('has no bars while the closed list is one player (issue 2667)', () => {
    expect(cardOf(winnersOf([9, 1, 1, 1, 1, 1, 1], 1))).not.toContain('hf-bar-head')
    expect(cardOf(winnersOf([9, 2, 1, 1, 1, 1, 1], 2))).toContain('hf-bar-head')
  })

  it('has no button when the top five is everybody', () => {
    expect(cardOf(winnersOf([3, 2], 2))).not.toContain('Toon alle')
  })

  it('says how many share the first place when they are too many, above the button', () => {
    const winners = winnersOf([1, 1, 1, 1, 1, 1], 0)
    const html = cardOf({ ...winners, top: { left: winners.all, shown: [] } })

    expect(html).toContain('6 spelers met één beslissende zege')
    expect(html).toContain('>Toon alle 6 matchwinnaars</button>')
    // Nothing of the table shows until the button, and every player is there without script.
    expect(html).toContain('> :not(style, .hf-show-all-note, .hf-show-all-button) { display: none; }')
    expect(html).toContain('Speler5')
  })
})
