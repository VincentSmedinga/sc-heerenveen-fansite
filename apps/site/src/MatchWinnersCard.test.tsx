import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatchWinnersCard } from './MatchWinnersCard'
import { withoutIcons } from './without-icons'

// The sentences of the card Matchwinnaars and its list of matches. The card is made up: the
// count itself is tested with `matchWinnersOf`.

type Winners = Parameters<typeof MatchWinnersCard>[0]['winners']

/** Three wins, two of them by one goal, which we can't follow. */
const noPlayer: Winners = {
  all: [],
  close: 2,
  followed: 0,
  list: [],
  ownGoals: 0,
  top: [],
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
    const winners = { ...followed, top: [{ id: player.id, position: 1, scorer: player.scorer, times: 3 }] }
    const text = textOf({}, winners)

    expect(text).toContain('Dader')
    expect(text).not.toContain('weten we niet')
    expect(text).not.toContain('Toon de wedstrijden')
    // A card of a season leads nowhere.
    expect(text).not.toContain('matchwinnaars')
  })

  const scorer = { givenName: 'Pier', player: 'Pier Dader', surname: 'Dader' }
  const placeOf = (id: string) => ({ id, position: 1, scorer, times: 1 })
  const win: Winners['list'][number] = {
    id: 'name:dader',
    match: {
      competition: 'Eredivisie',
      date: '2025-09-12',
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
    const winners = { ...followed, all, list: [win], top: all.slice(0, 1) }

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

  it('has no block with the wins on the card of all seasons', () => {
    expect(htmlOf(2)).not.toContain('Toon de wedstrijden')
    expect(htmlOf(2)).not.toContain('<details')
  })

  it('has no link when the card of all seasons shows no player', () => {
    const html = renderToStaticMarkup(
      <MatchWinnersCard allSeasons competition="all" matches={[]} reportHrefs={new Map()} winners={noPlayer} />,
    )

    expect(html).not.toContain('/matchwinnaars')
  })

  describe('the list of matches on the card of a season', () => {
    const later: Winners['list'][number] = {
      ...win,
      match: { ...win.match, date: '2025-11-08', goalsAgainst: 1, goalsFor: 2, home: false, round: 'Speelronde 12' },
      minute: 90,
      penalty: true,
      scorer: { givenName: 'Wouter', href: '/spelers/wouter-proefman', player: 'Wouter Proefman', surname: 'Proefman' },
      stoppage: 2,
    }
    const listOf = (list: Winners['list'], reportHrefs = new Map<string, string>()) =>
      withoutIcons(
        renderToStaticMarkup(
          <MatchWinnersCard
            competition="all"
            matches={[]}
            reportHrefs={reportHrefs}
            winners={{ ...followed, all: [placeOf('name:dader')], list, top: [placeOf('name:dader')] }}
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
    const heard = (html: string) =>
      itemsOf(html, /<span aria-hidden="true">(?:(?!<\/span>).)*<\/span>|<span aria-hidden="true"><\/span>/g)

    it('is a named list with lines, each win with the match and under it the day, the player and the goal', () => {
      const html = listOf([later, win])

      expect(html).toContain(
        '<ul class="hf-list-lines" aria-label="De zeges die de spelers in de tabel beslisten, de nieuwste eerst" role="list">',
      )
      expect(seen(html)).toEqual([
        expect.stringMatching(/^FC Proef uit 1–2 8 nov 2025 · Wouter Proefman · 90\+2’ str\.$/),
        expect.stringMatching(/^FC Proef thuis 1–0 12 sep 2025 · Pier Dader · 12’$/),
      ])
      expect(heard(html)[0]).toContain('8 nov 2025, Wouter Proefman, Minuut 90 plus 2, strafschop')
      expect(heard(html)[1]).toContain('12 sep 2025, Pier Dader, Minuut 12')
      expect(heard(html)[1]).not.toContain('strafschop')
      expect(html).toContain('<time dateTime="2025-11-08">8 nov 2025</time>')
    })

    it('keeps each part and its dot together, also a linked name', () => {
      const html = listOf([later])
      const part = '<span style="align-items:last baseline;display:inline-flex;max-inline-size:100%">'

      // The day, the player and the goal: a box each, with its content and mostly a dot.
      expect(html.split(part)).toHaveLength(4)
      expect(html).toContain('</a></span></span><span aria-hidden="true">')
    })

    it('has no score after the minute and no competition', () => {
      const [item] = seen(listOf([win]))

      expect(item).not.toContain('Eredivisie')
      expect(item?.match(/1–0/g)).toHaveLength(1)
    })

    it('links the match and the player when they have a page', () => {
      const html = listOf([later], new Map([['2025/26|Eredivisie|Speelronde 12', '/wedstrijden/2025-26/proef']]))

      expect(html).toContain('href="/wedstrijden/2025-26/proef"')
      expect(html).toContain('href="/spelers/wouter-proefman"')
    })

    it('leaves the minute out of a goal that has none, without a loose dot', () => {
      const html = listOf([{ ...win, minute: null }])

      expect(seen(html)).toEqual(['FC Proef thuis 1–0 12 sep 2025 · Pier Dader'])
      expect(html).not.toContain('0e minuut')
      expect(html).not.toMatch(/minuut/i)
      expect(html).not.toContain('str.')
    })

    it('keeps "str." for a penalty without a minute', () => {
      const html = listOf([{ ...win, minute: null, penalty: true }])

      expect(seen(html)).toEqual(['FC Proef thuis 1–0 12 sep 2025 · Pier Dader · str.'])
      expect(heard(html)[0]).toContain('Pier Dader, Strafschop')
      expect(html).not.toMatch(/minuut/i)
    })

    it('says what "str." is under the list when a penalty is in it, and only then', () => {
      expect(listOf([later])).toContain('str.: strafschop')
      expect(listOf([win])).not.toContain('str.: strafschop')
    })
  })
})
