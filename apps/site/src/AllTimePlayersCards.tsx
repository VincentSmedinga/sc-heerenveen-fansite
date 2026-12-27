import {
  Card,
  CardLink,
  DataTable,
  DescriptionList,
  Heading,
  JoinedNames,
  Link,
  PlayerName,
  sharesOf,
  ShortMatch,
  tableColumns,
  Text,
  Time,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { allTimeScorersOf } from './all-time-players'

import {
  type AllTimeMatch,
  type ClubTopScorerSeason,
  clubTopScorerSeasonsShown,
  matchKey,
  type PlayerRecord,
  type PlayerRecords,
  type RecordEntry,
  scorersShown,
  shortListPlaces,
  type SquadSeasons,
  type YearsPlace,
} from './all-time-players'
import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { formatShortDay } from './match-format'
import { scorersCoverage } from './matches'
import { extremesCard, scorersCard } from './matchShortcuts'
import { imageCredit } from './MatchViews'
import { textSortName } from './player-name'
import { allScorersPath, allSquadSeasonsPath, clubTopScorersPath, recordsPath } from './season-page'
import { seasonAddress } from './seasons'
import { shortMatchProps } from './short-match-props'
import { amountOf, restSentence } from './top-places'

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
    <Card aria-labelledby={scorersCard.id} shareable={imageCredit(true, undefined, [...matches])}>
      <Heading anchor id={scorersCard.id} level={2}>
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
 * the page that has them all. The card is for the theme page Selecties of Spelers, which has no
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
        {seasons.length > clubTopScorerSeasonsShown
          ? `De clubtopscorer van de laatste ${clubTopScorerSeasonsShown} seizoenen`
          : seasons.length === 1
            ? 'De clubtopscorer van 1 seizoen'
            : `De clubtopscorer van ${seasons.length} seizoenen`}
      </Text>
      {/* A short series in its own order, the newest first: it sorts on its list page. */}
      <ClubTopScorersTable
        competition={competition}
        current={current}
        matches={matches}
        path={path}
        // The scale of the list page, so the bar of a season is as long on both.
        scaleTo={Math.max(0, ...seasons.filter(({ unknown }) => unknown === undefined).map(({ goals }) => goals))}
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
 * shared the first place and their goals. A season under the limit of the scorers (`unknown`,
 * #2610) has "onbekend" and a dash, with a footnote that says of how many goals we know the
 * maker, and stands last when the table sorts on the player or the goals. The screen shows the
 * season, and a screen reader hears "Doelpunten van 2024/25". The goals of a season whose
 * scorers we don't all know have a footnote that says so (see `DataTable`). A row with more
 * players sorts on the family name of the first. The card shows its newest seasons and does
 * not sort; the list page has them all and sorts on every column.
 *
 * Where the table has room, each number of goals has a bar (`bar: 'wide'` of `DataTable`). The
 * longest is for `scaleTo` goals, so a part of the seasons has the scale of all of them.
 */
export function ClubTopScorersTable({
  competition,
  current,
  matches,
  path,
  scaleTo = 0,
  seasons,
  sortable = true,
}: {
  competition: CompetitionChoice
  /** The current season, whose figures have the address of the page itself. */
  current: string
  matches: readonly AllTimeMatch[]
  /** The theme page that a row links to, with its season. */
  path: string
  /** The goals of the longest bar, when that is more than the most in `seasons`. */
  scaleTo?: number
  seasons: readonly ClubTopScorerSeason[]
  sortable?: boolean
}) {
  // A season without a known top scorer has no bar.
  const shares = sharesOf([
    scaleTo,
    ...seasons.map(({ goals, unknown }) => (unknown === undefined ? goals : 0)),
  ])?.slice(1)

  return (
    <DataTable
      appearance="text"
      caption={`De clubtopscorer per seizoen van sc Heerenveen, in ${wordsOf(competition, matches)}, met zijn doelpunten`}
      columns={[{ date: true, name: 'Seizoen' }, 'Speler', { ...tableColumns.goals, bar: 'wide' }]}
      rows={seasons.map(({ goals, incomplete, players, season, unknown }, index) => ({
        cells: [
          unknown !== undefined
            ? { content: 'onbekend', sortValue: null }
            : {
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
          unknown !== undefined
            ? {
                content: (
                  <>
                    <Text aria-hidden="true" as="span">
                      –
                    </Text>
                    <Text as="span" className="hf-visually-hidden">
                      niet bekend
                    </Text>
                  </>
                ),
                footnote: unknown,
                sortValue: null,
              }
            : {
                content: goals,
                footnote: incomplete ? unknownScorers : undefined,
                share: shares?.[index],
                sortValue: goals,
              },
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
 * The card Meeste seizoenen in de selectie: the top five of the players who were in the squad
 * of the most seasons, with the years they were with the club, a sentence for a group on the
 * edge that is too large, and a line that says what it counts. With more than five players
 * it ends with a link to the page that has them all. It does not follow the choice of
 * competition. The card is soft, in the sidebar.
 */
export function SquadSeasonsCard({
  incomplete,
  left,
  rows,
  total,
}: Pick<SquadSeasons, 'left' | 'rows' | 'total'> & {
  /** How many squads are probably not complete (see `incompleteSquadsSentence`). */
  incomplete?: string | undefined
}) {
  return (
    <Card aria-labelledby="meeste-seizoenen-in-de-selectie" surface="soft">
      <Heading anchor id="meeste-seizoenen-in-de-selectie" level={2}>
        Meeste seizoenen in de selectie
      </Heading>
      {rows.length === 0 ? null : (
        <TopScorersTable
          caption={`De top ${shortListPlaces} van de spelers die de meeste seizoenen in de selectie van sc Heerenveen stonden, met de jaren bij de club`}
          figure={tableColumns.seasons}
          rows={rows}
          showYears
        />
      )}
      {left.count === 0 ? null : (
        <Text>
          {restSentence({
            after: rows.length > 0,
            amount: amountOf(left.seasons, 'seizoen', 'seizoenen'),
            count: left.count,
          })}
        </Text>
      )}
      <SquadSeasonsNote incomplete={incomplete} />
      {total > shortListPlaces ? (
        <ListLink competition="all" path={allSquadSeasonsPath}>
          {`Alle ${formatNumber(total)} spelers`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/** What a number of seasons means, under the card and under the list page. */
export function SquadSeasonsNote({ incomplete }: { incomplete?: string | undefined }) {
  return (
    <Text appearance="meta">
      Het aantal seizoenen waarin de speler in de selectie stond, niet zijn wedstrijden. Een speler die wegging en
      terugkwam, telt elk seizoen één keer.{incomplete === undefined ? '' : ` ${incomplete}`}
    </Text>
  )
}

/** The heading and anchor of the card with the records of the players. */
export const playerRecordsCard = { id: 'records-van-spelers', name: 'Records van spelers' } as const

/** The records of the card in the order they stand, with the name each has. */
const recordNames = [
  ['mostInSeason', 'Meeste doelpunten in één seizoen'],
  ['youngest', 'Jongste doelpuntenmaker'],
  ['oldest', 'Oudste doelpuntenmaker'],
  ['fastest', 'Snelste doelpunt'],
] as const satisfies readonly (readonly [keyof PlayerRecords, string])[]

/**
 * The card Records of the page with all seasons: the most goals in a season, the
 * youngest and the oldest scorer and the fastest goal. Each record is a part of the card (see
 * `DescriptionList.Record`): its figure with the word it counts, and under it those who hold
 * it, each with the season or with the match in one short line and its day. A holder has at
 * most one link: to the match, when it has a page (`reportHrefs`, by season, competition and
 * round), or to Doelpunten of the season (#2649, `seasonHref`). Players who share a record are
 * all in its list. A record the data has nothing for is left out.
 *
 * It is soft, at the top of the right column of the theme page Doelpunten of a season, and
 * white in the main column with all seasons (`surface`). A line under it says for how many
 * matches we know the goals (`coverage`). At the bottom is a link to Uitschieters on Records,
 * with the choice of the page: the card is there with a played match, and Records then has that
 * card too.
 */
export function PlayerRecordsCard({
  competition,
  coverage,
  matches,
  records,
  reportHrefs,
  seasonHref,
  seasonOnImage,
  surface = 'soft',
}: {
  /** The choice of the page, which the link to the records of the matches keeps. */
  competition: CompetitionChoice
  /** The played matches of the card, and of them the ones whose goals we know. */
  coverage?: { known: number; played: number }
  matches: readonly AllTimeMatch[]
  records: PlayerRecords
  reportHrefs: ReadonlyMap<string, string>
  /** The page of Doelpunten of a season, or undefined when it has none. */
  seasonHref: (season: string) => string | undefined
  /** The season that the image of a season that is over says it is about. */
  seasonOnImage?: string | undefined
  surface?: 'default' | 'soft'
}) {
  const holder = ({ id, match, scorer, season }: RecordEntry) => ({
    detail:
      match === undefined ? (
        seasonLink(season)
      ) : (
        <>
          <ShortMatch
            {...shortMatchProps(match)}
            href={reportHrefs.get(matchKey(match.season, match.competition, match.round))}
          />
          <Time dateTime={match.date} style={{ whiteSpace: 'nowrap' }}>
            {formatShortDay(match.date)}
          </Time>
        </>
      ),
    key: `${id}-${match?.date ?? season}`,
    name: <PlayerName givenName={scorer.givenName} surname={scorer.surname} />,
  })
  /** A record of a season: "seizoen 2011/12", as a link to Doelpunten of it when it has one. */
  const seasonLink = (season: string) => {
    const href = seasonHref(season)

    return href === undefined ? (
      `seizoen ${season}`
    ) : (
      <Link href={href}>
        <Text as="span" className="hf-visually-hidden">
          {'Doelpunten van '}
        </Text>
        {`seizoen ${season}`}
      </Link>
    )
  }

  return (
    <Card
      aria-labelledby={playerRecordsCard.id}
      shareable={imageCredit(true, seasonOnImage, [...matches])}
      surface={surface}
    >
      <Heading anchor id={playerRecordsCard.id} level={2}>
        {playerRecordsCard.name}
      </Heading>
      <DescriptionList stacked>
        {recordNames.map(([key, name]) => {
          const record = records[key]

          return record === undefined ? null : (
            <DescriptionList.Record
              {...recordFigure(key, record)}
              holders={record.entries.map(holder)}
              key={key}
              term={name}
            />
          )
        })}
      </DescriptionList>
      <Text appearance="meta">
        De leeftijd is op de dag van de wedstrijd. Spelers zonder geboortedag tellen niet mee voor de jongste en de
        oudste.
      </Text>
      {coverage !== undefined && <DataLine missing={[missingData(coverage.known, coverage.played, 'de doelpunten')]} />}
      <CardLink href={`${recordsPath}${competitionQuery(competition)}#${extremesCard.id}`}>
        Naar de records van wedstrijden
      </CardLink>
    </Card>
  )
}

/**
 * The figure of a record with its word: `5` and `doelpunten`, `17` and `jaar en 123 dagen`, and
 * `1’`, which a screen reader hears as `minuut 1`.
 */
function recordFigure(key: keyof PlayerRecords, record: PlayerRecord) {
  const [first] = record.entries

  if (key === 'fastest') {
    return { figure: `${record.value}’`, figureSpoken: `minuut ${record.value}` }
  }
  if (key === 'youngest' || key === 'oldest') {
    const { days = 0, years = 0 } = first.age ?? {}

    return { figure: `${years}`, word: `jaar en ${days} ${days === 1 ? 'dag' : 'dagen'}` }
  }

  return { figure: `${record.value}`, word: record.value === 1 ? 'doelpunt' : 'doelpunten' }
}
