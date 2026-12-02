import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  Disclosure,
  Heading,
  Link,
  List,
  PlayerName,
  type TableColumn,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { countRows, matchKey, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine } from './DataLine'
import { type matchWinnersOf } from './match-winners'
import { imageCredit } from './MatchViews'

/** The column of the table: a ball, as for the goals, and the words of what it counts. */
const decidedColumn = { icon: 'goal', name: 'zeges beslist' } as const satisfies TableColumn

/** The minute of a goal in words: `67e minuut` or `90e minuut plus 3`. */
const minuteWords = (minute: number, stoppage: null | number) =>
  `${minute}e minuut${stoppage === null || stoppage === 0 ? '' : ` plus ${stoppage}`}`

/**
 * The card Matchwinnaars of the theme page Doelpunten of Spelers: the first five places of the
 * players who decided the most wins (see `matchWinnersOf`), placed as the other short lists do.
 * Under the table stand how many wins it is based on and, when it happened, in how many an
 * own goal of the opponent decided. A closed block lists the wins of the players in the table:
 * the minute, the player and the match, which is a link where the match has a page.
 *
 * A season without a win has no card. A season in which we know no goal that decided a win says
 * so in one sentence, with the season in it when it is over (`seasonOnImage`). The card is
 * white, in the wide column, and with `withSeason` (all seasons) each win says its season.
 */
export function MatchWinnersCard({
  competition,
  matches,
  reportHrefs,
  seasonOnImage,
  winners,
  withSeason = false,
}: {
  competition: CompetitionChoice
  matches: readonly Pick<PublicMatch, 'competition' | 'dataSource'>[]
  reportHrefs: ReadonlyMap<string, string>
  /** The season that the image of a season that is over says it is about. */
  seasonOnImage?: string | undefined
  winners: ReturnType<typeof matchWinnersOf>
  withSeason?: boolean
}) {
  if (winners.wins === 0) {
    return null
  }

  const { list, top } = winners
  const nobody = withSeason
    ? 'Van geen enkele zege kennen we het beslissende doelpunt.'
    : seasonOnImage === undefined
      ? 'Van dit seizoen kennen we nog geen beslissend doelpunt.'
      : `Van ${seasonOnImage} kennen we geen beslissend doelpunt.`

  return (
    <Card aria-labelledby="matchwinnaars" shareable={imageCredit(true, seasonOnImage, matches)} surface="default">
      <Heading anchor id="matchwinnaars" level={2}>
        Matchwinnaars
      </Heading>
      {top.length === 0 ? (
        <Text>{nobody}</Text>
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
      <DataLine missing={sentencesOf(winners)} />
      {list.length > 0 && (
        <Disclosure summary="Toon de wedstrijden">
          <List role="list">
            {list.map(({ id, match, minute, scorer, stoppage }) => {
              const href = reportHrefs.get(matchKey(match.season, match.competition, match.round))
              const label = `${match.home ? 'Thuis tegen' : 'Uit tegen'} ${match.opponent}`

              return (
                <List.Item key={`${id}-${match.date}-${match.round}-${match.competition}`}>
                  <PlayerName givenName={scorer.givenName} href={scorer.href} surname={scorer.surname} />
                  <Text appearance="meta">
                    {`${minuteWords(minute, stoppage)} · `}
                    {href === undefined ? label : <Link href={href}>{label}</Link>}
                    {`, ${match.competition}`}
                    {withSeason && `, seizoen ${match.season}`}
                  </Text>
                </List.Item>
              )
            })}
          </List>
        </Disclosure>
      )}
    </Card>
  )
}

/**
 * The sentences of the data line: how many wins the list is based on, when not all of them,
 * and in how many an own goal of the opponent decided, which is no player's.
 */
function sentencesOf({ ownGoals, players, wins }: ReturnType<typeof matchWinnersOf>) {
  return [
    players < wins && `Gebaseerd op ${formatNumber(players)} van ${formatNumber(wins)} zeges.`,
    ownGoals > 0 &&
      `Bij ${ownGoals === 1 ? '1 zege' : `${formatNumber(ownGoals)} zeges`} was een eigen doelpunt van de tegenstander beslissend.`,
  ]
}
