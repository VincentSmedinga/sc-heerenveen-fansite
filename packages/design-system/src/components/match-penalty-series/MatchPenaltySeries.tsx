import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { MatchIcon } from '../match-icon/MatchIcon'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { PlayerName } from '../player-name/PlayerName'
import { TableScroll } from '../table-scroll/TableScroll'
import { type MatchPenaltyResult, penaltySeriesFigures } from './penalty-series'

export type { MatchPenaltyResult } from './penalty-series'

/** A kick of the shoot-out. */
export type MatchPenaltyKick = {
  /** The player who took it. Leave it out when the player is not known. */
  player?: MatchPlayerName | undefined
  /** `scored` is in the goal, `missed` is past it and `saved` is stopped by the keeper. */
  result: MatchPenaltyResult
}

/** A round of the shoot-out: the kick of each team. A team that did not kick has none. */
export type MatchPenaltyRound = {
  /** The kick of sc Heerenveen. */
  ours?: MatchPenaltyKick | undefined
  /** The kick of the opponent. */
  theirs?: MatchPenaltyKick | undefined
}

export type MatchPenaltySeriesProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The level of the heading "Strafschoppenserie" in the structure of the page. */
  headingLevel: HeadingLevel
  /**
   * Whether sc Heerenveen is the home club. The home club comes first everywhere: in the two
   * rows, the columns of the table and the score.
   */
  home: boolean
  /** The name of the opponent, written out, such as `Testdorp FC`. */
  opponent: string
  /** The rounds in the order they were kicked, from the first. */
  rounds: readonly MatchPenaltyRound[]
}

/** The name of our own club, which a match always has on one side. */
const ourClub = 'sc Heerenveen'

/** After this round the deciding rounds begin: a team that is level kicks on, one by one. */
const regularRounds = 5

/** The word a screen reader hears before a kick, and the word the eye reads beside a miss. */
const resultWords: Record<MatchPenaltyResult, string> = { missed: 'Naast', saved: 'Gestopt', scored: 'Raak' }

const Kick = ({ kick }: { kick: MatchPenaltyKick | undefined }) =>
  kick === undefined ? (
    <span className="hf-visually-hidden">Geen schot</span>
  ) : (
    <>
      <MatchIcon name={kick.result === 'scored' ? 'goal' : 'penaltyMissed'} size="large" />
      <span className="hf-visually-hidden">{resultWords[kick.result]}: </span>
      {kick.player === undefined ? (
        <span className="hf-match-penalty-unknown">Speler onbekend</span>
      ) : (
        <PlayerName givenName={kick.player.givenName} href={kick.player.href} surname={kick.player.surname} />
      )}
      {kick.result === 'scored' ? null : (
        <span aria-hidden="true" className="hf-meta hf-match-penalty-word">
          {' '}
          ({resultWords[kick.result].toLowerCase()})
        </span>
      )}
    </>
  )

/** The kicks of one team as a row of chips, with a gap before the deciding rounds. */
const KickRow = ({ kicks }: { kicks: (MatchPenaltyKick | undefined)[] }) => (
  <span className="hf-match-penalty-kicks">
    {kicks.map((kick, index) =>
      kick === undefined ? null : (
        <span
          className={classNames('hf-match-penalty-kick', index === regularRounds && 'hf-match-penalty-deciding')}
          key={index}
        >
          <MatchIcon name={kick.result === 'scored' ? 'goal' : 'penaltyMissed'} size="large" />
        </span>
      ),
    )}
  </span>
)

const Team = ({ goals, kicks, name }: { goals: number; kicks: (MatchPenaltyKick | undefined)[]; name: string }) => (
  <div className="hf-match-penalty-team">
    <span className="hf-match-penalty-name">{name}</span>
    <span className="hf-match-penalty-total">
      <span className="hf-visually-hidden">{name}: </span>
      {goals}
    </span>
    <KickRow kicks={kicks} />
  </div>
)

/** A value of ours and one of theirs in the order of the clubs, the home club first. */
const inClubOrder = <Value,>(home: boolean, ours: Value, theirs: Value): [Value, Value] =>
  home ? [ours, theirs] : [theirs, ours]

/**
 * The penalty shoot-out of a match, twice: as a row of kicks for each team with the total, and
 * as a table with a line for each round, the kickers of both teams and the score after the
 * round. The row is the quick look and is hidden from a screen reader, except for the totals,
 * whose hidden text names the team. The table is what a screen reader reads: its caption says
 * the final score, and every cell starts with "Raak:", "Naast:" or "Gestopt:". A kick that did
 * not score also has the word in small letters beside the player, so the cross through the
 * ring is never the only sign. A kick without a known player says "Speler onbekend". The
 * deciding rounds, after the fifth, stand a little apart in the row. The home club comes first,
 * in the rows, the columns and the score, as in every score of a match (`home`). The component
 * has its own heading and no card around it: put it in a `Card`. match-penalty-series.css gives
 * it its look.
 */
export const MatchPenaltySeries = ({
  className,
  headingLevel,
  home,
  opponent,
  rounds,
  ...props
}: MatchPenaltySeriesProps) => {
  const { ours, rounds: figures, theirs } = penaltySeriesFigures(rounds)
  const [first, second] = inClubOrder(
    home,
    { goals: ours, name: ourClub, side: 'ours' as const },
    { goals: theirs, name: opponent, side: 'theirs' as const },
  )
  const title = `Strafschoppenserie, stand ${first.goals}–${second.goals}`

  return (
    <div {...props} className={classNames('hf-match-penalty-series', className)}>
      <Heading level={headingLevel}>Strafschoppenserie</Heading>
      <div className="hf-match-penalty-teams">
        {[first, second].map(({ goals, name, side }) => (
          <Team goals={goals} key={side} kicks={rounds.map((round) => round[side])} name={name} />
        ))}
      </div>
      <TableScroll className="hf-match-penalty-scroll" label={title}>
        <table className="hf-match-penalty-table">
          <caption className="hf-visually-hidden">{title}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span aria-hidden="true">Nr.</span>
                <span className="hf-visually-hidden">Ronde</span>
              </th>
              <th scope="col">{first.name}</th>
              <th scope="col">{second.name}</th>
              <th scope="col">Stand</th>
            </tr>
          </thead>
          <tbody>
            {figures.map(({ number, round, standing }) => {
              const [firstGoals, secondGoals] = inClubOrder(home, ...standing)

              return (
                <tr key={number}>
                  <th scope="row">{number}</th>
                  <td>
                    <Kick kick={round[first.side]} />
                  </td>
                  <td>
                    <Kick kick={round[second.side]} />
                  </td>
                  <td className="hf-match-penalty-standing">
                    <span aria-hidden="true">
                      {firstGoals}–{secondGoals}
                    </span>
                    <span className="hf-visually-hidden">
                      {firstGoals} tegen {secondGoals}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </TableScroll>
    </div>
  )
}
