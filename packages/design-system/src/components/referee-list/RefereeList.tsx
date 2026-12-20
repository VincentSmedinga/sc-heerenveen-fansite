import { formatNumber } from '../../number'
import { Flag } from '../flag/Flag'
import { MatchIcon } from '../match-icon/MatchIcon'
import { countryName, flagAddress, isCodeOnly } from '../player-name/flags'
import { PlayerName } from '../player-name/PlayerName'
import { type TableColumn, tableLegend } from '../table-columns'
import { Text } from '../text/Text'
import { Time } from '../time/Time'
import { RefereeRow } from './RefereeRow'

/** A match under the referee, as a line of the list that opens under their name. */
export type RefereeListMatch = {
  /** The competition as it is shown, such as `UEFA Cup`. */
  competition: string
  /** The day in a form a machine reads, such as `2026-10-24`. */
  date: string
  /** The day as it is shown, written by the page, such as `24 okt 2009`. */
  dateText: string
  /** The goals of the opponent. */
  goalsAgainst: number
  /** The goals of sc Heerenveen. */
  goalsFor: number
  /** Whether sc Heerenveen played at home: the order of the clubs and of the result. */
  home: boolean
  /** The address of the page of the match, when it has one: the line is then a link. */
  href?: string | undefined
  /** What tells the match from the others: the key of the line. */
  id: number | string
  /** The club sc Heerenveen played, as plain text. */
  opponent: string
  /** The penalties scored by the opponent after a shoot-out, with `penaltiesFor`. */
  penaltiesAgainst?: number | undefined
  /** The penalties scored by sc Heerenveen after a shoot-out. */
  penaltiesFor?: number | undefined
}

export type RefereeListProps = {
  /** The referees in the order of the list. */
  referees: RefereeListReferee[]
}

export type RefereeListReferee = {
  /**
   * The country of the referee as a code of two letters (`AT`). The flag before the name is
   * decoration, and a screen reader hears the Dutch name of the country before the name.
   * `null`, or a code that is not a country, leaves an empty place, so the names line up.
   */
  country: null | string
  /** The given name, in the normal weight. Leave it out when it is not known. */
  givenName?: string | undefined
  /** What tells the referee from the others: the key of the row. */
  id: number | string
  /** The matches under this referee, the newest first. Their number stands in the row. */
  matches: RefereeListMatch[]
  /** The surname, with its prefix, in the stronger weight. */
  surname: string
  /** The years of those matches, such as `2004–2012`, behind the name. */
  years: string
}

/** The column of the figure of each row, which the legend under the list explains. */
const matchesColumn: TableColumn = { icon: 'played', name: 'wedstrijden' }

/** The empty place of an unknown country, a code frame or the flag, all of one size. */
const flagOf = (country: null | string) => {
  const address = country === null ? undefined : flagAddress(country)

  if (address !== undefined) {
    return <Flag address={address} />
  }

  return country !== null && isCodeOnly(country) ? <Flag code={country} /> : <Flag />
}

const Score = ({ match }: { match: RefereeListMatch }) => {
  const { goalsAgainst, goalsFor, home, penaltiesAgainst, penaltiesFor } = match
  const [first, second] = home ? [goalsFor, goalsAgainst] : [goalsAgainst, goalsFor]
  const shootOut = penaltiesFor !== undefined && penaltiesAgainst !== undefined
  const [firstPenalties, secondPenalties] = home ? [penaltiesFor, penaltiesAgainst] : [penaltiesAgainst, penaltiesFor]

  return (
    <span className="hf-referee-list-score">
      <span aria-hidden="true">{`${first}–${second}`}</span>
      <span className="hf-visually-hidden">{`${first} tegen ${second}`}</span>
      {shootOut ? (
        <>
          {' '}
          <span aria-hidden="true">{`(${firstPenalties}–${secondPenalties} n.s.)`}</span>
          <span className="hf-visually-hidden">{`, na strafschoppen ${firstPenalties} tegen ${secondPenalties}`}</span>
        </>
      ) : null}
    </span>
  )
}

const MatchLine = ({ match }: { match: RefereeListMatch }) => {
  const { competition, date, dateText, home, href, opponent } = match
  const clubs = home ? `sc Heerenveen – ${opponent}` : `${opponent} – sc Heerenveen`
  const line = (
    <>
      <span className="hf-referee-list-match-text">
        <span className="hf-referee-list-clubs">{clubs}</span>{' '}
        <span className="hf-meta hf-referee-list-match-meta">
          <Time dateTime={date}>{dateText}</Time>
          <span aria-hidden="true">{'\u00a0· '}</span>
          <span className="hf-visually-hidden">, </span>
          {competition}
        </span>
      </span>{' '}
      <Score match={match} />
    </>
  )

  return href === undefined ? (
    <span className="hf-referee-list-match">{line}</span>
  ) : (
    <a className="hf-referee-list-match hf-referee-list-match-link" href={href}>
      {line}
    </a>
  )
}

/**
 * A list of referees, each with a flag, a name, the years and the number of their matches, and
 * an arrow that opens those matches. It is a list and not a table: there is one figure for each
 * referee, so there is nothing to compare over columns. Without JavaScript there is no arrow
 * and every match is shown. The names are no links; a referee has no page. Under the list
 * stands what the icon over the figures means. referee-list.css gives the look.
 */
export const RefereeList = ({ referees }: RefereeListProps) => (
  <div className="hf-referee-list">
    <div className="hf-referee-list-head">
      <span />
      <span>Scheidsrechter</span>
      <span className="hf-referee-list-count">
        <MatchIcon name={matchesColumn.icon} />
        <span className="hf-visually-hidden">{matchesColumn.name}</span>
      </span>
      <span />
    </div>
    <ul className="hf-referee-list-rows" role="list">
      {referees.map(({ country, givenName, id, matches, surname, years }) => {
        const name = [givenName, surname].filter(Boolean).join(' ')
        const land = country === null ? undefined : countryName(country)

        return (
          <RefereeRow
            key={id}
            label={`Wedstrijden van ${name}`}
            panel={matches.map((match) => (
              <li key={match.id}>
                <MatchLine match={match} />
              </li>
            ))}
            row={
              <>
                {flagOf(country)}
                <span className="hf-referee-list-name">
                  {land === undefined ? null : <span className="hf-visually-hidden">{`${land}, `}</span>}
                  <PlayerName givenName={givenName} lineBehind surname={surname}>
                    {years}
                  </PlayerName>
                </span>
                <span className="hf-referee-list-count">
                  {formatNumber(matches.length)}
                  <span className="hf-visually-hidden">{matches.length === 1 ? ' wedstrijd' : ' wedstrijden'}</span>
                </span>
              </>
            }
          />
        )
      })}
    </ul>
    <Text appearance="meta">{tableLegend([matchesColumn])}</Text>
  </div>
)
