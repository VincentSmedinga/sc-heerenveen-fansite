import type { ComponentPropsWithoutRef } from 'react'

import { homeFirst } from '../../score'
import { classNames } from '../classNames'
import { type Outcome, outcomeOf } from '../outcome'

export type ShortMatchProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> &
  ShortMatchShootOut & {
    /** A short match has no children: everything it shows comes from the props below. */
    children?: never
    /**
     * Whether the match went to extra time. It says "n.v." after the result, and a screen
     * reader
     * hears "na verlenging". After a shoot-out the eye only gets "n.s.", as in `Match`.
     */
    extraTime?: boolean | undefined
    /** The goals of the opponent. */
    goalsAgainst: number
    /** The goals of the club the line is about: sc Heerenveen, or another one. */
    goalsFor: number
    /**
     * Whether the club the line is about played at home, which is the order of the clubs: it
     * says `thuis` or `uit` after the opponent and decides whose goals come first. `neutral`
     * says the stadium.
     */
    home: boolean
    /**
     * The address of the page of this match, when it has one. The whole line is then the link.
     * Leave it out for a match without a page, which is plain text.
     */
    href?: string | undefined
    /**
     * Words that only a screen reader gets at the end of the line, inside the link, such as
     * "1.000e wedstrijd", for a line that says too little on its own about where it goes.
     */
    linkContext?: string | undefined
    /**
     * Whether the match was played on neutral ground, such as a cup final. It says the
     * `stadium` between brackets after the opponent instead of `thuis` or `uit`, or nothing
     * when we don't know it. The order of the result stays that of `home`, the order of the
     * clubs in the source.
     */
    neutral?: boolean | undefined
    /** The club it played, as plain text, such as `Ajax`. */
    opponent: string
    /**
     * The stadium of the match, by its name on the day, such as `De Kuip`. It is only said
     * for a match on neutral ground.
     */
    stadium?: null | string | undefined
  }

/** The shoot-out of a cup match that was level after extra time: both scores, or none. */
export type ShortMatchShootOut =
  | {
      /** The penalties scored by the opponent. */
      penaltiesAgainst: number
      /** The penalties scored by the club of the line. */
      penaltiesFor: number
    }
  | { penaltiesAgainst?: never; penaltiesFor?: never }

/**
 * What stands after the opponent in a short line of a match: ` thuis` or ` uit`, and on neutral
 * ground the stadium between brackets, or nothing when we don't know it. For a line that is
 * written as plain text, such as a label.
 */
export function shortMatchPlace({
  home,
  neutral = false,
  stadium,
}: {
  home: boolean
  neutral?: boolean | undefined
  stadium?: null | string | undefined
}) {
  if (!neutral) {
    return home ? ' thuis' : ' uit'
  }

  return stadium ? ` (${stadium})` : ''
}

/** What a screen reader hears after the result, since the colour is not heard. */
const outcomeWords: Record<Outcome, string> = { draw: 'gelijkgespeeld', loss: 'verloren', win: 'gewonnen' }

/**
 * A played match of sc Heerenveen 1 in one short line, such as `Excelsior thuis 2–0` or
 * `Ajax uit 4–4`, or `FC Twente (De Kuip) 1–0` after a match on neutral ground, for a place
 * that has no room for the whole line of a `Match`: a cell of a table, or a line in a list that
 * is about something else. It says the opponent, whether we played at home or away (on neutral
 * ground the stadium), and the result. short-match.css gives it its look.
 *
 * The result is in the order of the clubs, the home club first, as in `Match`: for a match away
 * the goals of the opponent come first. It has the colour of the outcome for the club of the
 * line, green for a win, red for a loss and neutral for a draw, and is bold. A screen reader
 * hears the opponent and `thuis`, `uit` or the stadium, then the result as "2 tegen 0", and
 * then the outcome in words, so the colour is never the only sign.
 *
 * Where the page is about another club, as under a row of `FormTable`, the line is told for
 * that club: `goalsFor`, `home`, the colour and the words of the outcome are then its, and
 * `opponent` is the club it played.
 *
 * After a shoot-out (`penaltiesFor` and `penaltiesAgainst`) the outcome and the colour follow
 * the penalties, as in `Match`: the line shows the score after extra time and then the
 * penalties, such as "(4–5 n.s.)", so the colour is not the only sign of who won. A screen
 * reader hears the penalties in words. Without a shoot-out they follow the goals.
 *
 * After extra time (`extraTime`) the result says "n.v.", such as "3–2 n.v.", and a screen
 * reader hears "na verlenging".
 *
 * With `href` the whole line is the link to the page of the match, with the colour of a link on
 * the opponent and the result in the colour of the outcome, as the link of a `Match`.
 */
export const ShortMatch = ({
  className,
  extraTime = false,
  goalsAgainst,
  goalsFor,
  home,
  href,
  linkContext,
  neutral = false,
  opponent,
  penaltiesAgainst,
  penaltiesFor,
  stadium,
  ...props
}: ShortMatchProps) => {
  const shootOut = penaltiesFor !== undefined && penaltiesAgainst !== undefined
  const outcome = shootOut ? outcomeOf(penaltiesFor, penaltiesAgainst) : outcomeOf(goalsFor, goalsAgainst)
  const [first, second] = homeFirst(home, goalsFor, goalsAgainst)
  const [firstPenalties, secondPenalties] = homeFirst(home, penaltiesFor, penaltiesAgainst)
  const line = (
    <>
      {`${opponent}${shortMatchPlace({ home, neutral, stadium })}`}{' '}
      <span className={classNames('hf-short-match-result', `hf-short-match-${outcome}`)}>
        <span aria-hidden="true">{`${first}–${second}`}</span>
        <span className="hf-visually-hidden">
          {`, ${first} tegen ${second}`}
          {extraTime ? ', na verlenging' : ''}
          {shootOut ? `, na strafschoppen ${firstPenalties} tegen ${secondPenalties}` : ''}
          {`, ${outcomeWords[outcome]}`}
        </span>
      </span>
      {extraTime && !shootOut ? (
        <span aria-hidden="true" className={classNames('hf-short-match-extra-time', `hf-short-match-${outcome}`)}>
          {'\u00a0'}
          <abbr title="Na verlenging">n.v.</abbr>
        </span>
      ) : null}
      {shootOut ? (
        <>
          {' '}
          <span aria-hidden="true" className={classNames('hf-short-match-shoot-out', `hf-short-match-${outcome}`)}>
            ({`${firstPenalties}–${secondPenalties}`}
            {'\u00a0'}
            <abbr title="Na strafschoppen">n.s.</abbr>)
          </span>
        </>
      ) : null}
      {linkContext === undefined ? null : <span className="hf-visually-hidden">{`, ${linkContext}`}</span>}
    </>
  )

  return (
    <span {...props} className={classNames('hf-short-match', className)}>
      {href === undefined ? (
        line
      ) : (
        <a className="hf-short-match-link" href={href}>
          {line}
        </a>
      )}
    </span>
  )
}
