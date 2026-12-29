import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

import { homeFirst } from '../../score'
import { classNames } from '../classNames'
import { DescriptionList } from '../description-list/DescriptionList'
import { Dot, dotted } from '../dot-line/DotLine'
import { Link } from '../link/Link'
import { type Outcome, outcomeOf } from '../outcome'

/** The name of our own club, which a match always has on one side. */
const ourClub = 'sc Heerenveen'

/** One fact of the match, such as the competition or the stadium. */
export type MatchHeaderFact = {
  /** What the fact is, such as `Stadion`. */
  label: string
  /** The fact, as plain text or a `Time`. */
  value: ReactNode
}

export type MatchHeaderProps = MatchHeaderBase & {
  /** The score after 90 minutes of a match with extra time. Both numbers, or none. */
  afterNinetyAgainst?: number | undefined
  afterNinetyFor?: number | undefined
  /** Whether the match went to extra time. The result is the one after extra time. */
  extraTime?: boolean | undefined
  /** The shoot-out of a match that was level after extra time. Both numbers, or none. */
  penaltiesAgainst?: number | undefined
  penaltiesFor?: number | undefined
  /**
   * Where a match stands that has no result yet. `live` is a match that is being played: the
   * goals are the stand so far, and the pill says "Live" in place of an outcome. `upcoming` is
   * a match that has not begun: no stand, a dash, and the pill says "Nog niet begonnen", or the
   * words of `pill`. Leave it out for a match that was played.
   */
  phase?: 'live' | 'upcoming' | undefined
  /**
   * The words in the pill of a match that has not begun, in place of "Nog niet begonnen": the
   * page of the Voorbeschouwing says so. Only `upcoming` uses it.
   */
  pill?: string | undefined
  /**
   * The goals of the opponent, under its name, in the order of the clock. Leave it out and
   * nothing stands there. An own goal of sc Heerenveen is in this list.
   */
  scorersAgainst?: MatchHeaderScorer[] | undefined
  /**
   * The goals of sc Heerenveen, under its name, in the order of the clock. An own goal of the
   * opponent is in this list.
   */
  scorersFor?: MatchHeaderScorer[] | undefined
}

/** A goal in the list of scorers under a club. */
export type MatchHeaderScorer = {
  /**
   * The page of the player when he has one. The name is then a link; the minute and the marks
   * stay outside it.
   */
  href?: string | undefined
  /**
   * The minute on the clock: 45 for "45+2". Empty when nobody knows it: the list then has the
   * name alone.
   */
  minute: null | number
  /**
   * Whether it was an own goal. List it under the club that gets the goal, not under the club
   * of the player: it is then written with "e.d." behind the name.
   */
  ownGoal?: boolean | undefined
  /** Whether it was scored from the penalty spot. It is then written with "str." behind. */
  penalty?: boolean | undefined
  /** The whole name of the scorer, such as `Thom van Bergen`. */
  player: string
  /** The minutes of added time after `minute`: 2 for "45+2". Leave it out in regular time. */
  stoppageMinutes?: null | number | undefined
}

type MatchHeaderBase = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The facts under the result, in the order they are shown. Leave out a fact that is not
   * known. Without facts, nothing stands under the result.
   */
  facts?: MatchHeaderFact[] | undefined
  /** The goals of the opponent, also when sc Heerenveen plays away. */
  goalsAgainst: number
  /** The goals of sc Heerenveen. */
  goalsFor: number
  /** Whether sc Heerenveen plays at home. The home club is named first. */
  home: boolean
  /**
   * A small centred line above the result, such as "za 12 dec 2026 · Eredivisie, speelronde
   * 16", for a match that is still to be played or running with the time of the kick-off. A
   * screen reader hears it before the clubs. Plain text or a `Time`.
   */
  meta?: ReactNode
  /** The club sc Heerenveen played, as plain text. */
  opponent: string
  /**
   * The page of that club. The name of the opponent is then a link; the name of
   * sc Heerenveen stays plain text. Leave it out for a club without a page.
   */
  opponentHref?: string | undefined
}

/** The two numbers from the home club's side, with a dash or in words. */
const sides = (home: boolean, ours: number, theirs: number, dash: string) => homeFirst(home, ours, theirs).join(dash)

const outcomeWords: Record<Outcome, string> = { draw: 'Gelijkspel', loss: 'Verloren', win: 'Gewonnen' }

const addedTime = (scorer: MatchHeaderScorer) => scorer.stoppageMinutes ?? null

/**
 * One goal under a club, in the order of the goal line of a `Match`: the minute, the name and
 * then "e.d." or "str.". A screen reader hears the same order in full. A goal whose minute is
 * not known has the name alone. A non-breaking space keeps the minute with the name.
 */
function Scorer({ scorer }: { scorer: MatchHeaderScorer }) {
  const added = addedTime(scorer)

  return (
    <span className="hf-match-header-scorer">
      {scorer.minute === null ? null : (
        <>
          <span className="hf-visually-hidden">
            minuut {scorer.minute}
            {added === null ? '' : ` plus ${added}`},{' '}
          </span>
          <span aria-hidden="true">
            {scorer.minute}
            {added === null ? '' : `+${added}`}’{'\u00a0'}
          </span>
        </>
      )}
      {scorer.href === undefined ? scorer.player : <a href={scorer.href}>{scorer.player}</a>}
      {scorer.ownGoal === true ? (
        <>
          <span aria-hidden="true">
            {' '}
            <abbr title="eigen doelpunt">e.d.</abbr>
          </span>
          <span className="hf-visually-hidden">, eigen doelpunt</span>
        </>
      ) : null}
      {scorer.penalty === true ? (
        <>
          <span aria-hidden="true">
            {' '}
            <abbr title="strafschop">str.</abbr>
          </span>
          <span className="hf-visually-hidden">, strafschop</span>
        </>
      ) : null}
    </span>
  )
}

/**
 * The goals under a club: "12’ Hoekstra · 58’ Wiersma str.". The abbreviations are written out
 * for a screen reader, which hears "minuut 58, Wiersma, strafschop"; the eye gets the short
 * form. The dot is a `Dot`, so it goes where the line breaks; where each goal has a line of
 * its own there is none.
 */
function Scorers({ club, scorers }: { club: string; scorers: MatchHeaderScorer[] | undefined }) {
  if (scorers === undefined || scorers.length === 0) {
    return null
  }

  return (
    <p className="hf-meta hf-match-header-scorers">
      <span className="hf-visually-hidden">Doelpunten {club}: </span>
      {scorers.map((scorer, index) => (
        // One player can score twice in a minute, so the place in the list is the key.
        <Fragment key={index}>
          {index > 0 ? (
            <>
              <span className="hf-visually-hidden">;</span>
              <Dot className="hf-match-header-separator" />
            </>
          ) : null}
          <span className="hf-match-header-goal">
            <Scorer scorer={scorer} />
          </span>
        </Fragment>
      ))}
    </p>
  )
}

/**
 * The head of the page of a match: an optional small line with the day and the competition, the
 * two clubs with the result, the outcome in a pill, the scorers under each club, the way it
 * went on in words when there was extra time or a shoot-out, and, when given, the facts of the
 * match as a `DescriptionList`. The home club is first and the first number is its, as in a
 * `Match`. From 19 rem, a phone, the names stand left and right with the result large in the
 * middle, and below 40 rem the scorers are in a second row, each club on half of the width. On
 * a narrower place, as with large text, each club has its name and its goals on a line with its
 * scorers under it; where the longest word of the name leaves the goals no room there, they go
 * under the name. The result has the colour of the outcome for sc Heerenveen, from the
 * classes of match.css, and the pill says "Gewonnen", "Verloren" or "Gelijkspel", after the
 * shoot-out if there was one. A screen reader hears "3 tegen 0". The words under the result are
 * written out: "Na verlenging (na 90 minuten 1–1)" or "Na strafschoppen 5–4 (na verlenging
 * 1–1)". A match that is being played (`phase` is `live`) has the stand so far in no colour of
 * an outcome, and the pill says "Live"; a match that has not begun (`upcoming`) has dashes and
 * the pill says "Nog niet begonnen". The words are the sign, not the colour. The heading of the
 * page is not part of it: the page has the `h1`, and may keep it visually hidden, since the
 * names and the result are what the eye sees. match-header.css gives it its look.
 */
export const MatchHeader = ({
  afterNinetyAgainst,
  afterNinetyFor,
  className,
  extraTime,
  facts,
  goalsAgainst,
  goalsFor,
  home,
  meta,
  opponent,
  opponentHref,
  penaltiesAgainst,
  penaltiesFor,
  phase,
  pill,
  scorersAgainst,
  scorersFor,
  ...props
}: MatchHeaderProps) => {
  const unfinished = phase !== undefined
  const shootOut = !unfinished && penaltiesFor !== undefined && penaltiesAgainst !== undefined
  const afterNinety =
    !unfinished && extraTime === true && afterNinetyFor !== undefined && afterNinetyAgainst !== undefined
  // A shoot-out decides a level score, so the colour and the pill follow it. A match that has
  // no result yet has no outcome, so it has no colour of one either.
  const outcome = unfinished
    ? undefined
    : shootOut
      ? outcomeOf(penaltiesFor, penaltiesAgainst)
      : outcomeOf(goalsFor, goalsAgainst)
  const result = phase === 'upcoming' ? '–' : sides(home, goalsFor, goalsAgainst, '–')
  const how = unfinished
    ? undefined
    : shootOut
      ? `Na strafschoppen ${sides(home, penaltiesFor, penaltiesAgainst, '–')} (na ${extraTime === true ? 'verlenging' : '90 minuten'} ${result})`
      : extraTime === true
        ? `Na verlenging${afterNinety ? ` (na 90 minuten ${sides(home, afterNinetyFor, afterNinetyAgainst, '–')})` : ''}`
        : undefined
  const shownGoals = (goals: number) => (phase === 'upcoming' ? '–' : goals)
  const us = { goals: shownGoals(goalsFor), name: ourClub, ours: true, scorers: scorersFor }
  const them = { goals: shownGoals(goalsAgainst), name: opponent, ours: false, scorers: scorersAgainst }
  const clubs = homeFirst(home, us, them)

  return (
    <div {...props} className={classNames('hf-match-header', className)}>
      {meta === undefined || meta === null ? null : (
        <p className="hf-meta hf-match-header-line">{typeof meta === 'string' ? dotted(meta) : meta}</p>
      )}
      <div className="hf-match-header-board">
        {clubs.map((club, index) => (
          <div
            className={classNames(
              'hf-match-header-club',
              index === 0 ? 'hf-match-header-first' : 'hf-match-header-second',
            )}
            key={club.name}
          >
            <p className={classNames('hf-match-header-name hf-heading-3', club.ours && 'hf-match-own')}>
              {club.ours || opponentHref === undefined ? club.name : <Link href={opponentHref}>{club.name}</Link>}
            </p>
            <p
              aria-hidden="true"
              className={classNames(
                'hf-match-header-goals hf-heading-2',
                club.ours && outcome !== undefined && `hf-match-${outcome}`,
              )}
            >
              {club.goals}
            </p>
            <Scorers club={club.name} scorers={club.scorers} />
          </div>
        ))}
        <div className="hf-match-header-summary">
          <p
            aria-hidden="true"
            className={classNames('hf-match-header-result', outcome !== undefined && `hf-match-${outcome}`)}
          >
            {result}
          </p>
          {phase === 'upcoming' ? (
            <p className="hf-visually-hidden">Nog niet gespeeld: {clubs.map((club) => club.name).join(' tegen ')}</p>
          ) : (
            <p className="hf-visually-hidden">
              {phase === 'live' ? 'Tussenstand' : 'Eindstand'}: {sides(home, goalsFor, goalsAgainst, ' tegen ')}
            </p>
          )}
          {outcome === undefined ? (
            <p className={classNames('hf-match-header-outcome', phase === 'live' && 'hf-match-header-live')}>
              {phase === 'live' ? 'Live' : (pill ?? 'Nog niet begonnen')}
            </p>
          ) : (
            <p className={classNames('hf-match-header-outcome', `hf-match-${outcome}`)}>{outcomeWords[outcome]}</p>
          )}
          {how === undefined ? null : <p className="hf-meta hf-match-header-how">{how}</p>}
        </div>
      </div>
      {facts === undefined || facts.length === 0 ? null : (
        <DescriptionList>
          {facts.map((fact) => (
            <DescriptionList.Item key={fact.label} term={fact.label}>
              {fact.value}
            </DescriptionList.Item>
          ))}
        </DescriptionList>
      )}
    </div>
  )
}
