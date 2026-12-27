import type { ReactNode } from 'react'

import {
  Card,
  CardLink,
  DescriptionList,
  Heading,
  Link,
  PlayerName,
  type RecordHolder,
  Text,
  Time,
} from '@fansite/design-system'

import type { AllTimeMatch, Feat, FeatEntry, PlayerFeats, PlayerRecords, RecordEntry } from './all-time-players'
import type {
  CareerHolder,
  CareerRecord,
  loyaltyOf,
  opponentRecordsOf,
  playerStreaksOf,
  positionRecordsOf,
} from './player-career-records'

import { recordFigure } from './AllTimePlayersCards'
import { type CompetitionChoice, competitionQuery } from './competition'
import { counted, DataLine, missingData } from './DataLine'
import { formatShortDay } from './match-format'
import { imageCredit } from './MatchViews'
import { recordMatch } from './record-holder'
import { allMultipleGoalsPath, allPlayersPath, allScorersPath } from './season-page'

// The cards of the page Records of Spelers (/spelers/records), over every season. Each record
// is a part of its card (see `DescriptionList.Record`). A record the data has nothing for is
// left out, and a card without a record is not there.

/** The names and anchors of the cards. */
export const playerExtremesCard = { id: 'uitschieters', name: 'Uitschieters' } as const
export const playerAgeCard = { id: 'leeftijd', name: 'Leeftijd' } as const
export const playerSpeedCard = { id: 'snelheid', name: 'Snelheid' } as const
export const playerStreaksCard = { id: 'reeksen', name: 'Reeksen' } as const
export const playerLoyaltyCard = { id: 'trouw', name: 'Trouw' } as const
export const playerPositionsCard = { id: 'posities', name: 'Posities' } as const
export const playerOpponentsCard = { id: 'tegenstanders', name: 'Tegenstanders' } as const

type CardProps = {
  matches: readonly Pick<AllTimeMatch, 'dataSource'>[]
}

/** A record of the card: its name, its figure and those who hold it. */
type Row = {
  figure: string
  figureSpoken?: string
  holders: RecordHolder[]
  key: string
  term: string
  word?: string
}

/** The card Leeftijd: the youngest and the oldest scorer, with their age on the day. */
export function PlayerAgeCard({
  matches,
  records,
  reportHrefs,
}: CardProps & {
  records: Pick<PlayerRecords, 'oldest' | 'youngest'>
  reportHrefs: ReadonlyMap<string, string>
}) {
  const rows: Row[] = (
    [
      ['youngest', 'Jongste doelpuntenmaker'],
      ['oldest', 'Oudste doelpuntenmaker'],
    ] as const
  ).flatMap(([key, term]) => {
    const record = records[key]

    return record === undefined
      ? []
      : [{ ...recordFigure(key, record), holders: record.entries.map(recordHolder(reportHrefs)), key, term }]
  })

  return recordsCard({
    card: playerAgeCard,
    children: (
      <>
        <Text appearance="meta">
          De leeftijd is op de dag van de wedstrijd. Spelers zonder geboortedag tellen niet mee.
        </Text>
      </>
    ),
    matches,
    rows,
    surface: 'soft',
  })
}

/**
 * The card Uitschieters: the most goals of one player in a match, in a season and in a calendar
 * year, and a link to the list of the matches with more than one goal, with the choice of the
 * page. `seasonHref` gives Doelpunten of a season, or undefined when it has none.
 */
export function PlayerExtremesCard({
  competition,
  feats,
  matches,
  records,
  reportHrefs,
  seasonHref,
}: CardProps & {
  competition: CompetitionChoice
  feats: PlayerFeats
  records: Pick<PlayerRecords, 'mostInSeason'>
  reportHrefs: ReadonlyMap<string, string>
  seasonHref: (season: string) => string | undefined
}) {
  const goals = (value: number) => ({ figure: `${value}`, word: value === 1 ? 'doelpunt' : 'doelpunten' })
  const inSeason = ({ id, scorer, season }: RecordEntry) => {
    const href = seasonHref(season)

    return {
      detail:
        href === undefined ? (
          `seizoen ${season}`
        ) : (
          <Link href={href}>
            <Text as="span" className="hf-visually-hidden">
              {'Doelpunten van '}
            </Text>
            {`seizoen ${season}`}
          </Link>
        ),
      key: `${id}-${season}`,
      name: <Name scorer={scorer} />,
    }
  }
  const inYear = ({ id, scorer, year }: FeatEntry) => ({
    detail: `in ${year}`,
    key: `${id}-${year}`,
    name:
      scorer.href === undefined ? (
        <Name scorer={scorer} />
      ) : (
        <Link href={scorer.href}>
          <Name scorer={scorer} />
        </Link>
      ),
  })
  const rows: Row[] = [
    ...featRow('match', 'Meeste doelpunten in één wedstrijd', feats.mostInMatch, goals, inMatch(reportHrefs)),
    ...(records.mostInSeason === undefined
      ? []
      : [
          {
            ...goals(records.mostInSeason.value),
            holders: records.mostInSeason.entries.map(inSeason),
            key: 'season',
            term: 'Meeste doelpunten in één seizoen',
          },
        ]),
    ...featRow('year', 'Meeste doelpunten in één kalenderjaar', feats.mostInYear, goals, inYear),
  ]

  return recordsCard({
    card: playerExtremesCard,
    children: (
      <>
        {(feats.mostInMatch?.value ?? 0) > 1 && (
          <CardLink href={`${allMultipleGoalsPath}${competitionQuery(competition)}`}>
            Meerdere doelpunten in een wedstrijd
          </CardLink>
        )}
      </>
    ),
    matches,
    rows,
  })
}

/**
 * The card Trouw: the most matches, the most clean sheets and the most seasons in a squad, with
 * a link to the table of all players. `squads` says how many squads are probably not complete
 * (see `incompleteSquadsSentence`).
 */
export function PlayerLoyaltyCard({
  competition,
  lineUps,
  loyalty,
  matches,
  squads,
}: CardProps & {
  competition: CompetitionChoice
  lineUps: { known: number; total: number }
  loyalty: ReturnType<typeof loyaltyOf>
  squads: string | undefined
}) {
  const inWords = (one: string, many: string) => (value: number) => ({
    figure: `${value}`,
    word: value === 1 ? one : many,
  })
  const played = inWords('wedstrijd', 'wedstrijden')
  const rows: Row[] = [
    ...careerRow('matches', 'Meeste wedstrijden', loyalty.matches, played),
    ...careerRow('sheets', 'Meeste keren de nul gehouden', loyalty.sheets, played),
    ...careerRow('seasons', 'Meeste seizoenen in de selectie', loyalty.seasons, inWords('seizoen', 'seizoenen')),
  ]
  const missing =
    loyalty.matches === undefined && loyalty.sheets === undefined
      ? undefined
      : missingData(lineUps.known, lineUps.total, 'de opstelling')

  return recordsCard({
    card: playerLoyaltyCard,
    children: (
      <>
        <DataLine
          missing={[
            missing,
            missing && 'Wie toen speelde, kan hoger staan.',
            loyalty.seasons === undefined ? undefined : squads,
          ]}
        />
        <CardLink href={`${allPlayersPath}${competitionQuery(competition)}`}>Alle spelers, alle cijfers</CardLink>
      </>
    ),
    matches,
    rows,
    surface: 'soft',
  })
}

/** The card Tegenstanders: against the most clubs, and the most against one club. */
export function PlayerOpponentsCard({
  matches,
  opponents,
}: CardProps & { opponents: ReturnType<typeof opponentRecordsOf> }) {
  const rows: Row[] = [
    ...careerRow('clubs', 'Tegen de meeste clubs gescoord', opponents.mostClubs, (value) => ({
      figure: `${value}`,
      word: value === 1 ? 'club' : 'clubs',
    })),
    ...careerRow('one', 'Meeste doelpunten tegen één club', opponents.mostAgainstOne, (value) => ({
      figure: `${value}`,
      word: value === 1 ? 'doelpunt' : 'doelpunten',
    })),
  ]

  return recordsCard({ card: playerOpponentsCard, matches, rows, surface: 'soft' })
}

/** The card Posities: the most goals of a defender, a midfielder and a forward. */
export function PlayerPositionsCard({
  competition,
  matches,
  positions,
}: CardProps & { competition: CompetitionChoice; positions: ReturnType<typeof positionRecordsOf> }) {
  const goals = (value: number) => ({ figure: `${value}`, word: value === 1 ? 'doelpunt' : 'doelpunten' })
  const rows: Row[] = [
    ...careerRow('defender', 'Meeste doelpunten door een verdediger', positions.defender, goals),
    ...careerRow('midfielder', 'Meeste doelpunten door een middenvelder', positions.midfielder, goals),
    ...careerRow('attacker', 'Meeste doelpunten door een aanvaller', positions.attacker, goals),
  ]
  const { known, total } = positions.lines

  return recordsCard({
    card: playerPositionsCard,
    children: (
      <>
        <Text appearance="meta">De positie is die waarop we de speler kennen.</Text>
        <DataLine missing={[missingData(known, total, 'de positie van de doelpuntenmaker', counted.goals)]} />
        <CardLink href={`${allScorersPath}${competitionQuery(competition)}`}>Alle doelpuntenmakers</CardLink>
      </>
    ),
    matches,
    rows,
    surface: 'soft',
  })
}

/**
 * The card Snelheid: the fastest goal, the fastest hat-trick and the latest goal. It says what
 * a hat-trick is, and of how many goals we don't know the minute.
 */
export function PlayerSpeedCard({
  feats,
  matches,
  records,
  reportHrefs,
}: CardProps & {
  feats: PlayerFeats
  records: Pick<PlayerRecords, 'fastest'>
  reportHrefs: ReadonlyMap<string, string>
}) {
  const [latest] = feats.latest?.entries ?? []
  const added = latest?.stoppage === undefined ? '' : `+${latest.stoppage}`
  const rows: Row[] = [
    ...(records.fastest === undefined
      ? []
      : [
          {
            ...recordFigure('fastest', records.fastest),
            holders: records.fastest.entries.map(recordHolder(reportHrefs)),
            key: 'fastest',
            term: 'Snelste doelpunt',
          },
        ]),
    ...featRow(
      'hattrick',
      'Snelste hattrick',
      feats.hattrick,
      (value) => ({ figure: `${value}`, word: value === 1 ? 'minuut' : 'minuten' }),
      inMatch(reportHrefs),
    ),
    ...featRow(
      'latest',
      'Laatste doelpunt',
      feats.latest,
      (value) => ({
        figure: `${value}${added}’`,
        figureSpoken: `minuut ${value}${added === '' ? '' : ` plus ${latest?.stoppage}`}`,
      }),
      inMatch(reportHrefs),
    ),
  ]

  return recordsCard({
    card: playerSpeedCard,
    children: (
      <>
        {feats.hattrick === undefined ? null : (
          <Text appearance="meta">
            Een hattrick is drie doelpunten in een wedstrijd: we tellen de minuten tussen het eerste en het derde.
          </Text>
        )}
        <DataLine missing={[missingData(feats.timed, feats.goals, 'de minuut', counted.goals)]} />
      </>
    ),
    matches,
    rows,
  })
}

/** The card Reeksen: the most matches in a row with a goal, and on the pitch. */
export function PlayerStreaksCard({ matches, streaks }: CardProps & { streaks: ReturnType<typeof playerStreaksOf> }) {
  const series = (value: number) => ({ figure: `${value}`, word: value === 1 ? 'wedstrijd' : 'wedstrijden' })
  const rows: Row[] = [
    ...careerRow('scored', 'Wedstrijden op rij gescoord', streaks.scored, series),
    ...careerRow('played', 'Wedstrijden op rij gespeeld', streaks.played, series),
  ]
  const lineUps = missingData(streaks.lineUps.known, streaks.lineUps.total, 'de opstelling')

  return recordsCard({
    card: playerStreaksCard,
    children: (
      <>
        {streaks.played === undefined ? null : (
          <DataLine missing={[lineUps, lineUps && 'Een reeks gespeelde wedstrijden kan dus langer zijn.']} />
        )}
      </>
    ),
    matches,
    rows,
  })
}

/** The holder of a record over matches or a career: the name, with a link when there is one. */
function careerHolder({ days, givenName, href, key, opponent, surname, years }: CareerHolder): RecordHolder {
  const name = <PlayerName givenName={givenName} surname={surname} />
  const detail =
    days !== undefined ? (
      <Text as="span">
        <Day date={days.from} withYear={days.from.slice(0, 4) !== days.to.slice(0, 4)} />
        {' tot '}
        <Day date={days.to} />
      </Text>
    ) : opponent !== undefined ? (
      `tegen ${opponent}`
    ) : (
      years
    )

  return { detail, key, name: href === undefined ? name : <Link href={href}>{name}</Link> }
}

/** The row of a record of a career, or none without one. */
function careerRow(
  key: string,
  term: string,
  record: CareerRecord | undefined,
  figure: (value: number) => Pick<Row, 'figure' | 'word'>,
): Row[] {
  return record === undefined ? [] : [{ ...figure(record.value), holders: record.entries.map(careerHolder), key, term }]
}

/** A day of a series; the first day of a series within one year says no year. */
function Day({ date, withYear = true }: { date: string; withYear?: boolean }) {
  return (
    <Time dateTime={date} style={{ whiteSpace: 'nowrap' }}>
      {withYear ? formatShortDay(date) : formatShortDay(date).replace(/\s\d{4}$/u, '')}
    </Time>
  )
}

/** The name of a scorer. */
function Name({ scorer }: { scorer: FeatEntry['scorer'] }) {
  return <PlayerName givenName={scorer.givenName} surname={scorer.surname} />
}

/** The holder of a record of a match: the name, and under it the match and its day. */
const recordHolder =
  (reportHrefs: ReadonlyMap<string, string>) =>
  ({ id, match, scorer, season }: RecordEntry): RecordHolder => ({
    detail: match === undefined ? undefined : recordMatch(match, reportHrefs),
    key: `${id}-${match?.round ?? season}-${match?.date ?? ''}`,
    name: <Name scorer={scorer} />,
  })

const inMatch =
  (reportHrefs: ReadonlyMap<string, string>) =>
  ({ id, match, scorer }: FeatEntry): RecordHolder => ({
    detail: match === undefined ? undefined : recordMatch(match, reportHrefs),
    key: `${id}-${match?.season}-${match?.date}-${match?.round}`,
    name: <Name scorer={scorer} />,
  })

/** The row of a record of `PlayerFeats`, or none when the data has nothing for it. */
function featRow(
  key: string,
  term: string,
  feat: Feat | undefined,
  figure: (value: number) => Pick<Row, 'figure' | 'figureSpoken' | 'word'>,
  holder: (entry: FeatEntry) => RecordHolder,
): Row[] {
  return feat === undefined ? [] : [{ ...figure(feat.value), holders: feat.entries.map(holder), key, term }]
}

/**
 * A card of records, or `null` without a record: the page lists no card that is `null`.
 * `children` stands under the records.
 */
function recordsCard({
  card,
  children,
  matches,
  rows,
  surface = 'default',
}: CardProps & {
  card: { id: string; name: string }
  children?: ReactNode
  rows: readonly Row[]
  surface?: 'default' | 'soft'
}) {
  return rows.length === 0 ? null : (
    <Card aria-labelledby={card.id} shareable={imageCredit(true, undefined, [...matches])} surface={surface}>
      <Heading anchor id={card.id} level={2}>
        {card.name}
      </Heading>
      <DescriptionList stacked>
        {rows.map(({ key, ...row }) => (
          <DescriptionList.Record {...row} key={key} />
        ))}
      </DescriptionList>
      {children}
    </Card>
  )
}
