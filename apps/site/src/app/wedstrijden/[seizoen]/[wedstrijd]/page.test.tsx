import {
  centenaryBookRecordSource,
  oldSiteRecordSource,
  statsApiRecordSource,
  wikipediaRecordSource,
} from '@fansite/db/schema'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as FjouwerCrowdCardModule from '#src/FjouwerCrowdCard'
import type * as MatchFiguresReadModule from '#src/match-figures-read'
import type * as MatchHeadToHeadModule from '#src/match-head-to-head'
import type * as MatchQuotesReadModule from '#src/match-quotes-read'
import type * as MatchRatingsCardModule from '#src/MatchRatingsCard'
import type * as PredictionCrowdCardModule from '#src/PredictionCrowdCard'
import type * as StoriesReadModule from '#src/stories-read'

import Shortcuts from '#src/app/@shortcuts/wedstrijden/[seizoen]/[wedstrijd]/page'
import { expectShortcuts } from '#src/expect-shortcuts'
import { readFjouwerCard } from '#src/FjouwerCrowdCard'
import { readMatchFigures } from '#src/match-figures-read'
import { readMatchHeadToHead } from '#src/match-head-to-head'
import { getMatchNeighbours } from '#src/match-neighbours'
import { readMatchQuotes } from '#src/match-quotes-read'
import { readMatchReport } from '#src/match-report-read'
import { getLeagueResults, getMatchData } from '#src/matches'
import { readNewMatchRatings } from '#src/MatchRatingsCard'
import { readPredictionCrowd } from '#src/PredictionCrowdCard'
import { getPublicRecord } from '#src/record-data'
import { readStories } from '#src/stories-read'
import { matchData } from '#src/test-matches'
import { recordedMatch } from '#src/test-records'
import { failedPartLine, oneRequest } from '#src/test-request'
import { withoutIcons } from '#src/without-icons'

import MatchRecordPage, { generateMetadata } from './page'

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  cache: (await import('#src/test-request')).requestCache,
}))
// The other readings of the page are the real ones, unless a test needs them to succeed.
vi.mock('#src/FjouwerCrowdCard', async (importOriginal) => {
  const original = await importOriginal<typeof FjouwerCrowdCardModule>()

  return { ...original, readFjouwerCard: vi.fn(original.readFjouwerCard) }
})
vi.mock('#src/MatchRatingsCard', async (importOriginal) => {
  const original = await importOriginal<typeof MatchRatingsCardModule>()

  return { ...original, readNewMatchRatings: vi.fn(original.readNewMatchRatings) }
})
vi.mock('#src/PredictionCrowdCard', async (importOriginal) => {
  const original = await importOriginal<typeof PredictionCrowdCardModule>()

  return { ...original, readPredictionCrowd: vi.fn(original.readPredictionCrowd) }
})
vi.mock('#src/match-figures-read', async (importOriginal) => {
  const original = await importOriginal<typeof MatchFiguresReadModule>()

  return { ...original, readMatchFigures: vi.fn(original.readMatchFigures) }
})
vi.mock('#src/match-head-to-head', async (importOriginal) => {
  const original = await importOriginal<typeof MatchHeadToHeadModule>()

  return { ...original, readMatchHeadToHead: vi.fn(original.readMatchHeadToHead) }
})
vi.mock('#src/match-quotes-read', async (importOriginal) => {
  const original = await importOriginal<typeof MatchQuotesReadModule>()

  return { ...original, readMatchQuotes: vi.fn(original.readMatchQuotes) }
})
vi.mock('#src/stories-read', async (importOriginal) => {
  const original = await importOriginal<typeof StoriesReadModule>()

  return { ...original, readStories: vi.fn(original.readStories) }
})
vi.mock('#src/match-report-read', () => ({ readMatchReport: vi.fn() }))
vi.mock('#src/match-neighbours', () => ({ getMatchNeighbours: vi.fn() }))
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLeagueResults: vi.fn(),
  getMatchData: vi.fn(),
}))
vi.mock('#src/record-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(() => Promise.resolve(undefined)),
  getPublicRecord: vi.fn(),
  getUnrecordedMatch: vi.fn(() => Promise.resolve(undefined)),
}))

// The afternoon of Friday 30 October 2026 in the Netherlands.
const now = new Date('2026-10-30T13:40:00Z')

const params = (seizoen = '2026-27', wedstrijd = '2026-10-24-testdorp-fc') => Promise.resolve({ seizoen, wedstrijd })

const render = async (seizoen?: string, wedstrijd?: string) =>
  withoutIcons(renderToStaticMarkup(await MatchRecordPage({ params: params(seizoen, wedstrijd) })))

/** The text of some HTML, as a screen reader and a copy have it. */
const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll('&#x27;', "'")
    .replaceAll(/\s+/g, ' ')
    .trim()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getMatchNeighbours).mockReset()
  vi.mocked(getMatchNeighbours).mockResolvedValue({ next: undefined, previous: undefined })
  vi.mocked(getMatchData).mockReset()
  vi.mocked(getMatchData).mockResolvedValue(matchData)
  vi.mocked(readMatchReport).mockReset()
  vi.mocked(getLeagueResults).mockReset()
  vi.mocked(getLeagueResults).mockResolvedValue([])
  vi.mocked(getPublicRecord).mockReset()
  vi.mocked(getPublicRecord).mockImplementation((season, slug) =>
    Promise.resolve(season === '2026/27' && slug === '2026-10-24-testdorp-fc' ? recordedMatch() : undefined),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page of a match', () => {
  it('has one h1 with the clubs, the h2 headings Wedstrijdverloop, Opstelling and Verloop, and h3 for the teams and the halves', async () => {
    const html = await render()

    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))).toEqual([
      'sc Heerenveen – Testdorp FC',
      'Wedstrijdverloop',
      'Opstelling',
      'Wissels sc Heerenveen',
      'Wissels Testdorp FC',
      'Verloop',
      'Eerste helft',
      'Tweede helft',
      'Details',
    ])
    expect(html.match(/<h1/g)).toHaveLength(1)
    // The h1 is for a screen reader: the clubs and the result are what the eye sees.
    expect(html).toMatch(/<h1[^>]*class="[^"]*hf-visually-hidden/u)
    // The header of a match is white, before, during and after it.
    expect(html).toContain('<section class="hf-card" aria-labelledby="titel">')
  })

  it('puts the header, the score bar, the line-up, the course of the match and the credit in this order', async () => {
    const text = plain(await render())
    const order = [
      'Eindstand',
      'Wedstrijdverloop',
      'Opstelling',
      'Wissels sc Heerenveen',
      'Verloop Eerste helft',
      'Bron: het wedstrijdformulier.',
    ].map((part) => text.indexOf(part))

    expect(order.every((place) => place >= 0)).toBe(true)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
  })

  it('names the goals under each club in the header, and writes the round with a small letter', async () => {
    const text = plain(await render())

    expect(text).toContain('Doelpunten sc Heerenveen: minuut 12, 12’ Rick Demo')
    expect(text).toContain('Doelpunten Testdorp FC: minuut 40, 40’ Frank Dummydijk')
    expect(text).toContain('za 24 okt 2026 · Eredivisie, speelronde 1 ')
    expect(text).not.toContain('Competitie')
  })

  it('shows the result, the competition, the day, the stadium, the attendance and the referee', async () => {
    const text = plain(await render())

    expect(text).toContain('Eindstand: 2 tegen 1 Gewonnen')
    expect(text).toContain('za 24 okt 2026 · Eredivisie, speelronde 1')
    expect(text).toContain('Stadion Stadion Proeflaan')
    expect(text).toContain('Toeschouwers 21.022')
    expect(text).toContain('Scheidsrechter Pieter Maquette')
  })

  it('has the links to the previous and the next match after the course of the match', async () => {
    vi.mocked(getMatchNeighbours).mockResolvedValue({
      next: { club: 'Voorbeeld United', home: false, state: 'zo 1 nov', stateDateTime: '2026-11-01' },
      previous: {
        club: 'Proefstad',
        goalsAgainst: 0,
        goalsFor: 2,
        home: true,
        href: '/wedstrijden/2026-27/2026-10-17-proefstad',
      },
    })

    const html = await render()
    const text = plain(html)

    expect(text).toContain('Vorige wedstrijd: Proefstad thuis 2–0 , 2 tegen 0, gewonnen')
    expect(text).toContain('Volgende wedstrijd: Voorbeeld United uit zo 1 nov')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-10-17-proefstad"')
    expect(html.indexOf('aria-label="Vorige en volgende wedstrijd"')).toBeGreaterThan(html.indexOf('id="verloop"'))
  })

  it('shows no score at half-time, also when we know it', async () => {
    const recorded = recordedMatch()

    Object.assign(recorded.match, { halfTimeAgainst: 1, halfTimeFor: 2, halfTimeSource: 'redactie' })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(plain(await render())).not.toContain('Ruststand')
  })

  it('has the card Details with the stadium, the crowd and the referee, and none without them', async () => {
    const html = await render()
    const card = html.slice(html.indexOf('aria-labelledby="details"'))

    expect(plain(card.slice(card.indexOf('<dl'), card.indexOf('</dl>')))).toMatch(
      /Stadion .+ Toeschouwers .+ Scheidsrechter /u,
    )
    // The pairs stand under each other, as parts with a line (#2925).
    expect(card.slice(card.indexOf('<dl'), card.indexOf('</dl>'))).toContain(
      'hf-description-list-stacked hf-description-list-sections',
    )

    const recorded = recordedMatch()

    Object.assign(recorded.match, { attendance: null, referee: null, stadium: null })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(await render()).not.toContain('id="details"')
  })

  it('leaves out the facts that are not known', async () => {
    const recorded = recordedMatch()

    recorded.match.attendance = null
    recorded.match.referee = null
    recorded.match.stadium = null
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).not.toContain('Toeschouwers')
    expect(text).not.toContain('Scheidsrechter')
    expect(text).not.toContain('Stadion Stadion')
  })

  it('says that there was no audience for a match without one', async () => {
    const recorded = recordedMatch()

    recorded.match.attendance = 0
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).toContain('Toeschouwers Zonder publiek')
  })

  it('shows the attendance of an away match too, without a sentence that calls it an estimate', async () => {
    const recorded = recordedMatch()

    recorded.match.home = false
    recorded.match.attendance = 18_500
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).toContain('Toeschouwers 18.500')
    expect(text).not.toContain('schatting')
  })

  it('shows the course of the match as an ordered list, with a word for every event', async () => {
    const html = await render()
    const course = html.slice(html.indexOf('id="verloop"'))

    expect(course).toContain('role="group"')
    expect(course.match(/<ol aria-label="(?:Eerste|Tweede) helft"/g)).toHaveLength(2)
    expect(plain(course)).toContain('Minuut 12, Doelpunt, stand sc Heerenveen 1, Testdorp FC 0: ')
    expect(plain(course)).toContain('Eigen doelpunt, stand sc Heerenveen 2, Testdorp FC 1: ')
    expect(plain(course)).toContain('Doelpunt (strafschop), stand sc Heerenveen 1, Testdorp FC 1: ')
    expect(plain(course)).toContain('Gemiste strafschop')
    expect(plain(course)).toContain('Wissel: ')
    expect(plain(course)).toContain('Gele kaart: ')
    expect(plain(course)).toContain('Rode kaart: ')
    expect(plain(course)).toContain('assist Thijs Idzenga')
  })

  it('shows the score after each goal in the course, bold and in the colour of the lead of sc Heerenveen', async () => {
    const html = await render()
    const course = html.slice(html.indexOf('id="verloop"'))
    const scores = [...course.matchAll(/hf-match-event-score hf-match-event-score-(\w+)"[^>]*>([^<]*)</gu)]

    expect(scores.map((score) => [score[2], score[1]])).toEqual([
      ['1–0', 'win'],
      ['1–1', 'draw'],
      ['2–1', 'win'],
    ])
  })

  it('shows both teams on the pitch, each with a sentence for every player in the order of the record', async () => {
    const html = await render()
    const lists = [...html.matchAll(/<ol aria-label="(Opstelling [^"]*)"/gu)].map((list) => list[1])

    expect(lists).toEqual(['Opstelling sc Heerenveen, 4-3-3', 'Opstelling Testdorp FC, 4-4-2'])
    expect(plain(html)).toContain('Tjerk Brandsma, rugnummer 1, 90 minuten')
    expect(plain(html)).toContain('Thijs Idzenga, rugnummer 10, aanvoerder, eruit 60’, 60 minuten')
    expect(plain(html)).toContain('Ruben ten Hove, rugnummer 4, gele kaart 30’, 90 minuten')
  })

  it('shows the substitutes of each team under the pitch, and no list of the line-ups', async () => {
    const html = await render()
    const text = plain(html)

    expect(text).toContain('Gerrit Nepper, rugnummer 12, erin in minuut 60 voor Thijs Idzenga')
    expect(text).toContain('Tegenstander 12, rugnummer 12, erin in minuut 45+2 voor Ronald Proefveld')
    expect(text).not.toContain('Opstelling als lijst')
    expect(html).not.toContain('hf-match-pitch-roster')
  })

  it('shows the substitutes of the opponent first in an away match', async () => {
    const recorded = recordedMatch()

    recorded.match.home = false
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text.indexOf('Wissels Testdorp FC')).toBeLessThan(text.indexOf('Wissels sc Heerenveen'))
  })

  it('shows the formation of each team above the pitch, and takes the pitch away for a team without one', async () => {
    const recorded = recordedMatch()

    expect(plain(await render())).toContain('sc Heerenveen 4-3-3 Testdorp FC 4-4-2')

    recorded.stored.record.formationOurs = null
    recorded.stored.record.formationOpponent = '4-4-2'
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(html).not.toContain('aria-label="Opstelling sc Heerenveen')
    expect(plain(html)).toContain('Van sc Heerenveen hebben we de formatie niet')
    expect(html).toContain('aria-label="Opstelling Testdorp FC, 4-4-2"')
  })

  it('draws no pitch for a record without formations, and shows a sentence and the list for each team', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.formationOurs = null
    recorded.stored.record.formationOpponent = null
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()
    const text = plain(html)

    expect(html).not.toContain('hf-match-pitch-field')
    expect(html).not.toContain('Uitleg van de merken')
    expect(text).not.toContain('Opstelling als lijst')
    expect(text).toContain(
      'Van sc Heerenveen hebben we de formatie niet; de spelers staan in de lijst hieronder. sc Heerenveen 1 Tjerk Brandsma',
    )
    expect(text).toContain(
      'Van Testdorp FC hebben we de formatie niet; de spelers staan in de lijst hieronder. Testdorp FC 1 Tegenstander 1',
    )
    expect(text.indexOf('Testdorp FC 1 Tegenstander 1')).toBeLessThan(text.indexOf('Wissels sc Heerenveen'))
  })

  it('shows one sentence instead of the line-up of an opponent that is not complete', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.opponentComplete = false
    recorded.stored.appearances = recorded.stored.appearances.filter((player) => player.ours)
    recorded.stored.substitutions = recorded.stored.substitutions.filter((substitution) => substitution.ours)
    recorded.stored.cards = recorded.stored.cards.filter((card) => card.ours)
    recorded.stored.goals = recorded.stored.goals.map((goal) => ({
      ...goal,
      appearanceId: goal.ours ? goal.appearanceId : null,
    }))
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(plain(html)).toContain('De opstelling van Testdorp FC hebben we niet.')
    expect(html).not.toContain('aria-label="Opstelling Testdorp FC')
    expect(html).not.toContain('Wissels Testdorp FC')
    expect(html).not.toContain('Voor Testdorp FC past de formatie niet')
    expect(html).toContain('aria-label="Opstelling sc Heerenveen, 4-3-3"')
  })

  it('says that there was extra time, the score after 90 minutes and the shoot-out in words', async () => {
    const recorded = recordedMatch()

    recorded.match.extraTime = true
    recorded.match.afterNinetyFor = 1
    recorded.match.afterNinetyAgainst = 1
    recorded.match.goalsFor = 2
    recorded.match.goalsAgainst = 2
    recorded.match.penaltiesFor = 4
    recorded.match.penaltiesAgainst = 3
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(plain(await render())).toContain('Na strafschoppen 4–3 (na verlenging 2–2)')
  })

  /** The made-up match with extra time: 2–1 after extra time, 1–1 after 90 minutes. */
  const withExtraTime = (recorded = recordedMatch()) => {
    Object.assign(recorded.match, {
      afterNinetyAgainst: 1,
      afterNinetyFor: 1,
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 2,
    })
    recorded.stored.cards.push({
      appearanceId: 2,
      id: 3,
      kind: 'geel',
      matchId: 7,
      minute: 105,
      ours: true,
      stoppageMinutes: null,
    })

    return recorded
  }

  it('has a third block Verlenging, a score bar and rings that run to 120 minutes, and the score after 90 minutes', async () => {
    vi.mocked(getPublicRecord).mockResolvedValue(withExtraTime())

    const html = await render()
    const text = plain(html)

    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))).toContain('Verlenging')
    expect(text).toContain('Na verlenging (na 90 minuten 1–1)')
    expect(text).toContain('0 15 30 45 60 75 90 105 120')
    expect(text).toContain('Ruben ten Hove, rugnummer 4, gele kaart 30’, 120 minuten')
    expect(html).toContain('hf-match-score-bar-extra-time')
  })

  it('has no block Verlenging, no marks after 90 and rings of 90 minutes without extra time', async () => {
    const html = await render()

    expect(plain(html)).not.toContain('Verlenging')
    expect(plain(html)).not.toContain('105')
    expect(html).not.toContain('hf-match-score-bar-extra-time')
  })

  it('shows the card Strafschoppenserie with a table of the rounds after a shoot-out', async () => {
    const recorded = withExtraTime()

    Object.assign(recorded.match, { penaltiesAgainst: 3, penaltiesFor: 4 })
    recorded.stored.shootout = [
      { appearanceId: 9, id: 1, matchId: 7, ours: true, outcome: 'raak', round: 1 },
      { appearanceId: 109, id: 2, matchId: 7, ours: false, outcome: 'gestopt', round: 1 },
      { appearanceId: 10, id: 3, matchId: 7, ours: true, outcome: 'naast', round: 2 },
    ]
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()
    const text = plain(html)

    expect(html.match(/<h[1-6][^>]*>.*?<\/h[1-6]>/g)?.map((heading) => plain(heading))).toContain('Strafschoppenserie')
    expect(text).toContain('Na strafschoppen 4–3 (na verlenging 2–1)')
    expect(text).toContain('Strafschoppenserie, stand 1–0')
    expect(text).toContain('Raak: Rick Demo')
    expect(text).toContain('Gestopt: Frank Dummydijk')
    expect(text).toContain('Naast: Thijs Idzenga')
    expect(text.indexOf('Strafschoppenserie')).toBeGreaterThan(text.indexOf('Verloop Eerste helft'))
    expect(text.indexOf('Strafschoppenserie')).toBeLessThan(text.indexOf('Bron: het wedstrijdformulier.'))
  })

  it('has the line in the header and no card for a shoot-out of which only the result is known', async () => {
    const recorded = withExtraTime()

    Object.assign(recorded.match, { penaltiesAgainst: 3, penaltiesFor: 4 })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(plain(html)).toContain('Na strafschoppen 4–3 (na verlenging 2–1)')
    expect(plain(html)).toContain('Gewonnen')
    expect(html).not.toContain('Strafschoppenserie')
  })

  it('has no card for a shoot-out in a match without one', async () => {
    expect(plain(await render())).not.toContain('Strafschoppenserie')
  })

  it('has no notice that the record is still being filled in for a record that is klaar', async () => {
    const html = await render()

    expect(plain(html)).not.toContain('We vullen de gegevens van deze wedstrijd nog aan')
  })

  it('has a notice in words at the top of the page for a record that is bezig, above the header and the cards', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).toContain(
      'We vullen de gegevens van deze wedstrijd nog aan. De opstelling, de wissels of de gebeurtenissen kunnen nog ontbreken of veranderen.',
    )
    expect(text.indexOf('We vullen de gegevens van deze wedstrijd nog aan')).toBeLessThan(text.indexOf('Eindstand'))
    expect(text.indexOf('We vullen de gegevens van deze wedstrijd nog aan')).toBeLessThan(text.indexOf('Opstelling'))
  })

  it('has the score bar for a record that is klaar, and leaves it out when the goals of the record do not add up to the result', async () => {
    expect(await render()).toContain('hf-match-score-bar')

    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'
    recorded.stored.goals = recorded.stored.goals.slice(0, 1)
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(html).not.toContain('hf-match-score-bar')
    expect(plain(html)).not.toContain('Wedstrijdverloop')
    // The result comes from the match, so it stands.
    expect(plain(html)).toContain('Eindstand: 2 tegen 1')
  })

  it('names the home club first in every score of the score bar of an away match', async () => {
    const recorded = recordedMatch()

    recorded.match.home = false
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect([...html.matchAll(/hf-match-score-bar-score-text">([^<]*)</g)].map(([, score]) => score)).toEqual([
      '0–0',
      '0–1',
      '1–1',
      '1–2',
    ])
    expect(plain(html)).toContain(
      'Stand per moment, Testdorp FC tegen sc Heerenveen: 0 tegen 0 van minuut 0 tot 12; 0 tegen 1 van minuut 12 tot 40;',
    )
  })

  it('has the notice for a record that was klaar and no longer follows the rules', async () => {
    const recorded = recordedMatch()

    recorded.match.goalsFor = 3
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(plain(await render())).toContain('We vullen de gegevens van deze wedstrijd nog aan')
  })

  it('shows what a record that is bezig has, and leaves out the rest without empty places', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'
    recorded.stored.record.opponentComplete = false
    recorded.stored.record.formationOurs = null
    recorded.stored.cards = []
    recorded.stored.goals = []
    recorded.stored.incidents = []
    recorded.stored.substitutions = []
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()
    const text = plain(html)

    expect(text).toContain('We vullen de gegevens van deze wedstrijd nog aan')
    expect(text).toContain('De opstelling van Testdorp FC hebben we niet.')
    expect(text).toContain('In deze wedstrijd is niets gebeurd wat we bijhouden.')
    expect(text).toContain('Van sc Heerenveen hebben we de formatie niet')
    expect(html).not.toContain('NaN')
    expect(html).not.toContain('undefined')
  })

  it('links back to the matches of the season, and credits Wikipedia and a source outside us', async () => {
    const html = await render()
    const text = plain(html)

    expect(html).toContain('href="/wedstrijden"')
    expect(text).toContain('Wedstrijden 2026/27')
    expect(text).toContain('Bron: het wedstrijdformulier.')
    expect(text).not.toContain('komen van de sc Heerenveen Fansite')
    expect(text).toContain('Wikipedia')
    expect(text).toContain('CC BY-SA 4.0')
  })

  it('names RSSSF under a record of a match of the list of results (#2725)', async () => {
    const recorded = recordedMatch()

    Object.assign(recorded.match, {
      competition: 'UEFA Cup',
      goalsAgainst: 0,
      goalsFor: 0,
      home: false,
      matchDate: '2006-10-19',
      season: '2006/07',
    })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(html).toContain('href="https://www.rsssf.org/ec/ec200607.html"')
    expect(plain(html).match(/Bronnen/gu)?.length).toBe(1)
  })

  it('names TheStatsAPI under a record that comes from its files (#2174)', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.source = statsApiRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    // One credit: no separate line, and the fold names the second source.
    expect(text).not.toContain('Bron: TheStatsAPI.')
    expect(text).toContain('Bronnen')
    expect(text).toContain('Opstellingen, wissels en kaarten komen van TheStatsAPI.')
    expect(text).not.toContain('komen deels van')
    expect(text.match(/Bronnen/gu)?.length).toBe(1)
    expect(text).toContain('Onze uitslagen en doelpunten zijn ook CC BY-SA 4.0.')
    expect(text).not.toContain('Onze wedstrijdgegevens')
  })

  it('names the page of the season, and no separate source line, under a record of Wikipedia (#2203)', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.source = wikipediaRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(plain(html)).not.toContain('Bron: Wikipedia.')
    expect(plain(html)).toContain(`Sc Heerenveen in het seizoen ${matchData.season} (mannen)`)
    expect(plain(html)).toContain('CC BY-SA 4.0')
  })

  it('does not take the save of an editor for the time Wikipedia was read (#2203)', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.source = wikipediaRecordSource
    recorded.stored.record.savedAt = new Date('2031-01-01T12:00:00Z')
    recorded.stored.record.savedBy = 1
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const html = await render()

    expect(plain(html)).toContain(`Sc Heerenveen in het seizoen ${matchData.season} (mannen)`)
    expect(html).not.toContain('2031-01-01')
  })

  it.each([
    ['names', 'wikipedia' as const, true],
    ['does not name', 'oude-fansite' as const, false],
  ])('%s the page of the season for a match of the centenary book that came from %s', async (_, previous, named) => {
    const recorded = recordedMatch()

    recorded.match.dataSource = 'jubileumboek'
    recorded.match.previousSources = [previous]
    recorded.stored.record.source = centenaryBookRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const title = `Sc Heerenveen in het seizoen ${matchData.season} (mannen)`

    expect(plain(await render()).includes(title)).toBe(named)
  })

  it('names every source a match of the centenary book kept something of', async () => {
    const recorded = recordedMatch()

    // Such as a line-up of the opponent from Wikipedia and an assist of the editors.
    recorded.match.dataSource = 'jubileumboek'
    recorded.match.previousSources = ['wikipedia', 'oude-fansite', 'redactie']
    recorded.match.editorEntered = true
    recorded.stored.record.source = centenaryBookRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).toContain(`Sc Heerenveen in het seizoen ${matchData.season} (mannen)`)
    expect(text).toContain('komen van de sc Heerenveen Fansite')
    expect(text).toContain('vanuit het jubileumboek')
    expect(text).toContain('Enkele gegevens heeft onze redactie zelf ingevuld of aangepast.')
  })

  it('names no source for the records when the record has none: they are ours', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.source = null
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(plain(await render())).not.toContain('sc Heerenveen Fansite')
  })

  it('names no source when the record comes from the old fansite: that is ours too', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.source = oldSiteRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const text = plain(await render())

    expect(text).not.toContain('Bron: sc Heerenveen Fansite')
    expect(text).not.toContain('komen van de sc Heerenveen Fansite')
  })

  it.each([
    ['in the fold, with a page of Wikipedia', matchData.pages],
    ['as a line, without any page', []],
  ])('names the centenary book once, %s', async (_, pages) => {
    const recorded = recordedMatch()

    recorded.match.dataSource = 'jubileumboek'
    recorded.stored.record.source = centenaryBookRecordSource
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, pages })

    const text = plain(await render())

    expect(text).not.toContain('Bron: 100 jaar')
    expect(text.match(/vanuit het jubileumboek/gu)?.length).toBe(1)
  })

  it('loads nothing from another domain', async () => {
    const html = await render()

    expect(html).not.toMatch(/<(img|script|iframe|link)[^>]*(src|href)="https?:\/\/(?!nl\.wikipedia\.org)/u)
    expect(html).not.toContain('<img')
  })

  it('is "niet gevonden" for a match without a page, an address that is not one and a season that does not exist', async () => {
    await expect(render('2026-27', '2026-10-25-testdorp-fc')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    await expect(render('2026-27', 'onzin')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    await expect(render('onzin', '2026-10-24-testdorp-fc')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    await expect(render('2025-26', '2026-10-24-testdorp-fc')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
  })

  it('shows the page for a server error, and says so in the log, when the database fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getPublicRecord).mockRejectedValue(new Error('boem'))

    expect(plain(await render())).toContain('Er ging iets mis')
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Could not read the match record'))
  })
})

describe('the metadata of the page of a match', () => {
  it('names the clubs, the result and the day in the title and the description', async () => {
    const metadata = await generateMetadata({ params: params() })

    expect(metadata.title).toBe('sc Heerenveen 2–1 Testdorp FC, 24 oktober 2026')
    expect(metadata.description).toContain('sc Heerenveen – Testdorp FC')
    expect(metadata.description).toContain('24 oktober 2026')
    expect(metadata.description).toContain('2–1')
  })

  const contents = async (change: (recorded: ReturnType<typeof recordedMatch>) => void) => {
    const recorded = recordedMatch()

    change(recorded)
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    return (await generateMetadata({ params: params() })).description?.split(/de uitslag was \d+–\d+/u)[1]
  }

  it('names the course, the substitutions, the cards and both line-ups of a record that has them', async () => {
    expect(await contents(() => undefined)).toBe(', met het verloop, de wissels, de kaarten en de opstellingen.')
  })

  it('promises only our line-up when we do not have that of the opponent', async () => {
    expect(
      await contents((recorded) => {
        recorded.stored.record.opponentComplete = false
      }),
    ).toBe(', met het verloop, de wissels, de kaarten en de opstelling van sc Heerenveen.')
  })

  it('promises no cards or substitutions when there are none', async () => {
    expect(
      await contents((recorded) => {
        recorded.stored.cards = []
        recorded.stored.substitutions = []
      }),
    ).toBe(', met het verloop en de opstellingen.')
  })

  it('promises no course for a match in which nothing happened', async () => {
    expect(
      await contents((recorded) => {
        recorded.match.goalsFor = 0
        recorded.match.goalsAgainst = 0
        recorded.stored.goals = []
        recorded.stored.incidents = []
        recorded.stored.cards = []
        recorded.stored.substitutions = []
      }),
    ).toBe(', met de opstellingen.')
  })

  it('names the extra time and the shoot-out, the home club first (issue 2926)', async () => {
    const recorded = recordedMatch()

    Object.assign(recorded.match, { extraTime: true, penaltiesAgainst: 3, penaltiesFor: 4 })
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const { description } = await generateMetadata({ params: params() })

    expect(description).toContain('de uitslag was 2–1, na verlenging, met het verloop')
    expect(description).toMatch(/\. sc Heerenveen won de strafschoppen met 4–3\.$/u)
  })

  it('has no noindex for a record that is klaar', async () => {
    expect((await generateMetadata({ params: params() })).robots).toBeUndefined()
  })

  it('keeps a page whose record is not complete out of the index, and claims nothing about what is missing', async () => {
    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    const metadata = await generateMetadata({ params: params() })

    expect(metadata.robots).toEqual({ index: false })
    expect(metadata.title).toBe('sc Heerenveen 2–1 Testdorp FC, 24 oktober 2026')
    expect(metadata.description).toBe(
      'Wat we tot nu toe weten van sc Heerenveen – Testdorp FC op 24 oktober 2026, Eredivisie: de uitslag was 2–1. We vullen de gegevens nog in.',
    )
    expect(metadata.description).not.toContain('de wissels')
  })

  it('has the address of the page as the canonical address', async () => {
    const metadata = await generateMetadata({ params: params() })

    expect(metadata.alternates?.canonical).toMatch(/\/wedstrijden\/2026-27\/2026-10-24-testdorp-fc$/u)
  })

  it('names the clubs in the order of the match when we play away', async () => {
    const recorded = recordedMatch()

    recorded.match.home = false
    recorded.match.goalsFor = 2
    recorded.match.goalsAgainst = 1
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect((await generateMetadata({ params: params() })).title).toBe('Testdorp FC 1–2 sc Heerenveen, 24 oktober 2026')
  })

  it('has no metadata for an address that is not a page, and keeps a page that failed out of the index', async () => {
    expect(await generateMetadata({ params: params('2026-27', '2026-10-25-testdorp-fc') })).toEqual({})

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getPublicRecord).mockRejectedValue(new Error('boem'))

    expect((await generateMetadata({ params: params() })).robots).toEqual({ index: false })
  })
})

describe('the page of a match that is still being played', () => {
  /** The match of the record, still `scheduled` with no result, and a record that is bezig. */
  function liveMatch(kickoffAt: Date | null = new Date('2026-10-30T12:30:00Z')) {
    const recorded = recordedMatch()

    recorded.match.goalsAgainst = null
    recorded.match.goalsFor = null
    recorded.match.kickoffAt = kickoffAt
    recorded.match.matchDate = '2026-10-30'
    recorded.match.status = 'scheduled'
    recorded.stored.record.status = 'bezig'
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    return recorded
  }

  it('says Live in words, with the stand counted from the goals of the record, and keeps the notice', async () => {
    liveMatch()

    const text = plain(await render())

    expect(text).toContain('Live')
    expect(text).toContain('Tussenstand: 2 tegen 1')
    expect(text).not.toContain('Eindstand')
    expect(text).not.toContain('Gewonnen')
    expect(text).toContain('We vullen de gegevens van deze wedstrijd nog aan')
    // The kick-off stands at the end of the line above the result.
    expect(text).toMatch(/vr 30 okt · [^·]+ · 13:30/u)
  })

  it('counts the stand of each side from the goals, an own goal for the side that gets it', async () => {
    const recorded = liveMatch()

    recorded.stored.goals = recorded.stored.goals.slice(0, 1)

    const text = plain(await render())

    expect(text).toContain('Tussenstand: 1 tegen 0')
  })

  it('shows the kick-off and the line-up, and no Live, before the kick-off', async () => {
    liveMatch(new Date('2026-10-30T18:30:00Z'))

    const text = plain(await render())

    expect(text).not.toContain('Live')
    expect(text).toContain('Nog niet begonnen')
    expect(text).not.toContain('Tussenstand')
    expect(text).not.toContain('Eindstand')
    expect(text).toMatch(/vr 30 okt · [^·]+ · 19:30/u)
    expect(text).toContain('Opstelling')
  })

  it('says in the description of a match before its kick-off that the match has not begun', async () => {
    liveMatch(new Date('2026-10-30T18:30:00Z'))

    const metadata = await generateMetadata({ params: params() })

    expect(metadata.description).toContain('voor de wedstrijd begint')
    expect(metadata.description).not.toContain('terwijl er wordt gespeeld')
    expect(metadata.robots).toEqual({ index: false })
  })

  it('is live on the day of a match without a known kick-off', async () => {
    liveMatch(null)

    expect(plain(await render())).toContain('Live')
  })

  it('is not live any more when the match has its result, also with a record that is bezig', async () => {
    const recorded = liveMatch()

    recorded.match.goalsAgainst = 1
    recorded.match.goalsFor = 2
    recorded.match.status = 'played'

    const text = plain(await render())

    expect(text).not.toContain('Live')
    expect(text).toContain('Eindstand: 2 tegen 1')
    expect(text).toContain('We vullen de gegevens van deze wedstrijd nog aan')
  })

  it('has the refresh control only while the match is live, and the parts it replaces after the end too', async () => {
    const recorded = liveMatch()
    const html = await render()

    expect(html).toContain('data-live-region="header"')
    expect(html).toContain('data-live-region="lineup"')
    expect(html).toContain('data-live-region="course"')
    expect(html).toContain('data-live="true"')
    expect(plain(html)).toContain('Bijgewerkt om 14:40')
    expect(html).toContain('Ververs nu')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-10-24-testdorp-fc"')
    // The last goal and the stand for a screen reader, and the end of the match.
    expect(html).toContain('data-last="Doelpunt sc Heerenveen. Stand 2–1, 78e minuut."')
    expect(html).toContain('data-final="Einde van de wedstrijd. Eindstand 2–1."')

    recorded.match.goalsAgainst = 1
    recorded.match.goalsFor = 2
    recorded.match.status = 'played'

    const played = await render()

    expect(played).not.toContain('Ververs nu')
    expect(plain(played)).not.toContain('bijgewerkt om')
    expect(played).not.toContain('role="status"')
    // A page that was open during the match takes these parts from this answer.
    expect(played).toContain('data-live-region="header"')
    expect(played).toContain('data-live-region="lineup"')
    expect(played).toContain('data-live-region="course"')
    expect(played).toContain('data-live="false"')
    expect(played).toContain('Eindstand 2–1.')
  })

  it('names no stand in the title or the description, and keeps the page out of the index', async () => {
    liveMatch()

    const metadata = await generateMetadata({ params: params() })

    expect(metadata.title).toBe('sc Heerenveen – Testdorp FC, 30 oktober 2026')
    expect(metadata.description).toContain('terwijl er wordt gespeeld')
    expect(metadata.description).not.toMatch(/\d–\d/u)
    expect(`${metadata.title}`).not.toMatch(/\d–\d/u)
    expect(metadata.robots).toEqual({ index: false })
  })
})

describe('the card Speelronde on the page of a match', () => {
  const result = (
    round: number,
    playedOn: string,
    homeClub: string,
    awayClub: string,
    homeGoals = 1,
    awayGoals = 0,
  ) => ({
    awayClub,
    awayGoals,
    homeClub,
    homeGoals,
    playedOn,
    round,
  })

  /** The other results of round 1, ours among them, and one of round 2. */
  const results = [
    result(1, '2026-10-25', 'Voorbeeld United', 'Proef Boys', 3, 2),
    result(1, '2026-10-24', 'sc Heerenveen', 'Testdorp FC', 2, 1),
    result(1, '2026-10-24', 'Oefenstad', 'Demo Boys', 0, 0),
    result(2, '2026-10-31', 'Testwijk', 'Proefkamp'),
  ]

  /** A table of 18 clubs, so a round has nine matches. */
  const standings = Array.from({ length: 18 }, (_, index) => ({
    ...matchData.standings[0]!,
    club: `Club ${index + 1}`,
  }))

  beforeEach(() => {
    vi.mocked(getLeagueResults).mockResolvedValue(results)
    vi.mocked(getMatchData).mockResolvedValue({ ...matchData, standings })
  })

  it('shows the other played matches of the round of a league match, by day, without ours', async () => {
    const html = await render()
    const card = /<section[^>]*hf-round-results.*?<\/section>/su.exec(html)?.[0] ?? ''

    expect(plain(card)).toBe(
      'Speelronde 1 Oefenstad 0–0 Demo Boys Oefenstad tegen Demo Boys, uitslag 0 tegen 0 Voorbeeld United 3–2 Proef Boys Voorbeeld United tegen Proef Boys, uitslag 3 tegen 2 Nog 6 wedstrijden te spelen.',
    )
    expect(card).not.toContain('Testwijk')
    expect(vi.mocked(getLeagueResults)).toHaveBeenCalledWith('2026/27')
  })

  it('counts for the bar, which links to each card from five cards on, in the order of a phone', async () => {
    const recorded = recordedMatch()
    recorded.stored.shootout = [{ appearanceId: 9, id: 1, matchId: 7, ours: true, outcome: 'raak', round: 1 }]
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(expectShortcuts(await Shortcuts({ params: params() }), await render())).toBe(5)
  })

  it('stands under Verloop, before the credit, and outside the part a refresh replaces', async () => {
    const html = await render()
    const course = /<div class="hf-page-cell" data-live-region="course">.*?(?=<section[^>]*hf-round-results)/su.exec(
      html,
    )?.[0]

    expect(html.indexOf('Eerste helft')).toBeLessThan(html.indexOf('hf-round-results'))
    expect(html.indexOf('hf-round-results')).toBeLessThan(html.indexOf('Bron: het wedstrijdformulier.'))
    expect(course).toContain('Verloop')
    expect(course).not.toContain('Speelronde')
  })

  it('is there while the match is being played, and not before the kick-off', async () => {
    const recorded = recordedMatch()

    recorded.match.goalsAgainst = null
    recorded.match.goalsFor = null
    recorded.match.matchDate = '2026-10-30'
    recorded.match.status = 'scheduled'
    recorded.stored.record.status = 'bezig'
    recorded.match.kickoffAt = new Date('2026-10-30T12:30:00Z')
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(await render()).toContain('hf-round-results')

    recorded.match.kickoffAt = new Date('2026-10-30T18:30:00Z')

    expect(await render()).not.toContain('hf-round-results')
  })

  it('is not there for a match of the cup, or when no other match of the round was played', async () => {
    const recorded = recordedMatch()

    recorded.match.competition = 'KNVB Beker'
    recorded.match.round = 'Eerste ronde'
    vi.mocked(getPublicRecord).mockResolvedValue(recorded)

    expect(await render()).not.toContain('hf-round-results')
    expect(vi.mocked(getLeagueResults)).not.toHaveBeenCalled()

    vi.mocked(getPublicRecord).mockResolvedValue(recordedMatch())
    vi.mocked(getLeagueResults).mockResolvedValue(results.filter(({ round }) => round !== 1).concat(results[1]!))

    expect(await render()).not.toContain('hf-round-results')
  })

  it('leaves the card out and says so in the log when the results cannot be read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getLeagueResults).mockRejectedValue(new Error('boem'))

    const html = await render()

    expect(html).not.toContain('hf-round-results')
    expect(plain(html)).toContain('Verloop')
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Could not read the league results'))
  })
})

describe('the bar "Op deze pagina:"', () => {
  it('is not there with three cards', async () => {
    expect(expectShortcuts(await Shortcuts({ params: params() }), await render())).toBe(3)
  })

  it('is not there for an address that is not a match', async () => {
    expect(await Shortcuts({ params: params('1234') })).toBeNull()
  })
})

describe('the written report of the archive on the page of a match (#2872)', () => {
  const report = {
    conclusion: null,
    firstHalf: 'Een verzonnen eerste helft.',
    reactions: null,
    secondHalf: null,
    summary: 'Een verzonnen samenvatting.',
  }

  it('stands under the course and before the facts', async () => {
    vi.mocked(readMatchReport).mockResolvedValue(report)

    const html = await render()

    expect(html.indexOf('id="verslag"')).toBeGreaterThan(html.indexOf('id="verloop"'))
    expect(html.indexOf('id="verslag"')).toBeLessThan(html.indexOf('id="details"'))
    expect(plain(html)).toContain('Uit het archief van de Fansite, seizoen 2026/27.')
  })

  it('is not there without a text', async () => {
    const html = await render()

    expect(html).not.toContain('id="verslag"')
  })

  it('makes the page the error page when the text cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(readMatchReport).mockRejectedValue(new Error('verzonnen storing'))

    expect(await render()).not.toContain('id="opstelling"')
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('verzonnen storing'))
  })
})

describe('the line about a part of the page of a match that can not be read (#2449)', () => {
  it('is not there when everything is read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(readFjouwerCard).mockResolvedValueOnce(undefined)
    vi.mocked(readNewMatchRatings).mockResolvedValueOnce(undefined)
    vi.mocked(readPredictionCrowd).mockResolvedValueOnce(undefined)
    vi.mocked(readMatchFigures).mockResolvedValueOnce(undefined)
    vi.mocked(readMatchHeadToHead).mockResolvedValueOnce(undefined)
    vi.mocked(readMatchQuotes).mockResolvedValueOnce(undefined)
    vi.mocked(readStories).mockResolvedValueOnce(undefined)

    const html = await oneRequest(() => render())

    expect(error).not.toHaveBeenCalled()
    expect(html).not.toContain('Een deel van deze pagina')
  })

  it('stands once after the header of the match, before the next card', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getLeagueResults).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const html = await oneRequest(() => render())

    expect(html.split(failedPartLine)).toHaveLength(2)
    expect(html.indexOf('</h1>')).toBeLessThan(html.indexOf(failedPartLine))
    expect(html.indexOf(failedPartLine)).toBeLessThan(html.indexOf('<h2', html.indexOf(failedPartLine)))
    expect(html).toContain(`</section>${failedPartLine}`)
  })
})
