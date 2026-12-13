import {
  Card,
  DataTable,
  DescriptionList,
  Disclosure,
  Heading,
  JoinedNames,
  Link,
  List,
  PlayerName,
  tableColumns,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { allTimeScorersOf } from './all-time-players'

import {
  type AllTimeMatch,
  type ClubTopScorerSeason,
  clubTopScorerSeasonsShown,
  type CountPlace,
  countRows,
  type Hattrick,
  hattrickDay,
  matchKey,
  type PlayerRecord,
  type PlayerRecords,
  type RecordEntry,
  scorersShown,
  shortListPlaces,
  type SquadSeasons,
  type YearsPlace,
} from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { formatTableDay } from './match-format'
import { scorersCoverage } from './matches'
import { imageCredit } from './MatchViews'
import { textSortName } from './player-name'
import { allScorersPath, clubTopScorersPath } from './season-page'
import { seasonAddress } from './seasons'

// The cards of the page Spelers · Cijfers with the choice "Alle seizoenen" (#1219). They count
// every season we have, and a card with nothing to say is left out by the page.

/** What the cards say about the competitions they count, such as `de competitie`. */
const wordsOf = (competition: CompetitionChoice, matches: readonly AllTimeMatch[]) =>
  competitionWords(
    competition,
    matches.map((match) => match.competition),
  )

/** How many players stand in these places: a place can hold more than one. */
const playersIn = (places: readonly YearsPlace[]) => places.reduce((sum, place) => sum + place.players.length, 0)

/** What a screen reader hears as the name of the table of the scorers of all seasons. */
export const allScorersCaption = (
  since: string | undefined,
  competition: CompetitionChoice,
  matches: readonly AllTimeMatch[],
) =>
  `Doelpuntenmakers van sc Heerenveen sinds ${since ?? ''}, in ${wordsOf(competition, matches)}, met de jaren bij de club`

/** The line under the table of the scorers: for how many matches we don't know them. */
export function AllScorersDataLine({
  competition,
  matches,
}: {
  competition: CompetitionChoice
  matches: readonly AllTimeMatch[]
}) {
  const { known, played } = scorersCoverage([...matches], competition)

  return <DataLine missing={[missingData(known, played, 'de doelpuntenmakers')]} />
}

/**
 * The card Doelpuntenmakers of all seasons, on the theme page Doelpunten of Spelers: the first
 * ten places of the goal scorers of all seasons, as the card of a season counts them, with the
 * years each was with the club, and a line that says for how many matches we don't know the
 * scorers. When there are more scorers, the card ends with a link to the page that has them
 * all. The card is white and stands in the main column, and the line above the table names the
 * first season.
 */
export function AllTimeScorersCard({
  competition,
  matches,
  scorers,
}: {
  competition: CompetitionChoice
  matches: readonly AllTimeMatch[]
  scorers: ReturnType<typeof allTimeScorersOf>
}) {
  const { since, top, total } = scorers
  const cut = playersIn(top) < total
  const sinceText = ` sinds ${since ?? ''}`

  return (
    <Card aria-labelledby="doelpuntenmakers" shareable={imageCredit(true, undefined, [...matches])}>
      <Heading anchor id="doelpuntenmakers" level={2}>
        Doelpuntenmakers
      </Heading>
      <Text>
        {cut
          ? `De top ${scorersShown} van ${formatNumber(total)} spelers die scoorden${sinceText}`
          : total === 1
            ? `1 speler heeft gescoord${sinceText}`
            : `${formatNumber(total)} spelers hebben gescoord${sinceText}`}
      </Text>
      <TopScorersTable caption={allScorersCaption(since, competition, matches)} rows={top} showYears />
      <AllScorersDataLine competition={competition} matches={matches} />
      {cut ? (
        <ListLink competition={competition} path={allScorersPath}>
          {`Alle ${formatNumber(total)} doelpuntenmakers`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/** The footnote of a season whose scorers we don't all know. */
const unknownScorers = 'Van een deel van de wedstrijden van dit seizoen kennen we de doelpuntenmakers niet.'

/**
 * The card Clubtopscorer per seizoen: the club top scorer of the last five seasons, the newest
 * first (see `ClubTopScorersTable`). When there are more seasons, the card ends with a link to
 * the page that has them all. The card is for the theme page Historie of Spelers, which has no
 * switch, so the card counts every competition and says so in its line of data under the table.
 */
export function ClubTopScorersCard({
  competition,
  current,
  matches,
  path,
  seasons,
}: {
  competition: CompetitionChoice
  /** The current season, whose figures have the address of the page itself. */
  current: string
  matches: readonly AllTimeMatch[]
  /** The theme page that a row links to, with its season. */
  path: string
  seasons: readonly ClubTopScorerSeason[]
}) {
  return (
    <Card aria-labelledby="clubtopscorer-per-seizoen" shareable={imageCredit(true, undefined, [...matches])}>
      <Heading anchor id="clubtopscorer-per-seizoen" level={2}>
        Clubtopscorer per seizoen
      </Heading>
      <Text>
        {seasons.length === 1 ? 'De clubtopscorer van 1 seizoen' : `De clubtopscorer van ${seasons.length} seizoenen`}
      </Text>
      {/* A short series in its own order, the newest first: it sorts on its list page. */}
      <ClubTopScorersTable
        competition={competition}
        current={current}
        matches={matches}
        path={path}
        seasons={seasons.slice(0, clubTopScorerSeasonsShown)}
        sortable={false}
      />
      <DataLine limits={['in alle wedstrijden']} />
      {seasons.length > clubTopScorerSeasonsShown ? (
        <ListLink competition={competition} path={clubTopScorersPath}>
          {`Alle ${formatNumber(seasons.length)} seizoenen`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The table of the club top scorers: a row for each of these seasons, with the season (a link
 * to Doelpunten of that season, without a choice of competition), the player or players who
 * shared the first place and their goals. The screen shows the season, and a screen reader
 * hears "Doelpunten van 2024/25". The goals of a season whose scorers we don't all know have a
 * footnote that says so (see `DataTable`). A row with more players sorts on the family name of
 * the first. The card shows its newest seasons and does not sort; the list page has them all
 * and sorts on every column.
 */
export function ClubTopScorersTable({
  competition,
  current,
  matches,
  path,
  seasons,
  sortable = true,
}: {
  competition: CompetitionChoice
  /** The current season, whose figures have the address of the page itself. */
  current: string
  matches: readonly AllTimeMatch[]
  /** The theme page that a row links to, with its season. */
  path: string
  seasons: readonly ClubTopScorerSeason[]
  sortable?: boolean
}) {
  return (
    <DataTable
      appearance="text"
      caption={`De clubtopscorer per seizoen van sc Heerenveen, in ${wordsOf(competition, matches)}, met zijn doelpunten`}
      columns={[{ date: true, name: 'Seizoen' }, 'Speler', tableColumns.goals]}
      rows={seasons.map(({ goals, incomplete, players, season }) => ({
        cells: [
          {
            content: (
              <JoinedNames
                names={players.map((player) => ({
                  key: player.id,
                  name: <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />,
                }))}
              />
            ),
            sortValue: players.map((player) => textSortName(player.surname)).join(', '),
          },
          { content: goals, footnote: incomplete ? unknownScorers : undefined, sortValue: goals },
        ],
        header: season,
        href: seasonAddress(path, season, current),
        linkPrefix: 'Doelpunten van',
      }))}
      sortable={sortable}
    />
  )
}

/**
 * The card Hattricks: the players with the most of them, from the first five places, and a
 * closed block with every hattrick: the player, the match and its day. The match is a link when
 * it has a page (`reportHrefs`, by season, competition and round). The card is soft, in the
 * sidebar.
 */
export function HattricksCard({
  competition,
  coverage,
  hattricks,
  matches,
  reportHrefs,
}: {
  competition: CompetitionChoice
  /** The played matches of the card, and of them the ones whose goals we know. */
  coverage?: { known: number; played: number }
  hattricks: { list: Hattrick[]; top: CountPlace[]; total: number }
  matches: readonly AllTimeMatch[]
  reportHrefs: ReadonlyMap<string, string>
}) {
  const { list, top, total } = hattricks

  return (
    <Card aria-labelledby="hattricks" shareable={imageCredit(true, undefined, [...matches])} surface="soft">
      <Heading anchor id="hattricks" level={2}>
        Hattricks
      </Heading>
      <Text>{total === 1 ? '1 hattrick' : `${total} hattricks`}</Text>
      <TopScorersTable
        caption={`De top ${shortListPlaces} van de spelers met de meeste hattricks voor sc Heerenveen, in ${wordsOf(competition, matches)}`}
        figure={tableColumns.hattricks}
        rows={countRows(top)}
      />
      <Disclosure summary={total === 1 ? 'De hattrick' : `Alle ${formatNumber(total)} hattricks`}>
        <List role="list">
          {list.map((hattrick) => {
            const { competition: played, date, label, round, season } = hattrick.match
            const href = reportHrefs.get(matchKey(season, played, round))

            return (
              <List.Item key={`${hattrick.id}-${date}`}>
                <PlayerName
                  givenName={hattrick.scorer.givenName}
                  href={hattrick.scorer.href}
                  surname={hattrick.scorer.surname}
                />
                {hattrick.goals > 3 && ` (${hattrick.goals} doelpunten)`}
                <Text appearance="meta">
                  {`${hattrickDay(date)} · `}
                  {href === undefined ? label : <Link href={href}>{label}</Link>}
                </Text>
              </List.Item>
            )
          })}
        </List>
      </Disclosure>
      {coverage !== undefined && <DataLine missing={[missingData(coverage.known, coverage.played, 'de doelpunten')]} />}
    </Card>
  )
}

/**
 * The card Strafschoppen benut: the first five places of the players who scored the most
 * penalties for sc Heerenveen, and under it the total of all seasons. The card is soft, in the
 * sidebar.
 */
export function PenaltiesCard({
  competition,
  matches,
  penalties,
  since,
}: {
  competition: CompetitionChoice
  matches: readonly AllTimeMatch[]
  penalties: { top: CountPlace[]; total: number }
  since: string | undefined
}) {
  const { top, total } = penalties

  return (
    <Card aria-labelledby="strafschoppen" shareable={imageCredit(true, undefined, [...matches])} surface="soft">
      <Heading anchor id="strafschoppen" level={2}>
        Strafschoppen benut
      </Heading>
      <TopScorersTable
        caption={`De top ${shortListPlaces} van de spelers die de meeste strafschoppen benutten voor sc Heerenveen, in ${wordsOf(competition, matches)}`}
        figure={tableColumns.penalties}
        rows={countRows(top)}
      />
      <Text appearance="meta">
        {`${total} ${total === 1 ? 'strafschop' : 'strafschoppen'} benut sinds ${since ?? ''}`}
      </Text>
    </Card>
  )
}

/**
 * The card Meeste seizoenen in de selectie: the first five places of the players who were in
 * the squad of the most seasons, with the years they were with the club, and a line that says
 * what it counts. It does not follow the choice of competition. The card is soft, in the
 * sidebar, under Strafschoppen benut.
 */
export function SquadSeasonsCard({ rows }: { rows: SquadSeasons }) {
  return (
    <Card aria-labelledby="meeste-seizoenen-in-de-selectie" surface="soft">
      <Heading anchor id="meeste-seizoenen-in-de-selectie" level={2}>
        Meeste seizoenen in de selectie
      </Heading>
      <TopScorersTable
        caption={`De top ${shortListPlaces} van de spelers die de meeste seizoenen in de selectie van sc Heerenveen stonden, met de jaren bij de club`}
        figure={tableColumns.seasons}
        rows={rows}
        showYears
      />
      <Text appearance="meta">
        Het aantal seizoenen waarin de speler in de selectie stond, niet zijn wedstrijden. Een speler die wegging en
        terugkwam, telt elk seizoen één keer.
      </Text>
    </Card>
  )
}

/** The records of the card in the order they stand, with the name each has. */
const recordNames = [
  ['mostInSeason', 'Meeste doelpunten in één seizoen'],
  ['mostInMatch', 'Meeste doelpunten in één wedstrijd'],
  ['youngest', 'Jongste doelpuntenmaker'],
  ['oldest', 'Oudste doelpuntenmaker'],
  ['fastest', 'Snelste doelpunt'],
] as const satisfies readonly (readonly [keyof PlayerRecords, string])[]

/**
 * The card Records of the page with all seasons: the most goals in a season and in a match, the
 * youngest and the oldest scorer and the fastest goal, each with the player and the match or
 * the season. Players who share a record are all on its line. The match is a link when it has a
 * page (`reportHrefs`, by season, competition and round). It is built like the card Records of
 * the theme page Resultaten: a stacked `DescriptionList`, the name above each value. It is soft
 * and stands on top of the sidebar of Cijfers. A record the data has nothing for is left out.
 *
 * On the theme page Doelpunten of Spelers it is white, in the main column, and a line under
 * it says for how many matches we know the goals (`coverage`). With all seasons (`withSeason`)
 * each line names the season of the match too.
 */
export function PlayerRecordsCard({
  coverage,
  matches,
  records,
  reportHrefs,
  seasonOnImage,
  surface = 'soft',
  withSeason = false,
}: {
  /** The played matches of the card, and of them the ones whose goals we know. */
  coverage?: { known: number; played: number }
  matches: readonly AllTimeMatch[]
  records: PlayerRecords
  reportHrefs: ReadonlyMap<string, string>
  /** The season that the image of a season that is over says it is about. */
  seasonOnImage?: string | undefined
  surface?: 'default' | 'soft'
  withSeason?: boolean
}) {
  const entryLine = (entry: RecordEntry) => {
    const { match, scorer, season } = entry
    const href =
      match === undefined ? undefined : reportHrefs.get(matchKey(match.season, match.competition, match.round))

    return (
      <Text key={`${entry.id}-${match?.date ?? season}`}>
        <PlayerName givenName={scorer.givenName} href={scorer.href} surname={scorer.surname} />
        {match === undefined ? (
          `, ${season}`
        ) : (
          <>
            {', '}
            {href === undefined ? match.label : <Link href={href}>{match.label}</Link>}
            {`, ${formatTableDay(match.date)}`}
            {withSeason && `, seizoen ${match.season}`}
          </>
        )}
      </Text>
    )
  }

  return (
    <Card aria-labelledby="records" shareable={imageCredit(true, seasonOnImage, [...matches])} surface={surface}>
      <Heading anchor id="records" level={2}>
        Records
      </Heading>
      <DescriptionList stacked>
        {recordNames.flatMap(([key, name]) => {
          const record = records[key]

          return record === undefined
            ? []
            : [
                <DescriptionList.Item key={key} term={name}>
                  <Text>{recordValue(key, record)}</Text>
                  {record.entries.map((entry) => entryLine(entry))}
                </DescriptionList.Item>,
              ]
        })}
      </DescriptionList>
      <Text appearance="meta">
        De leeftijd is op de dag van de wedstrijd. Spelers zonder geboortedag tellen niet mee voor de jongste en de
        oudste.
      </Text>
      {coverage !== undefined && <DataLine missing={[missingData(coverage.known, coverage.played, 'de doelpunten')]} />}
    </Card>
  )
}

/** The figure of a record as words: `5 doelpunten`, `17 jaar en 123 dagen`, `minuut 1`. */
function recordValue(key: keyof PlayerRecords, record: PlayerRecord): string {
  const [first] = record.entries

  if (key === 'fastest') {
    return `minuut ${record.value}`
  }
  if (key === 'youngest' || key === 'oldest') {
    const { days = 0, years = 0 } = first.age ?? {}

    return `${years} jaar en ${days} ${days === 1 ? 'dag' : 'dagen'}`
  }

  return `${record.value} ${record.value === 1 ? 'doelpunt' : 'doelpunten'}`
}
