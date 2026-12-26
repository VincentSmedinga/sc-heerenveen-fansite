import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { EuropeanReferee } from './european-referees'
import type { AllMatch } from './matches'

import { matchKey } from './all-time-players'
import { europeanRefereesOf } from './european-referees'
import { EuropeanRefereesCard } from './EuropeanRefereesCard'
import { themeMatches } from './test-theme-matches'
import { withoutIcons } from './without-icons'

// One match each, the referee with the highest number last.
const refereesOf = (count: number): EuropeanReferee[] =>
  europeanRefereesOf(
    Array.from({ length: count }, (_, index): AllMatch => ({
      ...themeMatches[0]!,
      competition: 'UEFA Cup',
      matchDate: `2004-09-${String(index + 1).padStart(2, '0')}`,
      referee: `Test Fluiter ${index + 1}`,
      refereeFamilyName: `Fluiter ${index + 1}`,
      refereeGivenName: 'Test',
      season: '2004/05',
    })),
    'all',
  ).referees

const card = (count: number, { hrefs = new Map<string, string>(), known = count, played = count, top = true } = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      <EuropeanRefereesCard known={known} played={played} referees={refereesOf(count)} reportHrefs={hrefs} top={top} />,
    ),
  )

const namesOf = (html: string) => [...html.matchAll(/hf-player-name-surname">([^<]+)</g)].map(([, name]) => name)

describe('EuropeanRefereesCard', () => {
  it('shows the 5 who had us last, newest first, with a link to all of them', () => {
    const html = card(7, { known: 7, played: 9 })

    expect(namesOf(html)).toEqual(['Fluiter 7', 'Fluiter 6', 'Fluiter 5', 'Fluiter 4', 'Fluiter 3'])
    expect(html).toContain(
      'De 5 die ons het laatst floten. Van 2 van de 9 wedstrijden kennen we de scheidsrechter niet.',
    )
    expect(html).toContain('href="/wedstrijden/rondom/scheidsrechters/europa"')
    expect(html).toContain('Alle 7 scheidsrechters in Europa')
  })

  it('has no sentence about 5 and no link with 5 referees or fewer', () => {
    const html = card(5)

    expect(namesOf(html)).toHaveLength(5)
    expect(html).not.toContain('floten')
    expect(html).not.toContain('scheidsrechters/europa')
  })

  it('shows every referee of a season, without a link', () => {
    const html = card(7, { top: false })

    expect(namesOf(html)).toHaveLength(7)
    expect(html).not.toContain('scheidsrechters/europa')
  })

  it('links a match to its page when it has one', () => {
    const hrefs = new Map([[matchKey('2004/05', 'UEFA Cup', themeMatches[0]!.round), '/wedstrijden/een']])

    expect(card(1, { hrefs })).toContain('href="/wedstrijden/een"')
    // The name of the link ends with the day of the match.
    expect(card(1, { hrefs })).toMatch(/<span class="hf-visually-hidden">, \d{1,2} [a-z]{3} \d{4}<\/span><\/a>/)
  })

  it('is left out without a referee', () => {
    expect(card(0)).toBe('')
  })
})
