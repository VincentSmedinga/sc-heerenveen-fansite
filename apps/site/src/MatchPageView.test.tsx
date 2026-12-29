import { oldSiteRecordSource, statsApiRecordSource, wikipediaRecordSource } from '@fansite/db/schema'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { dots } from '#src/test-dots'

import { MatchCourseCards, MatchLineupCard, MatchPageView } from './MatchPageView'
import { matchPageDataOf } from './record-view'
import { recordedMatch } from './test-records'

const derived = 'De formatie is afgeleid uit de linie van de spelers en kan afwijken van wat er is gespeeld.'

/** The cards of a match under its header, as the preview in the admin stacks them. */
function cardsOf(recorded: ReturnType<typeof recordedMatch>) {
  const data = matchPageDataOf(recorded, [], true)

  return renderToStaticMarkup(
    <>
      <MatchLineupCard data={data} />
      <MatchCourseCards data={data} />
    </>,
  )
}

/** The page of a match with the record changed as given. */
function pageOf(record: Partial<ReturnType<typeof recordedMatch>['stored']['record']>) {
  const recorded = recordedMatch()

  Object.assign(recorded.stored.record, record)

  return cardsOf(recorded)
}

describe('the sentence under the pitch about a formation that was derived', () => {
  it('is there for a record of the old fansite with a formation that the editors did not save', () => {
    const html = pageOf({ savedBy: null, source: oldSiteRecordSource })

    expect(html).toContain(`<p><span data-nosnippet="true">${derived}</span></p>`)
    // In the reading order: after the pitch and before the substitutes.
    expect(html.indexOf(derived)).toBeGreaterThan(html.indexOf('Uitleg van de merken'))
    expect(html.indexOf(derived)).toBeLessThan(html.indexOf('hf-match-substitutes-group'))
  })

  it('stays above the list of an opponent that is not on the pitch, so it is not read as theirs', () => {
    const html = pageOf({ formationOpponent: null, savedBy: null, source: oldSiteRecordSource })
    const place = html.indexOf(derived)

    expect(place).toBeGreaterThan(html.indexOf('Uitleg van de merken'))
    expect(html.indexOf('Van Testdorp FC hebben we de formatie niet')).toBeGreaterThan(place)
    expect(html.indexOf('hf-match-pitch-roster-list')).toBeGreaterThan(place)
    // Substitutes stand beside a half pitch: they come before the sentences under both.
    expect(html.indexOf('hf-match-substitutes-group')).toBeGreaterThan(html.indexOf('Uitleg van de merken'))
    expect(html.indexOf('hf-match-substitutes-group')).toBeLessThan(place)
  })

  it('is not there for a formation that the editors saved', () => {
    expect(pageOf({ savedBy: 3, source: oldSiteRecordSource })).not.toContain(derived)
  })

  it('is not there for a record without a formation', () => {
    expect(pageOf({ formationOurs: null, savedBy: null, source: oldSiteRecordSource })).not.toContain(derived)
  })

  it('is not there for a record of another source', () => {
    expect(pageOf({ savedBy: null, source: 'het wedstrijdformulier' })).not.toContain(derived)
    expect(pageOf({ savedBy: null, source: null })).not.toContain(derived)
  })
})

describe('the sentence about a line-up of the opponent that we do not have', () => {
  it('stays out of the text of a search result, in a span that Google reads', () => {
    expect(pageOf({ opponentComplete: false })).toContain(
      '<p><span data-nosnippet="true">De opstelling van Testdorp FC hebben we niet.</span></p>',
    )
  })
})

describe('a record of TheStatsAPI, whose order of players says nothing about places (#2174)', () => {
  const sentence = 'op het veld stonden, weten we niet'

  it('lists the line-ups with the substitutes and draws no pitch', () => {
    const html = pageOf({ savedBy: null, source: statsApiRecordSource })

    expect(html).toContain(sentence)
    expect(html).not.toContain('hf-match-pitch-field')
    expect(html).toContain('hf-match-pitch-roster-list')
    expect(html).toContain('hf-match-substitutes-group')
    expect(html).toContain('4-3-3')
  })

  it('draws the pitch again once the editors saved the record', () => {
    const html = pageOf({ savedBy: 3, source: statsApiRecordSource })

    expect(html).not.toContain(sentence)
    expect(html).toContain('hf-match-pitch-field')
  })
})

describe('a record of the line-ups of Wikipedia, which names no bench (#2203)', () => {
  const sentence = 'Wie op de bank bleef, weten we niet.'

  it('says so by our substitutes, once', () => {
    const html = pageOf({ savedBy: null, source: wikipediaRecordSource })

    expect(html.split(sentence)).toHaveLength(2)
    expect(html.indexOf(sentence)).toBeGreaterThan(html.indexOf('hf-match-substitutes-group'))
  })

  it('does not say so once the editors saved the record', () => {
    expect(pageOf({ savedBy: 3, source: wikipediaRecordSource })).not.toContain(sentence)
  })

  it('does not say so for a record of another source', () => {
    expect(pageOf({ savedBy: null, source: statsApiRecordSource })).not.toContain(sentence)
  })
})

describe('the substitutes on the page of a match', () => {
  /** The headings of the substitutes of the two teams, in the order of the source. */
  const headingsOf = (home: boolean) => {
    const recorded = recordedMatch()

    recorded.match.home = home

    const html = cardsOf(recorded)

    return [...html.matchAll(/<h3[^>]*>(Wissels [^<]*(?:<!-- -->)?[^<]*)<\/h3>/gu)].map((match) =>
      match[1]?.replace('<!-- -->', ''),
    )
  }

  it('has the home club first: sc Heerenveen at home', () => {
    expect(headingsOf(true)).toEqual(['Wissels sc Heerenveen', 'Wissels Testdorp FC'])
  })

  it('has the home club first: the opponent in an away match', () => {
    expect(headingsOf(false)).toEqual(['Wissels Testdorp FC', 'Wissels sc Heerenveen'])
  })
})

describe('the bench that did not come on, on the page of a match', () => {
  it('stands in the list of the substitutes of the team that has such a player, and nowhere else', () => {
    const html = cardsOf(recordedMatch())

    // Number 13 of ours sat on the bench and did not come on; the opponent's bench all came on.
    expect(html.match(/niet ingevallen/gu)).toHaveLength(1)
    expect(html).not.toContain('Op de bank sc Heerenveen')
    expect(html.indexOf('niet ingevallen')).toBeGreaterThan(html.indexOf('aria-label="Wissels sc Heerenveen"'))
  })

  it('is not there when nobody on the bench stayed there', () => {
    const recorded = recordedMatch()

    recorded.stored.appearances = recorded.stored.appearances.filter(
      (player) => player.shirtNumber !== 13 || !player.ours,
    )

    expect(cardsOf(recorded)).not.toContain('niet ingevallen')
  })
})

describe('the links to the pages of players on the page of a match', () => {
  const html = cardsOf(recordedMatch())
  const links = [...html.matchAll(/<a [^>]*href="(\/spelers\/[^"]+)"/g)].map((match) => match[1])

  it('links a player of ours who has a page in the course of the match', () => {
    expect(links).toContain('/spelers/ruben-ten-hove')
  })

  it('links a starter who is only on the pitch, by the sentence about him', () => {
    // Brandsma has a page, but played the whole match without a goal or a card.
    expect(html).toMatch(
      /<a class="hf-pitch-player-link" href="\/spelers\/tjerk-brandsma"><span class="hf-visually-hidden">Tjerk Brandsma,/,
    )
  })

  it('links a player of ours who has a page in the list of a team that is not on the pitch', () => {
    const withoutPitch = pageOf({ formationOurs: null })

    expect(withoutPitch).toMatch(
      /<a [^>]*href="\/spelers\/tjerk-brandsma"[^>]*>(<img [^>]*>)?<span[^>]*>(<span class="hf-player-name-given">)?Tjerk/,
    )
  })

  it('leaves a player of the opponent and a player of ours without a page as plain text', () => {
    expect(new Set(links)).toEqual(new Set(['/spelers/ruben-ten-hove', '/spelers/tjerk-brandsma']))
    expect(html).toContain('Dirk Proefland')
    expect(html).not.toMatch(/<a [^>]*>[^<]*Dirk Proefland/)
  })
})

describe('the card of quotes of forum members in the whole page', () => {
  const quotes = {
    quotes: [{ screenName: 'Testlid', text: 'Een verzonnen citaat.', url: 'https://forum.heerenveen.org/d/1/p1' }],
    thread: null,
  }
  const view = (withQuotes: boolean) =>
    renderToStaticMarkup(
      <MatchPageView
        data={{ ...matchPageDataOf(recordedMatch(), [], true), ...(withQuotes ? { quotes } : {}) }}
        preview
      />,
    )

  it('stands after the course in a preview, with a heading one level lower than on the page', () => {
    const html = view(true)

    expect(html).toContain('Een verzonnen citaat.')
    expect(html).toMatch(/<h3[^>]*id="voorbeeld-citaten"/)
    expect(html.indexOf('voorbeeld-citaten')).toBeGreaterThan(html.indexOf('voorbeeld-verloop'))
  })

  it('is not there without quotes', () => {
    const html = view(false)

    expect(html).not.toContain('Wat fans ervan vonden')
    expect(html).not.toContain('contactformulier')
  })
})

describe('the preview in the admin with the facts of a match', () => {
  const data = {
    ...matchPageDataOf(recordedMatch(), [{ label: 'Stadion', value: 'Stadion Proeflaan' }], true),
    meta: 'wo 9 dec 2026 · Eredivisie, speelronde 1',
  }
  const html = renderToStaticMarkup(<MatchPageView data={data} preview />)

  it('has the line with the day and the competition in the header', () => {
    expect(html).toContain(dots('wo 9 dec 2026 · Eredivisie, speelronde 1'))
    expect(html.indexOf('speelronde 1')).toBeLessThan(html.indexOf('id="voorbeeld-opstelling"'))
  })

  it('ends with the card Gegevens, its heading a level lower and no anchor', () => {
    expect(html).toMatch(/<h3[^>]*id="voorbeeld-gegevens"[^>]*>Gegevens<\/h3>/)
    expect(html).not.toContain('href="#voorbeeld-gegevens"')
    expect(html).toContain('Stadion Proeflaan')
    expect(html.indexOf('id="voorbeeld-gegevens"')).toBeGreaterThan(html.indexOf('id="voorbeeld-verloop"'))
  })
})
