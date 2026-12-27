import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

import { formatNumber } from '../../number'
import { homeFirst } from '../../score'
import { classNames } from '../classNames'
import { outcomeOf } from '../outcome'
import { Text } from '../text/Text'
import { Time } from '../time/Time'

/** The name of our own club, which a match always has on one side. */
const ourClub = 'sc Heerenveen'

/**
 * Where a match stands: still to be played, played, called off without a new date, called
 * off for good, or played with a result that nobody knows.
 */
export const matchStatuses = ['scheduled', 'played', 'postponed', 'cancelled', 'result_unknown'] as const

/** One goal of a played match. */
export type MatchGoal = {
  /**
   * The minute on the clock: 45 for "45+1". Empty when nobody knows it: the line then has
   * "?’" in its place, and a screen reader hears "minuut onbekend".
   */
  minute: null | number
  /** Whether the goal is for sc Heerenveen. Otherwise it is for the opponent. */
  ours: boolean
  /** Whether it is an own goal. It counts for the club that benefits: that is `ours`. */
  ownGoal?: boolean
  /** Whether it was scored from the penalty spot. */
  penalty?: boolean
  /** The whole name of the scorer as plain text, such as `Thom van Bergen`. */
  player: string
  /** The minutes of added time after `minute`: 1 for "45+1". Leave it out in regular time. */
  stoppageMinutes?: null | number
}

export type MatchProps =
  | (MatchAfterNinety &
      MatchShootOut &
      MatchWithTimeProps & {
        /**
         * Whether the match went to extra time, which only a cup match does. The score is the
         * one after extra time, and the shoot-out, if there was one, is not in it.
         */
        extraTime?: boolean
        /**
         * The scorers, in the order of the clock, both clubs together. Without them, or with an
         * empty list, the match shows no line for them.
         */
        goals?: MatchGoal[] | undefined
        /** The goals of the opponent. Only a played match has them, and then it has both. */
        goalsAgainst: number
        /** The goals of sc Heerenveen. */
        goalsFor: number
        /**
         * The address of the page of this match, when it has one: a played match has a page,
         * with a report or without (`withoutReport`). The line with the two clubs and the
         * result is then the link. Leave it out for a match without a page, which is plain
         * text.
         */
        live?: never
        preview?: never
        reportHref?: string | undefined
        resultMissing?: never
        status: 'played'
        /**
         * Whether the page at `reportHref` has no report: the name of the link then says
         * "wedstrijd" instead of "verslag". It shows nothing more.
         */
        withoutReport?: boolean
      })
  | MatchCalledOffProps<'cancelled'>
  | MatchCalledOffProps<'postponed'>
  | (MatchWithTimeProps & {
      afterNinetyAgainst?: never
      afterNinetyFor?: never
      extraTime?: never
      goals?: never
      goalsAgainst?: never
      goalsFor?: never
      /**
       * Whether the match is being played and has a page with a report that is filled in as it
       * goes. The name of the link then ends with "live verslag" for a screen reader, and the
       * line does not say that the data is not available. It shows nothing more: the line of
       * the clubs looks the same. It needs `reportHref`.
       */
      live?: boolean
      penaltiesAgainst?: never
      penaltiesFor?: never
      /**
       * Whether the page of this match is its Voorbeschouwing, the page before the kick-off.
       * The name of the link then ends with "voorbeschouwing" for a screen reader, instead of
       * "verslag". It shows nothing more. It needs `reportHref`.
       */
      preview?: boolean
      /**
       * The address of the page of this match, when it has one before the match is over: a
       * report that is filled in while the match is played (`live`), or a line-up before the
       * kick-off. The line with the two clubs is then the link. Leave it out for a match
       * without a page.
       */
      reportHref?: string | undefined
      /**
       * Whether the match has begun, long enough ago to be over, and has no result yet. Instead
       * of a result it says "Gegevens nog niet beschikbaar", in a muted red, as the last
       * line of the match. The status stays `scheduled`, and the time stays.
       */
      resultMissing?: boolean
      status: 'scheduled'
      withoutReport?: never
    })
  | (MatchWithTimeProps & {
      afterNinetyAgainst?: never
      afterNinetyFor?: never
      extraTime?: never
      goals?: never
      goalsAgainst?: never
      goalsFor?: never
      live?: never
      penaltiesAgainst?: never
      penaltiesFor?: never
      preview?: never
      /**
       * The address of the page of this match, when it has one. The line with the two clubs is
       * then the link, as for any other match.
       */
      reportHref?: string | undefined
      resultMissing?: never
      /**
       * A match that was played, of which nobody recorded the result (for instance a match of
       * the old fansite). It has the day and the two clubs, and the words "Uitslag onbekend"
       * where the result would be: no score, no dash and no goals.
       */
      status: 'result_unknown'
      withoutReport?: never
    })

export type MatchStatus = (typeof matchStatuses)[number]

/**
 * The score after 90 minutes of a match with extra time: both scores, or none. It can be
 * the same as the result, when extra time had no goal.
 */
type MatchAfterNinety =
  | {
      /** The goals of the opponent after 90 minutes. Only shown together with `extraTime`. */
      afterNinetyAgainst: number
      /** The goals of sc Heerenveen after 90 minutes. */
      afterNinetyFor: number
    }
  | { afterNinetyAgainst?: never; afterNinetyFor?: never }

type MatchBaseProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The number of spectators of a played match. It stands in the line under the clubs, between
   * the stadium and the referee, as `12.345 toeschouwers`, or `Zonder publiek` for 0. A match
   * that is not played, and a match without a known number (`null`), shows nothing.
   */
  attendance?: null | number | undefined
  /** A match has no children: everything it shows comes from the props below. */
  children?: never
  /**
   * The competition as a visitor knows it, such as `Eredivisie` or `KNVB Beker`. It stands in
   * the line above the clubs, between the day and the round. Leave it out where the heading
   * above the list or a switch already names it.
   */
  competition?: string | undefined
  /**
   * Puts the line with the competition, the round and the day under the clubs, after `extra`
   * and before the line with the stadium and the referee. For a match that something above it
   * already introduces, such as a name on the card Records: the clubs then follow that name.
   */
  detailsBelow?: boolean | undefined
  /**
   * Small lines under the clubs, before the line with the stadium and the referee: something
   * about this match that the page puts there, such as the previous meeting or the form of the
   * opponent.
   * The match sets them in the small text of its other lines and has no say in what they say.
   */
  extra?: ReactNode
  /** Whether sc Heerenveen plays at home. The home club is named first. */
  home: boolean
  /**
   * A line of plain text under the match, in the small text of the other lines: something about
   * this match that the other lines do not say, such as that it was stopped and finished later.
   * Leave it out for a match that has nothing to add. It comes after "Gegevens nog niet
   * beschikbaar" when that is shown too.
   */
  note?: null | string | undefined
  /** The club sc Heerenveen plays, as plain text. */
  opponent: string
  /**
   * The name of the referee, as plain text. It ends the line under the clubs, after the
   * stadium: `Abe Lenstra Stadion · Danny Makkelie`, without a label. It shows nothing without
   * a name.
   */
  referee?: null | string | undefined
  /** The round as the source has it, such as `Speelronde 12` or `Tweede ronde`. */
  round: string
  /**
   * The stadium, as plain text. It starts the line under the clubs, with the spectators and the
   * referee after it. Without any of the three there is no such line.
   */
  stadium?: null | string | undefined
}

/** A match that is called off has no time and no result, only the word for its status. */
type MatchCalledOffProps<Status extends 'cancelled' | 'postponed'> = MatchBaseProps & {
  afterNinetyAgainst?: never
  afterNinetyFor?: never
  dateTime?: never
  extraTime?: never
  goals?: never
  goalsAgainst?: never
  goalsFor?: never
  live?: never
  penaltiesAgainst?: never
  penaltiesFor?: never
  preview?: never
  reportHref?: never
  resultMissing?: never
  status: Status
  time?: never
  withoutReport?: never
}

/** The shoot-out of a cup match that was level after extra time: both scores, or none. */
type MatchShootOut =
  | {
      /** The penalties scored by the opponent. */
      penaltiesAgainst: number
      /** The penalties scored by sc Heerenveen. */
      penaltiesFor: number
    }
  | { penaltiesAgainst?: never; penaltiesFor?: never }

type MatchWithTimeProps = MatchBaseProps & {
  /**
   * The day or the moment in a form a machine reads, such as `2026-11-01T13:30:00Z` for a
   * kick-off or `2027-02-12` for a day. For a weekend whose time is not known yet, it is the
   * first day.
   */
  dateTime: string
  /**
   * The time as a visitor reads it, in Dutch time: `zo 1 nov 14:30` for a kick-off still to
   * come, `25 okt 2026` for a match that was played, or `weekend 12–14 februari` while the time
   * is not known yet. The component writes it as given and knows no time zone.
   */
  time: string
}

/** The two numbers of a result from the home club's side, such as `2–0`, with this dash. */
const sides = (home: boolean, ours: number, theirs: number, dash: string) => homeFirst(home, ours, theirs).join(dash)

// Between the parts of a line. The dot is only for the eye and is hidden from a screen reader.
// The spaces stay outside the hidden span, so the parts don't run together in the accessibility
// tree.
const separator = (
  <>
    {' '}
    <span aria-hidden="true">·</span>{' '}
  </>
)

/**
 * A match of sc Heerenveen 1 as a line in a list: what it is and when, the two clubs with the
 * result between them, the scorers, and where and who. It is plain text, with no club badge,
 * only the names. Only a match that has a page of its own (`reportHref`) has a link, and the
 * link is the line with the two clubs and the result: no separate line says "Het verslag" or
 * "Voorbeschouwing". The others have no link. match.css gives it its look, and row-lines.css
 * draws the lines between the matches of a List.
 *
 * The link has the colour of a link on the names of the clubs and on the dash, so you see
 * which match has a page; the result keeps the colour of the outcome. It is underlined like any
 * other link, thicker under the mouse and with the focus of the keyboard. A screen reader hears
 * what is on the line and then where the link goes, and for a played match the day, which tells
 * two like results apart, as "sc Heerenveen 2 tegen 0 Ajax, verslag, 24 okt 2015",
 * "Ajax tegen sc Heerenveen, voorbeschouwing" or "sc Heerenveen tegen Ajax, live verslag". The
 * link to the page of a played match without a report says "wedstrijd" instead of "verslag"
 * (`withoutReport`).
 *
 * A match has at most two small lines of its own, each with a fixed order. A match with a
 * result, a live one too, has above the clubs the competition, the round and the day
 * ("Eredivisie · Speelronde 9 · 24 okt 2015"), and under the clubs and the scorers the
 * stadium, the spectators and the referee ("Abe Lenstra Stadion · 26.100 toeschouwers · Danny
 * Makkelie"), each only when known, for lists that want that detail; without them there is no
 * such line. A match without a result puts the day (or the
 * time, "Uitgesteld" or "Geannuleerd") first under the clubs, before the stadium and the
 * referee, so that line is always there, and has above them only the competition and the round
 * ("Eredivisie · Speelronde 9"). The page decides what is on it: without `competition`, under a
 * heading that names it, the top line is only the round. Each
 * part of a line stays in one piece, so a line that is too long breaks between two parts. The
 * order in the source is the order on the screen and the order a screen reader reads.
 *
 * With `detailsBelow` the line that stands above the clubs comes under them, after the scorers
 * and `extra` and before the line with the stadium: the match comes first, then what it was
 * and when.
 *
 * The two clubs are in the order they are announced, the home club first, and the stadium says
 * where it is played; the line does not say "Thuis" or "Uit". A played match has the result
 * between the names, as "2–0" seen from the home club's side, and a screen reader hears "2
 * tegen 0". After extra time the result says "n.v." and after a shoot-out "n.s." with its
 * score, as "(4–2 n.s.)" in the order of the clubs; a screen reader hears the full words after
 * the result, as "1 tegen 1, na strafschoppen 4 tegen 2". When the score after 90 minutes is
 * known it follows "n.v." in brackets, as "2–1 n.v. (1–1)", and a shoot-out then follows after
 * a comma, as "3–3 n.v. (2–2), 5–3 n.s."; a screen reader hears "2 tegen 1, na verlenging; na
 * 90 minuten 1 tegen 1". The result has the colour of the outcome for sc Heerenveen: green for
 * a win, red for a loss and neutral for a draw, whichever side it played on, and in a shoot-out
 * the colour follows the shoot-out. The goals say the same, so a screen reader hears nothing
 * extra. A match that is still to be played has a dash between the names, which is read as
 * "tegen". A postponed match says "Uitgesteld" where the time would be, and a cancelled one,
 * which will not be played any more, says "Geannuleerd" in the same place and the same way,
 * with no result and no line about missing data. A match that has begun long ago and has no
 * result yet (`resultMissing`) says "Gegevens nog niet beschikbaar" as the last line, under the
 * other lines, in a muted red, and not bold. The words are the sign; the colour only adds to
 * them. A `note` is one more line of plain text at the very end, in the small text of the other
 * lines, for the match that needs a word more, such as "Gestaakt in minuut 82. Het restant is
 * op 11 mei gespeeld in het Abe Lenstra Stadion."
 *
 * A match that is being played and has a report that is filled in as it goes (`live`, with
 * `reportHref`) has no result between the names: the stand changes, and the page of the match
 * has it. Its line is the link like any other, and the page says that it is live.
 *
 * The scorers of a played match are one line under the clubs, in the order of
 * the clock with the goals of both clubs: "34’ Trenskow, 45+1’ Vente, 80’ Van Bergen". The
 * club is not named. The minute is green for a goal of sc Heerenveen and red for one of the
 * opponent, the colours of the result, and bold for sc Heerenveen like its name on the line of
 * the clubs. A screen reader hears each goal in full with its club: "minuut 45 plus 1, Vente,
 * sc Heerenveen". A goal of which nobody knows the minute has "?’" where the minute would be,
 * with the same colour and weight, and a screen reader hears "minuut onbekend". An own goal
 * says "e.d." and a penalty "pen." after the name, as abbreviations with the full words.
 */
export const Match = ({
  afterNinetyAgainst,
  afterNinetyFor,
  attendance,
  className,
  competition,
  dateTime,
  detailsBelow,
  extra,
  extraTime,
  goals,
  goalsAgainst,
  goalsFor,
  home,
  live,
  note,
  opponent,
  penaltiesAgainst,
  penaltiesFor,
  preview,
  referee,
  reportHref,
  resultMissing,
  round,
  stadium,
  status,
  time,
  withoutReport,
  ...props
}: MatchProps) => {
  const [first, second] = homeFirst(home, ourClub, opponent)
  const shootOut = penaltiesFor !== undefined && penaltiesAgainst !== undefined
  const afterNinety = extraTime && afterNinetyFor !== undefined && afterNinetyAgainst !== undefined
  // A shoot-out decides a level score, so the colour follows it; a level one has no winner.
  const outcome =
    status !== 'played'
      ? undefined
      : shootOut
        ? outcomeOf(penaltiesFor, penaltiesAgainst)
        : outcomeOf(goalsFor, goalsAgainst)
  const score =
    status === 'played'
      ? {
          hidden: [
            sides(home, goalsFor, goalsAgainst, ' tegen '),
            [
              extraTime && (afterNinety || !shootOut) ? 'na verlenging' : undefined,
              afterNinety ? `na 90 minuten ${sides(home, afterNinetyFor, afterNinetyAgainst, ' tegen ')}` : undefined,
              shootOut ? `na strafschoppen ${sides(home, penaltiesFor, penaltiesAgainst, ' tegen ')}` : undefined,
            ]
              .filter((part) => part !== undefined)
              .join('; '),
          ]
            .filter((part) => part !== '')
            .join(', '),
          shown: sides(home, goalsFor, goalsAgainst, '–'),
        }
      : status === 'result_unknown'
        ? { hidden: 'tegen', shown: 'Uitslag onbekend' }
        : { hidden: 'tegen', shown: '–' }

  const when =
    status === 'postponed' ? (
      <span className="hf-match-postponed">Uitgesteld</span>
    ) : status === 'cancelled' ? (
      <span className="hf-match-cancelled">Geannuleerd</span>
    ) : (
      <Time dateTime={dateTime}>{time}</Time>
    )
  const crowd =
    status !== 'played' || attendance === null || attendance === undefined
      ? undefined
      : attendance === 0
        ? 'Zonder publiek'
        : `${formatNumber(attendance)} toeschouwers`
  const where = [stadium, crowd, referee].filter((part) => part)
  // A match without a result puts the day under the clubs, before the stadium; one with a
  // result (a live one too) ends the line above the clubs with it.
  const dateBelow = status !== 'played' && live !== true
  const top = (dateBelow ? [competition, round] : [competition, round, when]).filter((part) => part)
  const bottom = dateBelow ? [when, ...where] : where

  // The two clubs with the result between them: the line that is the link with a page.
  const clubs = (
    <>
      <span className={first === ourClub ? 'hf-match-own' : undefined}>{first}</span>{' '}
      <span
        className={classNames(
          'hf-match-score',
          outcome ? `hf-match-${outcome}` : status === 'result_unknown' ? 'hf-match-unknown' : 'hf-match-versus',
        )}
      >
        <span aria-hidden="true">
          {/*
           * Each part stays in one piece: the result itself, "n.v. (1–1)," and "5–3 n.s.". A
           * narrow line breaks between the parts, so the words about extra time and the
           * shoot-out go to the next line and the result stays whole. The non-breaking spaces
           * keep the text the same as before.
           */}
          <span className="hf-match-score-part">{score.shown}</span>
          {afterNinety ? (
            <span className="hf-match-extra">
              {' '}
              <span className="hf-match-score-part">
                <abbr title="Na verlenging">n.v.</abbr>
                {`\u00a0(${sides(home, afterNinetyFor, afterNinetyAgainst, '–')})${shootOut ? ',' : ''}`}
              </span>
              {shootOut ? (
                <>
                  {' '}
                  <span className="hf-match-score-part">
                    {`${sides(home, penaltiesFor, penaltiesAgainst, '–')}\u00a0`}
                    <abbr title="Na strafschoppen">n.s.</abbr>
                  </span>
                </>
              ) : null}
            </span>
          ) : shootOut ? (
            <span className="hf-match-extra">
              {' '}
              <span className="hf-match-score-part">
                ({sides(home, penaltiesFor, penaltiesAgainst, '–')} <abbr title="Na strafschoppen">n.s.</abbr>)
              </span>
            </span>
          ) : extraTime ? (
            <span className="hf-match-extra">
              {' '}
              <abbr title="Na verlenging">n.v.</abbr>
            </span>
          ) : null}
        </span>
        <span className="hf-visually-hidden">{score.hidden}</span>
      </span>{' '}
      <span className={second === ourClub ? 'hf-match-own' : undefined}>{second}</span>
    </>
  )

  // The competition, the round and the day: above the clubs, or under them with `detailsBelow`.
  const details = (
    <Text appearance="meta" className="hf-match-when">
      {top.map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? separator : null}
          <span className="hf-match-part">{part}</span>
        </Fragment>
      ))}
    </Text>
  )

  return (
    <div {...props} className={classNames('hf-match', className)}>
      {detailsBelow ? null : details}
      <p className="hf-match-clubs">
        {reportHref === undefined ? (
          clubs
        ) : (
          <a className="hf-match-link" href={reportHref}>
            {clubs}
            <span className="hf-visually-hidden">
              {status === 'result_unknown'
                ? ', uitslag onbekend'
                : live === true
                  ? ', live verslag'
                  : preview === true
                    ? ', voorbeschouwing'
                    : `, ${withoutReport === true ? 'wedstrijd' : 'verslag'}${status === 'played' ? `, ${time}` : ''}`}
            </span>
          </a>
        )}
        {status === 'result_unknown' && reportHref === undefined ? (
          <span className="hf-visually-hidden">, uitslag onbekend</span>
        ) : null}
      </p>
      {goals !== undefined && goals.length > 0 ? (
        <p className="hf-match-goals">
          {goals.map((goal, index) => (
            // Two goals can share a minute and a name, so the place in the list is the key.
            <Fragment key={index}>
              {index > 0 ? (
                <>
                  {/* The dot stays with the goal before it, so no line starts with one. */}
                  <span aria-hidden="true">{'\u00a0·'} </span>
                  <span className="hf-visually-hidden">; </span>
                </>
              ) : null}
              <MatchGoalItem goal={goal} opponent={opponent} />
            </Fragment>
          ))}
        </p>
      ) : null}
      {extra ? <div className="hf-meta hf-match-extra-lines">{extra}</div> : null}
      {detailsBelow ? details : null}
      {bottom.length > 0 ? (
        <Text appearance="meta" className="hf-match-where">
          {bottom.map((part, index) => (
            <Fragment key={index}>
              {index > 0 ? separator : null}
              <span className="hf-match-part">{part}</span>
            </Fragment>
          ))}
        </Text>
      ) : null}
      {resultMissing && live !== true ? (
        <Text appearance="meta" className="hf-match-missing">
          Gegevens nog niet beschikbaar
        </Text>
      ) : null}
      {note ? (
        <Text appearance="meta" className="hf-match-note">
          {note}
        </Text>
      ) : null}
    </div>
  )
}

/**
 * One goal in the line of the scorers. The minute comes first and has the colour of the club;
 * the club itself is hidden text, so the line is not busier for the eye. A non-breaking space
 * keeps the minute, or the "?’" for an unknown one, with the name. Neither may end in a dash
 * or a hyphen: a browser may break a line after one, even before a non-breaking space.
 */
function MatchGoalItem({ goal, opponent }: { goal: MatchGoal; opponent: string }) {
  const added = goal.stoppageMinutes ?? null

  return (
    <span className="hf-match-goal">
      <span className={goal.ours ? 'hf-match-goal-ours' : 'hf-match-goal-theirs'}>
        {goal.minute === null ? (
          <>
            <span aria-hidden="true">?’</span>
            <span className="hf-visually-hidden">minuut onbekend, </span>
          </>
        ) : (
          <>
            <span aria-hidden="true">{`${goal.minute}${added === null ? '' : `+${added}`}’`}</span>
            <span className="hf-visually-hidden">
              minuut {goal.minute}
              {added === null ? '' : ` plus ${added}`},{' '}
            </span>
          </>
        )}
      </span>
      {'\u00a0'}
      {goal.player}
      {goal.ownGoal ? (
        <>
          <span aria-hidden="true">
            {' '}
            <abbr title="Eigen doelpunt">e.d.</abbr>
          </span>
          <span className="hf-visually-hidden">, eigen doelpunt</span>
        </>
      ) : null}
      {goal.penalty ? (
        <>
          <span aria-hidden="true">
            {' '}
            <abbr title="Strafschop">str.</abbr>
          </span>
          <span className="hf-visually-hidden">, strafschop</span>
        </>
      ) : null}
      <span className="hf-visually-hidden">, {goal.ours ? ourClub : opponent}</span>
    </span>
  )
}
