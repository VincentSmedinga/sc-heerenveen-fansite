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
} from '@fansite/design-system'

import type { AllTimeMatch, Feat, FeatEntry, PlayerFeats, PlayerRecords, RecordEntry } from './all-time-players'

import { recordFigure } from './AllTimePlayersCards'
import { type CompetitionChoice, competitionQuery } from './competition'
import { counted, DataLine, missingData } from './DataLine'
import { imageCredit } from './MatchViews'
import { recordMatch } from './record-holder'
import { allMultipleGoalsPath } from './season-page'

// The cards of the page Records of Spelers (/spelers/records), over every season. Each record
// is a part of its card (see `DescriptionList.Record`). A record the data has nothing for is
// left out, and a card without a record is not there.

/** The names and anchors of the cards. */
export const playerExtremesCard = { id: 'uitschieters', name: 'Uitschieters' } as const
export const playerAgeCard = { id: 'leeftijd', name: 'Leeftijd' } as const
export const playerSpeedCard = { id: 'snelheid', name: 'Snelheid' } as const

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

  return (
    <RecordsCard card={playerAgeCard} matches={matches} rows={rows} surface="soft">
      <Text appearance="meta">
        De leeftijd is op de dag van de wedstrijd. Spelers zonder geboortedag tellen niet mee.
      </Text>
    </RecordsCard>
  )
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

  return (
    <RecordsCard card={playerExtremesCard} matches={matches} rows={rows}>
      {(feats.mostInMatch?.value ?? 0) > 1 && (
        <CardLink href={`${allMultipleGoalsPath}${competitionQuery(competition)}`}>
          Meerdere doelpunten in een wedstrijd
        </CardLink>
      )}
    </RecordsCard>
  )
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

  return (
    <RecordsCard card={playerSpeedCard} matches={matches} rows={rows}>
      {feats.hattrick === undefined ? null : (
        <Text appearance="meta">
          Een hattrick is drie doelpunten in een wedstrijd: we tellen de minuten tussen het eerste en het derde.
        </Text>
      )}
      <DataLine missing={[missingData(feats.timed, feats.goals, 'de minuut', counted.goals)]} />
    </RecordsCard>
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

/** A card of records, or nothing without a record. `children` stands under the records. */
function RecordsCard({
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
