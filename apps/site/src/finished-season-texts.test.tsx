import type { PublicMatch } from '@fansite/db/queries'
import type { ReactElement } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { RecordFigures } from './record-figures'

import { GoalsPerLineCard } from './GoalGroupsCards'
import {
  AttendanceCard,
  CleanSheetsCard,
  ExtremesCard,
  HomeAwayCard,
  MatchFlowCard,
  ScoreCountsCard,
  SeasonCard,
  TopScorersCard,
} from './MatchViews'
import { AllPlayersCard, GoalkeepersCard, RankingCard } from './RecordFiguresCards'
import { SeasonSquadCard } from './SeasonSquadCard'
import { matchData } from './test-matches'
import { withoutIcons } from './without-icons'

/**
 * The texts of a page of a season that is over (#1835). A season that is over gets nothing
 * more, so a text never says "nog" or "dit seizoen" about it: it names the season. The current
 * season and the pages of all seasons keep their sentences, which are the other half of each
 * test. The cards are rendered on their own, because a page has a sentence in place of its
 * cards for a season without a played match, and shows neither the cards without data nor the
 * cards that the match data of a test can't reach.
 */

const over = '2007/08'
const html = (element: ReactElement) => withoutIcons(renderToStaticMarkup(element))
const plain = (markup: string) => markup.replaceAll(/<[^>]*>/g, '')
/** What would tell a visitor that more can come, which is not true of a season that is over. */
const tellsOfMore = /dit seizoen|\bnog\b|straks/i

const [first] = matchData.matches
const goal = (options: Partial<PublicMatch['goals'][number]> = {}) => ({
  ...matchData.matches.flatMap((match) => match.goals)[0]!,
  minute: 20,
  ours: true,
  ownGoal: false,
  penalty: false,
  stoppageMinutes: null,
  ...options,
})
const match = (round: number, values: Partial<PublicMatch> = {}): PublicMatch => ({
  ...first!,
  competition: 'Eredivisie',
  goals: [goal()],
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  matchDate: `2007-09-${String(round).padStart(2, '0')}`,
  round: `Speelronde ${round}`,
  status: 'played',
  ...values,
})

describe('a card without a result in a season that is over', () => {
  const none: PublicMatch[] = []

  it.each([
    [
      'De nul gehouden',
      (season?: string) => <CleanSheetsCard competition="all" matches={none} season={season} />,
      'We hebben nog geen gespeelde wedstrijden van dit seizoen.',
      'Van 2007/08 hebben we geen gespeelde wedstrijden.',
    ],
    [
      'Records',
      (season?: string) => <ExtremesCard competition="all" matches={none} season={season} />,
      'We hebben nog geen uitslagen van dit seizoen in alle competities.',
      'We hebben geen uitslagen van 2007/08 in alle competities.',
    ],
    [
      'Thuis en uit',
      (season?: string) => <HomeAwayCard competition="all" matches={none} season={season} surface="default" />,
      'We hebben nog geen uitslagen van dit seizoen.',
      'Van 2007/08 hebben we geen uitslagen.',
    ],
    [
      'Vorm',
      (season?: string) => <SeasonCard matches={none} season={season} surface="warm" />,
      'We hebben nog geen uitslagen van dit seizoen.',
      'Van 2007/08 hebben we geen uitslagen van de competitie.',
    ],
    [
      'Uitslagen geteld',
      (season?: string) => <ScoreCountsCard matches={none} season={season} surface="default" />,
      'We hebben nog geen uitslagen van dit seizoen.',
      'Van 2007/08 hebben we geen uitslagen.',
    ],
    [
      'Doelpuntenmakers',
      (season?: string) => (
        <TopScorersCard competition="all" matches={none} season="2007/08" seasonOnImage={season} surface="soft" />
      ),
      'We hebben nog geen doelpuntenmakers van dit seizoen. Kijk straks nog eens.',
      'Van 2007/08 kennen we geen doelpuntenmakers.',
    ],
  ])('names the season on the card %s, and keeps "nog" for the current one', (_name, card, current, finished) => {
    expect(plain(html(card(over)))).toContain(finished)
    expect(plain(html(card(over))).replace(finished, '')).not.toMatch(tellsOfMore)
    expect(plain(html(card()))).toContain(current)
  })
})

describe('the captions of tables for a screen reader in a season that is over', () => {
  const matches = [match(1), match(2, { home: false })]

  it('names the season on Thuis en uit, and the current season says "dit seizoen"', () => {
    expect(html(<HomeAwayCard competition="all" matches={matches} season={over} surface="default" />)).toContain(
      'De uitslagen van sc Heerenveen thuis en uit in 2007/08',
    )
    expect(html(<HomeAwayCard competition="all" matches={matches} surface="default" />)).toContain(
      'De uitslagen van sc Heerenveen thuis en uit dit seizoen',
    )
  })

  it('says why Thuis en uit has a dash, with "nog" only in the current season', () => {
    const home = [match(1)]

    expect(plain(html(<HomeAwayCard competition="all" matches={home} surface="default" />))).toContain(
      'Een streepje: daar hebben we nog geen wedstrijd gespeeld.',
    )
    expect(plain(html(<HomeAwayCard competition="all" matches={home} season={over} surface="default" />))).toContain(
      'Een streepje: daar hebben we geen wedstrijd gespeeld.',
    )
    expect(plain(html(<HomeAwayCard competition="all" matches={matches} surface="default" />))).not.toContain(
      'Een streepje',
    )
  })

  it('says we know no result where Thuis en uit lacks only the result', () => {
    const unknown = [match(1), match(2, { goalsAgainst: null, goalsFor: null, home: false, status: 'result_unknown' })]

    expect(plain(html(<HomeAwayCard competition="all" matches={unknown} season={over} surface="default" />))).toContain(
      'Een streepje: daar kennen we van geen wedstrijd de uitslag.',
    )
  })

  it('says under Toeschouwers what a dash means', () => {
    const crowd = [match(1, { attendance: 5000 }), match(2, { attendance: null })]

    expect(plain(html(<AttendanceCard competition="all" matches={crowd} />))).toContain(
      'Een streepje: van die wedstrijd kennen we het aantal niet.',
    )
    expect(plain(html(<AttendanceCard competition="all" matches={crowd.slice(0, 1)} />))).not.toContain('Een streepje')
  })

  it('names the season on Vorm', () => {
    expect(html(<SeasonCard matches={matches} season={over} surface="warm" />)).toContain(
      'Uitslagen van sc Heerenveen in 2007/08 per speelronde, met de punten',
    )
    expect(html(<SeasonCard matches={matches} surface="warm" />)).toContain(
      'Uitslagen van sc Heerenveen dit seizoen per speelronde, met de punten',
    )
  })

  it('names the season on Toeschouwers', () => {
    const crowd = [match(1, { attendance: 5000 })]

    expect(html(<AttendanceCard competition="all" matches={crowd} season={over} />)).toContain(
      'Het aantal toeschouwers bij elke thuiswedstrijd van sc Heerenveen in 2007/08',
    )
    expect(html(<AttendanceCard competition="all" matches={crowd} />)).toContain(
      'Het aantal toeschouwers bij elke thuiswedstrijd van sc Heerenveen dit seizoen',
    )
  })

  it('has no "dit seizoen" or "nog" in these cards for a season that is over', () => {
    for (const card of [
      <HomeAwayCard competition="all" key="1" matches={matches} season={over} surface="default" />,
      <SeasonCard key="2" matches={matches} season={over} surface="warm" />,
      <AttendanceCard competition="all" key="3" matches={[match(1, { attendance: 5000 })]} season={over} />,
    ]) {
      expect(html(card)).not.toMatch(tellsOfMore)
    }
  })
})

describe('the table of Toeschouwers for a match that was never played', () => {
  const scheduled = match(2, { goalsAgainst: null, goalsFor: null, status: 'scheduled' })
  const matches = [match(1, { attendance: 5000 }), scheduled]

  it('lets the words among the numbers break between the words on a narrow card (#2981)', () => {
    const markup = html(<AttendanceCard competition="all" matches={matches} />)

    expect(markup).toContain('<td class="hf-numeric hf-cell-wraps">Nog niet gespeeld</td>')
  })

  it('says "Niet gespeeld" in a season that is over and "Nog niet gespeeld" in the current one', () => {
    expect(plain(html(<AttendanceCard competition="all" matches={matches} season={over} />))).toContain('Niet gespeeld')
    expect(plain(html(<AttendanceCard competition="all" matches={matches} season={over} />))).not.toContain(
      'Nog niet gespeeld',
    )
    expect(plain(html(<AttendanceCard competition="all" matches={matches} />))).toContain('Nog niet gespeeld')
  })
})

describe('the sentences of Hoe de wedstrijden verlopen in a season that is over', () => {
  const sentences = (matches: PublicMatch[], season?: string) =>
    html(<MatchFlowCard matches={matches} season={season} surface="soft" />).match(
      /<p>(Na een|In \d{4}\/\d\d)[^<]*<\/p>/,
    )?.[0]
  // 1–0 after a goal of ours: a lead that was kept, and no deficit.
  const kept = match(1)
  // 0–1 after a goal of theirs and 2–1 after two of ours: a deficit that was turned.
  const turned = match(2, {
    goals: [goal({ minute: 10, ours: false }), goal({ minute: 30 }), goal({ minute: 60 })],
    goalsAgainst: 1,
    goalsFor: 2,
  })
  // 1–0 after a goal of ours, and then 1–1: a lead that was lost.
  const lost = match(3, { goals: [goal({ minute: 10 }), goal({ minute: 50, ours: false })], goalsAgainst: 1 })

  it('names the season in the first sentence when nothing was won after trailing and no lead was lost', () => {
    expect(sentences([kept], over)).toBe(
      '<p>In 2007/08 wonnen we na een achterstand geen wedstrijd. Na een voorsprong lieten we geen winst liggen.</p>',
    )
  })

  it('names the season in the second sentence when only that one says nothing', () => {
    expect(sentences([turned], over)).toBe(
      '<p>Na een achterstand wonnen we 1 wedstrijd. Na een voorsprong lieten we in 2007/08 geen winst liggen.</p>',
    )
  })

  it('names the season in the first sentence when only that one says nothing', () => {
    expect(sentences([lost], over)).toBe(
      '<p>In 2007/08 wonnen we na een achterstand geen wedstrijd. Na een voorsprong haalden we in 1 wedstrijd geen winst.</p>',
    )
  })

  it('keeps "nog" for the current season', () => {
    expect(sentences([kept])).toBe(
      '<p>Na een achterstand wonnen we nog geen wedstrijd. Na een voorsprong lieten we nog geen winst liggen.</p>',
    )
  })
})

describe('the card Per linie', () => {
  const groups = { counted: 0, groups: [], total: 0 }

  it('names the season that is over, and keeps "nog" for the current one', () => {
    expect(
      html(<GoalsPerLineCard competition="league" competitions={['Eredivisie']} groups={groups} over={over} />),
    ).toContain('Van 2007/08 kennen we geen doelpunten per linie van de Eredivisie.')
    expect(html(<GoalsPerLineCard competition="league" competitions={['Eredivisie']} groups={groups} />)).toContain(
      'We kennen nog geen doelpunten per linie van de Eredivisie.',
    )
  })
})

describe('the cards with the figures of the records in a season that is over', () => {
  const empty: RecordFigures = { goalsFor: 0, known: 0, maxMinutes: 0, played: 12, players: [], seasonHasRecords: true }
  const props = { competition: 'league', competitions: ['Eredivisie'], figures: empty, season: over } as const

  it.each([
    // Assists has no card without a list (#2707): see `noAssistListSentence`.
    [
      'minutes',
      'Er zijn nog geen minuten in de wedstrijdgegevens.',
      'In de wedstrijdgegevens van 2007/08 staan geen minuten.',
    ],
    ['substituteGoals', 'Nog geen invaller scoorde.', 'In 2007/08 scoorde geen invaller.'],
    ['wholeMatches', 'Nog niemand speelde een volle wedstrijd.', 'In 2007/08 speelde niemand een volle wedstrijd.'],
    ['substitutedOff', 'Nog niemand werd gewisseld.', 'In 2007/08 werd niemand gewisseld.'],
    ['substituted', 'Nog niemand viel in.', 'In 2007/08 viel niemand in.'],
    ['cards', 'Nog geen kaarten.', 'In 2007/08 kreeg niemand een kaart.'],
    [
      'goalInvolvement',
      'Er is nog geen doelpunt of assist in de wedstrijdgegevens.',
      'In de wedstrijdgegevens van 2007/08 staat geen doelpunt of assist.',
    ],
  ] as const)('names the season on the ranking of %s', (figure, current, finished) => {
    expect(plain(html(<RankingCard {...props} figure={figure} seasonOnImage={over} />))).toContain(finished)
    expect(plain(html(<RankingCard {...props} figure={figure} seasonOnImage={over} />))).not.toMatch(
      /dit seizoen|\bnog\b/i,
    )
    expect(plain(html(<RankingCard {...props} figure={figure} />))).toContain(current)
  })

  it('names the season on the table Alle spelers', () => {
    expect(plain(html(<AllPlayersCard {...props} seasonOnImage={over} />))).toContain(
      'In de wedstrijdgegevens van 2007/08 staan geen spelers.',
    )
    expect(plain(html(<AllPlayersCard {...props} />))).toContain('Er staan nog geen spelers in de wedstrijdgegevens.')
  })

  it('names the season on the card Doelmannen', () => {
    expect(plain(html(<GoalkeepersCard {...props} seasonOnImage={over} />))).toContain(
      'In 2007/08 stond geen doelman in de wedstrijdgegevens.',
    )
    expect(plain(html(<GoalkeepersCard {...props} />))).toContain('Nog geen doelman in de wedstrijdgegevens.')
  })
})

describe('the card Selectie of a season that is over', () => {
  const squad = { completeness: undefined, pages: [], players: [], seasonNumbers: new Map() }

  it('names the season, and the current season says "dit seizoen"', () => {
    expect(plain(html(<SeasonSquadCard over={over} squad={squad} />))).toContain(
      'Van 2007/08 kennen we de selectie niet.',
    )
    expect(plain(html(<SeasonSquadCard squad={squad} />))).toContain('Van dit seizoen kennen we de selectie niet.')
  })
})
