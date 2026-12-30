import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  Heading,
  ShowAll,
  type TableColumn,
  Text,
  TopScorersTable,
  type TopScorersTableRow,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { countRows, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine } from './DataLine'
import { ListLink } from './ListPage'
import { matchWinnerRowsOf, type matchWinnersOf } from './match-winners'
import { imageCredit } from './MatchViews'
import { allMatchWinnersPath } from './season-page'
import { amountOf, restSentence } from './top-places'

/** The column of the table: a ball, as for the goals, and the words of what it counts. */
export const decidedColumn = { icon: 'goal', name: 'zeges beslist' } as const satisfies TableColumn

/** What a match winner is, on the card and on the list page. */
export const matchWinnerExplanation =
  'De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd.'

/**
 * The card Matchwinnaars of the theme page Doelpunten of Spelers: the players who decided the
 * most wins (see `matchWinnersOf`), placed as the other short lists do, under a sentence that
 * says what a match winner is. Under the table stand, when it happened, how many wins by one
 * goal we can't follow and in how many an own goal of the opponent decided. The card of a
 * season has every match winner, the top five at once and the others behind a button (#2647);
 * when the players on the first place are too many for a top five, only the sentence about
 * them and the button show. Every player
 * has a row of their own that opens to the wins they decided, the newest first: the day, the
 * competition, the match, which is a link where it has a page, and the goal. The card of all
 * seasons (`allSeasons`) has the top five in shared rows that do not open: it ends with a link
 * to the page that has every player with their wins, always when it shows a player, because
 * the wins are only there.
 *
 * A season without a win has no card. A season without a match winner of ours says so in one
 * sentence (`noMatchWinnerSentence`). The card is white, unless `surface` says otherwise.
 */
export function MatchWinnersCard({
  allSeasons = false,
  competition,
  matches,
  recordHrefs,
  seasonOnImage,
  surface = 'default',
  winners,
}: {
  /** The card of all seasons, which leads to the list page. */
  allSeasons?: boolean
  competition: CompetitionChoice
  matches: readonly Pick<PublicMatch, 'competition' | 'dataSource'>[]
  recordHrefs: ReadonlyMap<string, string>
  /** The season that the image of a season that is over says it is about. */
  seasonOnImage?: string | undefined
  /** The surface of the card: white, unless it stands among white cards and is not. */
  surface?: 'default' | 'soft'
  winners: ReturnType<typeof matchWinnersOf>
}) {
  if (winners.wins === 0) {
    return null
  }

  const { all, top, winsOf } = winners
  const { left, shown } = top
  // Whether a player decided a win: in the table, or in the sentence.
  const named = all.length > 0
  // The players a top five leaves out as a group. The card of all seasons says it under its
  // table; the card of a season only while its button is closed (#2647).
  const rest =
    left[0] === undefined
      ? undefined
      : restSentence({
          after: shown.length > 0,
          amount: amountOf(left[0].times, 'beslissende zege', 'beslissende zeges'),
          count: left.length,
        })

  const theWins = `de meeste zeges van sc Heerenveen beslisten, in ${competitionWords(
    competition,
    matches.map((match) => match.competition),
  )}`

  return (
    <Card aria-labelledby="matchwinnaars" shareable={imageCredit(true, seasonOnImage, matches)} surface={surface}>
      <Heading anchor id="matchwinnaars" level={2}>
        Matchwinnaars
      </Heading>
      <Text appearance="meta">{matchWinnerExplanation}</Text>
      {!named ? (
        <Text>{noMatchWinnerSentence(winners, { allSeasons, seasonOnImage })}</Text>
      ) : allSeasons ? (
        shown.length === 0 ? null : (
          <TopScorersTable
            caption={`De top ${shortListPlaces} van de spelers die ${theWins}`}
            figure={decidedColumn}
            rows={countRows(shown)}
          />
        )
      ) : (
        <ShowAll
          closedNote={rest}
          moreLabel={`Toon alle ${formatNumber(all.length)} matchwinnaars`}
          shown={shown.length}
          total={all.length}
        >
          <TopScorersTable
            caption={`De spelers die ${theWins}`}
            figure={decidedColumn}
            rows={oneEach(matchWinnerRowsOf({ all, winsOf }, new Map(), recordHrefs))}
            shownRows={shown.length}
          />
        </ShowAll>
      )}
      {allSeasons && rest !== undefined ? <Text>{rest}</Text> : null}
      <DataLine missing={matchWinnersSentences(winners)} />
      {allSeasons && named && (
        <ListLink competition={competition} path={allMatchWinnersPath}>
          {all.length === 1 ? 'De matchwinnaar' : `Alle ${formatNumber(all.length)} matchwinnaars`}
        </ListLink>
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

/** A row for each player, because a row that players share can't open. Each keeps the place. */
const oneEach = (rows: readonly TopScorersTableRow[]): TopScorersTableRow[] =>
  rows.flatMap((row) => row.players.map((player) => ({ ...row, players: [player] })))
