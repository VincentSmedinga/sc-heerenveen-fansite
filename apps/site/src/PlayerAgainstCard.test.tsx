import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AgainstMatch } from './player-against'
import type { AsideGoal } from './player-aside'
import type { CareerMatch } from './player-seasons'

import { againstNote, againstSummary, PlayerAgainstCard } from './PlayerAgainstCard'
import { withoutIcons } from './without-icons'

const match = (id: number, extra: Partial<AgainstMatch> = {}): AgainstMatch => ({
  club: 'Ajax',
  competition: 'Eredivisie',
  day: '2007-11-03',
  goals: 1,
  goalsAgainst: 1,
  goalsFor: 3,
  home: true,
  id,
  minutes: 90,
  round: String(id),
  season: '2007/08',
  ...extra,
})

const careerMatch: CareerMatch = {
  clubSlug: 'roda-test',
  competition: 'Eredivisie',
  goalsAgainst: 3,
  goalsFor: 1,
  home: true,
  id: 9,
  matchDate: '1997-05-08',
  opponent: 'Roda Test',
  round: '9',
  season: '1996/97',
}
const goals = {
  goals: [{ match: careerMatch, minute: 5, stoppage: undefined } satisfies AsideGoal],
  intro: 'Voor hij hier kwam, scoorde hij één keer tegen sc Heerenveen.',
}

const render = ({
  goalHref = () => undefined,
  href = () => undefined,
  ...props
}: {
  goalHref?: (match: CareerMatch) => string | undefined
  goals?: typeof goals
  href?: (match: AgainstMatch) => string | undefined
  matches?: AgainstMatch[]
}) =>
  withoutIcons(
    renderToStaticMarkup(
      <PlayerAgainstCard
        goalHref={goalHref}
        goals={props.goals}
        matches={props.matches}
        matchHref={href}
        name="Test Speler"
      />,
    ),
  )

/** The words of each second line of a match, without the tags, and with plain spaces. */
const linesOf = (html: string, without: RegExp) =>
  [...html.matchAll(/<p class="hf-meta">((?:<span[^>]*>)+<time.*?)<\/p>/g)]
    .map(([, line = '']) =>
      line
        .replace(without, '')
        .replace(/<[^>]*>/g, '')
        .replaceAll('\u00a0', ' '),
    )
    .join(' | ')
/** What is on the screen, and what a screen reader hears. */
const seen = (html: string) => linesOf(html, /<span class="hf-visually-hidden">.*?<\/span>/g)
const heard = (html: string) => linesOf(html, /<span aria-hidden="true">.*?<\/span>/g)

describe('againstSummary', () => {
  it('counts the matches and the goals, with the singular for one', () => {
    expect(againstSummary([match(1), match(2, { goals: 0 }), match(3, { goals: 0 })])).toBe('3 wedstrijden, 1 doelpunt')
    expect(againstSummary([match(1, { goals: 0 })])).toBe('1 wedstrijd, 0 doelpunten')
  })
})

describe('the card Tegen ons', () => {
  it('is one card with one heading, the goals on top, the figures, and one list behind a Disclosure', () => {
    const html = render({ goals, matches: [match(1), match(2, { goals: 0 })] })

    expect(html.match(/<h2/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>Tegen ons<\/h2>/)
    expect(html).not.toContain('<h3')
    expect(html).toContain('Voor hij hier kwam, scoorde hij één keer tegen sc Heerenveen.')
    expect(html).toContain('sc Heerenveen – Roda Test 1–3')
    expect(html).toContain('Hij speelde 2 wedstrijden, 1 doelpunt tegen ons.')
    expect(html.match(/<details/g)).toHaveLength(1)
    expect(html).not.toContain('<table')
    expect(html.match(/<ul[^>]*class="hf-list-lines"/g)).toHaveLength(1)
    expect(html.indexOf('hf-list-lines')).toBeGreaterThan(html.indexOf('<details'))
    expect(html.indexOf('Roda Test')).toBeLessThan(html.indexOf('<details'))
    expect(html).toContain(againstNote)
  })

  it('is a list with a name for a screen reader, in the order it gets, with a link to each match that has a page', () => {
    const html = render({
      href: ({ id }) => (id === 1 ? '/wedstrijden/1' : undefined),
      matches: [match(1, { club: 'Vitesse', day: '2008-02-02', goalsAgainst: 0, goalsFor: 2, home: false }), match(2)],
    })

    expect(html).toContain(
      '<ul class="hf-list-lines" aria-label="De wedstrijden van Test Speler tegen sc Heerenveen, de nieuwste eerst" role="list">',
    )
    expect(html.indexOf('Vitesse')).toBeLessThan(html.indexOf('Ajax'))
    expect(html).toContain('<a class="hf-short-match-link" href="/wedstrijden/1">Vitesse uit ')
    expect(html.match(/<a /g)).toHaveLength(1)
    expect(html).toContain('<span class="hf-short-match">Ajax thuis ')
    // The result stands from our side: a match away has their goals first, and they lost it.
    expect(html).toContain('<span aria-hidden="true">0–2</span>')
    expect(html).toContain('0 tegen 2, gewonnen')
  })

  it('says the day with its year, the minutes and the goals in a second line, with dots between them', () => {
    const html = render({ matches: [match(1, { day: '2003-03-05', goals: 2, minutes: 23 })] })

    expect(seen(html)).toContain('5 mrt 2003 · 23 minuten · 2 doelpunten')
    expect(heard(html)).toContain('5 mrt 2003, 23 minuten gespeeld, 2 doelpunten')
    expect(heard(html)).not.toContain('·')
    expect(html).toContain('<time dateTime="2003-03-05">')
    // Each part is a box of its own in the line, so the line only breaks between two parts.
    expect(
      html.match(/<span style="align-items:last baseline;display:inline-flex;max-inline-size:100%">/g),
    ).toHaveLength(3)
  })

  it('names no goals without one, and says one minute and one goal in the singular', () => {
    const without = render({ matches: [match(1, { goals: 0 })] })
    const one = render({ matches: [match(1, { goals: 1, minutes: 1 })] })

    expect(seen(without)).toContain('3 nov 2007 · 90 minuten')
    expect(seen(without)).not.toContain('doelpunt')
    expect(heard(one)).toContain('3 nov 2007, 1 minuut gespeeld, 1 doelpunt')
    expect(seen(one)).toContain('1 minuut · 1 doelpunt')
  })

  it('has only the goals, without a Disclosure, for a player without a match from the reports', () => {
    const html = render({ goalHref: () => '/wedstrijden/9', goals })

    expect(html).toContain('<a href="/wedstrijden/9">sc Heerenveen – Roda Test 1–3</a>')
    expect(html).not.toContain('<details')
    expect(html).not.toContain('hf-list-lines')
  })
})
