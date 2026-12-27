import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { AgainstMatch } from './player-against'

import { againstNote, againstScorerNote, againstSentence, PlayerAgainstCard } from './PlayerAgainstCard'
import { withoutIcons } from './without-icons'

const match = (id: number, extra: Partial<AgainstMatch> = {}): AgainstMatch => ({
  club: 'Ajax',
  competition: 'Eredivisie',
  day: '2007-11-03',
  extraTime: false,
  goals: [],
  goalsAgainst: 1,
  goalsFor: 3,
  home: true,
  id,
  minutes: 90,
  neutral: false,
  round: String(id),
  season: '2007/08',
  ...extra,
})

const goal = { minute: 5, penalty: false, score: { away: 0, home: 1 } }

const render = ({
  href = () => undefined,
  matches,
  seasons = ['2007/08'],
}: {
  href?: (match: AgainstMatch) => string | undefined
  matches: AgainstMatch[]
  seasons?: string[]
}) =>
  withoutIcons(
    renderToStaticMarkup(<PlayerAgainstCard matches={matches} matchHref={href} name="Test Speler" seasons={seasons} />),
  )

/** The words of each second line of a match, without the tags, and with plain spaces. */
const linesOf = (html: string, without: RegExp) =>
  [...html.matchAll(/<p class="hf-meta">((?:<span[^>]*>)+<time.*?)<\/p>/g)].map(([, line = '']) =>
    line
      .replace(without, '')
      .replace(/<[^>]*>/g, '')
      .replaceAll(' ', ' ')
      // The space after a ball is left when the test takes the icons out.
      .replace(/ {2,}/g, ' ')
      .trim(),
  )
/** What is on the screen, and what a screen reader hears. */
const seen = (html: string) => linesOf(html, /<span class="hf-visually-hidden">.*?<\/span>/g)
const heard = (html: string) => linesOf(html, /<span aria-hidden="true">.*?<\/span>/g)

describe('againstSentence', () => {
  const scored = [match(1, { goals: [goal, goal], season: '1996/97' }), match(2, { season: '1997/98' })]

  it('says how often he scored before he came, after he left, or only "tegen ons"', () => {
    expect(againstSentence(scored, ['2001/02', '1999/00'])).toBe('Voor hij hier kwam, scoorde hij twee keer tegen ons.')
    expect(againstSentence(scored, ['1994/95'])).toBe('Nadat hij hier wegging, scoorde hij twee keer tegen ons.')
    expect(againstSentence(scored, ['1996/97'])).toBe('Hij scoorde twee keer tegen ons.')
    expect(againstSentence(scored, ['1994/95', '2001/02'])).toBe('Hij scoorde twee keer tegen ons.')
    expect(againstSentence(scored, [])).toBe('Hij scoorde twee keer tegen ons.')
  })

  it('looks only at the seasons of the matches he scored in', () => {
    const later = [match(1, { goals: [goal], season: '1996/97' }), match(2, { season: '2005/06' })]

    expect(againstSentence(later, ['2000/01'])).toBe('Voor hij hier kwam, scoorde hij één keer tegen ons.')
  })

  it('counts every goal of the list, in words up to ten and in figures above', () => {
    const many = (count: number) => [match(1, { goals: Array.from({ length: count }, () => goal) })]

    expect(againstSentence(many(10), ['2007/08'])).toBe('Hij scoorde tien keer tegen ons.')
    expect(againstSentence(many(11), ['2007/08'])).toBe('Hij scoorde 11 keer tegen ons.')
  })

  it('says how many matches he played when he did not score', () => {
    expect(againstSentence([match(1), match(2)], ['2000/01'])).toBe('Hij speelde 2 wedstrijden tegen ons.')
    expect(againstSentence([match(1)], ['2000/01'])).toBe('Hij speelde 1 wedstrijd tegen ons.')
  })
})

describe('the card Tegen ons', () => {
  it('says neutraal for a match on neutral ground, with the words for a screen reader (#1855)', () => {
    const html = render({ matches: [match(1, { club: 'FC Twente', home: true, neutral: true })] })

    expect(html).toContain('<span class="hf-short-match">FC Twente ')
    expect(html).toContain('neutraal')
    expect(html).toContain('op neutraal terrein')
    expect(html).not.toContain('FC Twente thuis')
  })

  it('is one card with one heading, one sentence and one open list with lines', () => {
    const html = render({ matches: [match(1, { goals: [goal] }), match(2)] })

    expect(html.match(/<h2/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>Tegen ons<\/h2>/)
    expect(html).not.toContain('<h3')
    expect(html).toContain('Hij scoorde één keer tegen ons.')
    expect(html).not.toContain('Hij speelde')
    expect(html).not.toContain('<details')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('<dl')
    expect(html.match(/<ul[^>]*class="hf-list-lines"/g)).toHaveLength(1)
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

  it('follows the shoot-out in the result and the colour, won away or lost at home', () => {
    const level = { goalsAgainst: 2, goalsFor: 2 }
    const html = render({
      matches: [
        match(1, { ...level, club: 'Vitesse', home: false, penaltiesAgainst: 4, penaltiesFor: 5 }),
        match(2, { ...level, penaltiesAgainst: 3, penaltiesFor: 2 }),
      ],
    })

    // The score after extra time is on the screen; only a screen reader gets the penalties.
    expect(html.match(/<span aria-hidden="true">2–2<\/span>/g)).toHaveLength(2)
    expect(html).toMatch(/hf-short-match-win.*, 2 tegen 2, na strafschoppen 4 tegen 5, gewonnen/)
    expect(html).toMatch(/hf-short-match-loss.*, 2 tegen 2, na strafschoppen 2 tegen 3, verloren/)
  })

  it('says the day with its year, the minutes and per goal the minute and the score, with dots between them', () => {
    const goals = [goal, { minute: 59, penalty: false, score: { away: 1, home: 2 } }]
    const html = render({ matches: [match(1, { day: '2003-03-05', goals, home: false })] })

    // Away, so the home club is the one he played for, and it comes first.
    expect(seen(html)).toEqual(['5 mrt 2003 · 90 minuten · 5’ 1–0 · 59’ 2–1'])
    expect(heard(html)).toEqual([
      '5 mrt 2003, 90 minuten gespeeld, Doelpunt, Minuut 5, stand 1 tegen 0, achter, Doelpunt, Minuut 59, stand 2 tegen 1, achter',
    ])
    expect(html).toContain('<time dateTime="2003-03-05">')
    // With a minute or a score for every goal, the line has no number of goals.
    expect(seen(html)[0]).not.toContain('doelpunt')
    expect(heard(html)[0]?.match(/doelpunt/gi)).toHaveLength(2)
    // Each part is a box of its own in the line, so the line only breaks between two parts.
    expect(
      html.match(/<span style="align-items:last baseline;display:inline-flex;max-inline-size:100%">/g),
    ).toHaveLength(4)
  })

  it('has added time, "str." for a penalty, and the word for it under the list only then', () => {
    const html = render({
      matches: [match(1, { goals: [{ minute: 45, penalty: true, score: { away: 0, home: 1 }, stoppageMinutes: 2 }] })],
    })
    const without = render({ matches: [match(1, { goals: [goal] })] })

    expect(seen(html)).toEqual(['3 nov 2007 · 90 minuten · 45+2’ 1–0 str.'])
    expect(heard(html)[0]).toContain('Minuut 45 plus 2, stand 1 tegen 0, voor, strafschop')
    expect(html).toContain('str. strafschop')
    expect(without).not.toContain('str. strafschop')
  })

  it('has the minute or the score alone when it knows only that', () => {
    const lines = seen(
      render({
        matches: [
          match(1, { goals: [{ minute: 30, penalty: false }] }),
          match(2, { goals: [{ penalty: false, score: { away: 0, home: 1 } }] }),
        ],
      }),
    )

    // The goal stands there, so there is no number of goals.
    expect(lines).toEqual(['3 nov 2007 · 90 minuten · 30’', '3 nov 2007 · 90 minuten · 1–0'])
  })

  it('says how many goals there were when it has nothing about them, before the ones it can tell', () => {
    const nothing = { penalty: false }

    expect(seen(render({ matches: [match(1, { goals: [nothing] })] }))).toEqual([
      '3 nov 2007 · 90 minuten · 1 doelpunt',
    ])
    expect(seen(render({ matches: [match(1, { goals: [nothing, nothing] })] }))).toEqual([
      '3 nov 2007 · 90 minuten · 2 doelpunten',
    ])
    expect(seen(render({ matches: [match(1, { goals: [{ minute: 30, penalty: false }, nothing] })] }))).toEqual([
      '3 nov 2007 · 90 minuten · 2 doelpunten · 30’',
    ])
    expect(seen(render({ matches: [match(1, { goals: [{ penalty: true }] })] }))).toEqual([
      '3 nov 2007 · 90 minuten · 1 doelpunt · str.',
    ])
  })

  it('has the ball before each goal and before the number of goals, on one line with it (#2490)', () => {
    const nothing = { penalty: false }
    const balled = (goals: AgainstMatch['goals']) => {
      const html = renderToStaticMarkup(
        <PlayerAgainstCard matches={[match(1, { goals })]} matchHref={() => undefined} name="Test" seasons={[]} />,
      )

      // What follows each ball inside the span that doesn't break, without the hidden words.
      return [...html.matchAll(/<span style="white-space:nowrap"><svg\b(.*?)<\/svg> (.*?)<\/span><\/span>/g)].map(
        ([, svg = '', after = '']) => {
          expect(svg).toContain('aria-hidden="true"')
          expect(svg).not.toContain('aria-label')

          // The last hidden words lose their closing tag to the end of the match above.
          return (
            after
              .replace(/<span class="hf-visually-hidden">.*?(<\/span>|$)/g, '')
              .replace(/<[^>]*>/g, '')
              // The dot before a next part of the line.
              .replace(/\s·$/u, '')
          )
        },
      )
    }

    expect(balled([goal, { minute: 59, penalty: true }])).toEqual(['5’ 1–0', '59’ str.'])
    expect(balled([{ penalty: false, score: { away: 0, home: 1 } }])).toEqual(['1–0'])
    expect(balled([nothing, nothing])).toEqual(['2 doelpunten'])
    expect(balled([nothing])).toEqual(['1 doelpunt'])
    // "str." alone has no ball of its own: the number of goals before it has one.
    expect(balled([{ penalty: true }])).toEqual(['1 doelpunt'])
  })

  it('says "doelpunt" once for each goal when the number of goals has said it (#2490)', () => {
    const html = render({ matches: [match(1, { goals: [{ minute: 30, penalty: false }, { penalty: false }] })] })

    expect(heard(html)).toEqual(['3 nov 2007, 90 minuten gespeeld, 2 doelpunten, Minuut 30'])
  })

  it('leaves the minutes out without them, and says one minute in the singular', () => {
    const unknown = match(1, { goals: [goal] })

    delete unknown.minutes

    const without = render({ matches: [unknown] })
    const one = render({ matches: [match(1, { minutes: 1 })] })

    expect(seen(without)).toEqual(['3 nov 2007 · 5’ 1–0'])
    expect(heard(without)[0]).not.toContain('gespeeld')
    expect(seen(one)).toEqual(['3 nov 2007 · 1 minuut'])
    expect(heard(one)).toEqual(['3 nov 2007, 1 minuut gespeeld'])
    expect(heard(one)[0]).not.toContain('·')
  })

  it('says under the list which matches it has, for a player who scored and for one who did not', () => {
    const scorer = render({ matches: [match(1, { goals: [goal] })] })
    const other = render({ matches: [match(1)] })

    expect(scorer).toContain(againstScorerNote)
    expect(scorer).not.toContain(againstNote)
    expect(other).toContain(againstNote)
    expect(other).not.toContain(againstScorerNote)
    expect(againstScorerNote).toBe(
      'Wedstrijden zonder doelpunt staan er alleen als we de opstelling van de tegenstander kennen.',
    )
  })

  it('shows five matches and a button for the rest, with every match in the page', () => {
    const matches = (count: number) => Array.from({ length: count }, (_, index) => match(index + 1))
    const long = render({ matches: matches(6) })
    const short = render({ matches: matches(5) })

    expect(long.match(/<li/g)).toHaveLength(6)
    expect(long).toContain('aria-expanded="false"')
    expect(long).toContain('Toon alle 6 wedstrijden')
    expect(long).toContain('.hf-list-lines > li:nth-child(n + 6)')
    expect(long).toContain('@media screen and (scripting: enabled)')
    // The list is a child of the block, which is what makes ShowAll hide its items.
    expect(long).toMatch(/<\/style><ul class="hf-list-lines"/)
    expect(short).not.toContain('<button')
    expect(short).not.toContain('<style')
  })
})

describe('the card Tegen ons after extra time (#2644)', () => {
  it('says "n.v." on the line of a match that went to extra time, and not on another', () => {
    const extra = render({ matches: [match(1, { competition: 'KNVB Beker', extraTime: true, goalsFor: 1 })] })

    expect(extra).toContain('class="hf-short-match-extra-time')
    expect(render({ matches: [match(1)] })).not.toContain('class="hf-short-match-extra-time')
  })
})

describe('the card Tegen ons on a page with a choice of competition (#2705)', () => {
  it('says in one line what it counts, before the sentence about the line-ups', () => {
    const html = renderToStaticMarkup(
      <PlayerAgainstCard
        hasChoice
        matches={[match(1)]}
        matchHref={() => undefined}
        name="Test Speler"
        seasons={['2007/08']}
      />,
    )

    expect(html).toContain(`Alle competities, ook bij een andere keuze. ${againstNote}</p>`)
  })
})
