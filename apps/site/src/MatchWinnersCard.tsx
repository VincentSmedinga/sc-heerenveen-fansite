import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  Disclosure,
  Heading,
  List,
  PlayerName,
  ShortMatch,
  type TableColumn,
  Text,
  Time,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { countRows, matchKey, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine } from './DataLine'
import { ListLink } from './ListPage'
import { formatShortDay } from './match-format'
import { type DecidedWin, type matchWinnersOf } from './match-winners'
import { imageCredit } from './MatchViews'
import { MetaLine } from './MetaLine'
import { allMatchWinnersPath } from './season-page'

/** The column of the table: a ball, as for the goals, and the words of what it counts. */
export const decidedColumn = { icon: 'goal', name: 'zeges beslist' } as const satisfies TableColumn

/** What a match winner is, on the card and on the list page. */
export const matchWinnerExplanation =
  'De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd.'

/**
 * The card Matchwinnaars of the theme page Doelpunten of Spelers: the first five places of the
 * players who decided the most wins (see `matchWinnersOf`), placed as the other short lists do,
 * under a sentence that says what a match winner is. Under the table stand, when it happened,
 * how many wins by one goal we can't follow and in how many an own goal of the opponent
 * decided. On the card of a season a closed block lists the wins of the players in the table,
 * the newest first: the match, which is a link where it has a page, and under it the day, the
 * player and the goal. The card of all seasons (`allSeasons`) has no block: it ends with a link
 * to the page that has every player with their wins, always when it shows a player, because
 * the wins are only there.
 *
 * A season without a win has no card. A season without a match winner of ours says so in one
 * sentence (`noMatchWinnerSentence`). The card is white, in the wide column.
 */
export function MatchWinnersCard({
  allSeasons = false,
  competition,
  matches,
  reportHrefs,
  seasonOnImage,
  winners,
}: {
  /** The card of all seasons, which leads to the list page. */
  allSeasons?: boolean
  competition: CompetitionChoice
  matches: readonly Pick<PublicMatch, 'competition' | 'dataSource'>[]
  reportHrefs: ReadonlyMap<string, string>
  /** The season that the image of a season that is over says it is about. */
  seasonOnImage?: string | undefined
  winners: ReturnType<typeof matchWinnersOf>
}) {
  if (winners.wins === 0) {
    return null
  }

  const { all, list, top } = winners

  return (
    <Card aria-labelledby="matchwinnaars" shareable={imageCredit(true, seasonOnImage, matches)} surface="default">
      <Heading anchor id="matchwinnaars" level={2}>
        Matchwinnaars
      </Heading>
      <Text>{matchWinnerExplanation}</Text>
      {top.length === 0 ? (
        <Text>{noMatchWinnerSentence(winners, { allSeasons, seasonOnImage })}</Text>
      ) : (
        <TopScorersTable
          caption={`De top ${shortListPlaces} van de spelers die de meeste zeges van sc Heerenveen beslisten, in ${competitionWords(
            competition,
            matches.map((match) => match.competition),
          )}`}
          figure={decidedColumn}
          rows={countRows(top)}
        />
      )}
      <DataLine missing={matchWinnersSentences(winners)} />
      {allSeasons && top.length > 0 && (
        <ListLink competition={competition} path={allMatchWinnersPath}>
          {all.length === 1 ? 'De matchwinnaar' : `Alle ${formatNumber(all.length)} matchwinnaars`}
        </ListLink>
      )}
      {!allSeasons && list.length > 0 && (
        <Disclosure summary="Toon de wedstrijden">
          <List aria-label="De zeges die de spelers in de tabel beslisten, de nieuwste eerst" lines role="list">
            {list.map((win) => {
              const { match } = win
              const id = matchKey(match.season, match.competition, match.round)

              return (
                <List.Item key={`${match.date}-${id}`}>
                  <ShortMatch
                    goalsAgainst={match.goalsAgainst}
                    goalsFor={match.goalsFor}
                    home={match.home}
                    href={reportHrefs.get(id)}
                    opponent={match.opponent}
                  />
                  <WinMeta win={win} />
                </List.Item>
              )
            })}
          </List>
          {list.some(({ penalty }) => penalty) ? <Text appearance="meta">str.: strafschop</Text> : null}
        </Disclosure>
      )}
    </Card>
  )
}

/**
 * The sentences of the data line: of how many wins by one goal we don't know whether there was
 * a match winner, and in how many an own goal of the opponent decided, which is no player's.
 */
export function matchWinnersSentences({ close, followed, ownGoals }: ReturnType<typeof matchWinnersOf>) {
  const unknown = close - followed

  return [
    unknown > 0 &&
      `Van ${close === 1 ? 'de enige zege' : `${formatNumber(unknown)} van de ${formatNumber(close)} zeges`} met één doelpunt verschil weten we niet of er een matchwinnaar was.`,
    ownGoals > 0 &&
      `Bij ${ownGoals === 1 ? '1 zege' : `${formatNumber(ownGoals)} zeges`} was een eigen doelpunt van de tegenstander beslissend.`,
  ]
}

/**
 * The sentence in place of the table when no player of ours is a match winner. It says that no
 * win had one only when we can follow every win by one goal; otherwise it says that we don't
 * know one. A season that is over is named (`seasonOnImage`).
 */
export function noMatchWinnerSentence(
  { close, followed }: ReturnType<typeof matchWinnersOf>,
  { allSeasons = false, seasonOnImage }: { allSeasons?: boolean; seasonOnImage?: string | undefined } = {},
) {
  const known = followed === close

  if (allSeasons) {
    return known ? 'Geen zege had een matchwinnaar.' : 'Van geen enkele zege kennen we de matchwinnaar.'
  }
  if (seasonOnImage === undefined) {
    return known
      ? 'Dit seizoen had nog geen zege een matchwinnaar.'
      : 'Van dit seizoen kennen we nog geen matchwinnaar.'
  }

  return known
    ? `In ${seasonOnImage} had geen zege een matchwinnaar.`
    : `Van ${seasonOnImage} kennen we geen matchwinnaar.`
}

/**
 * The second line of a win: the day without a weekday and with its year, the player and the
 * goal, such as "82’ str.". A goal without a minute has no minute, and "str." when it was a
 * penalty. A screen reader hears the goal in words: "minuut 82, strafschop".
 */
function WinMeta({ win: { match, minute, penalty, scorer, stoppage } }: { win: DecidedWin }) {
  const added = stoppage === null || stoppage === 0 ? undefined : stoppage
  const spoken = [
    minute === null ? undefined : `minuut ${minute}${added === undefined ? '' : ` plus ${added}`}`,
    penalty ? 'strafschop' : undefined,
  ].filter((words) => words !== undefined)
  const goal = (
    <>
      <Text aria-hidden="true" as="span">
        {minute === null ? null : `${minute}${added === undefined ? '' : `+${added}`}’`}
        {minute !== null && penalty ? ' ' : null}
        {penalty ? 'str.' : null}
      </Text>
      <Text as="span" className="hf-visually-hidden">
        {spoken.join(', ')}
      </Text>
    </>
  )

  return (
    <MetaLine
      parts={[
        <Time dateTime={match.date}>{formatShortDay(match.date)}</Time>,
        <PlayerName givenName={scorer.givenName} href={scorer.href} surname={scorer.surname} />,
        ...(spoken.length === 0 ? [] : [goal]),
      ]}
    />
  )
}
