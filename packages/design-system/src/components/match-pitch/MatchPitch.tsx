import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { MatchIcon } from '../match-icon/MatchIcon'
import { PlayerName } from '../player-name/PlayerName'
import { Tag } from '../tag/Tag'
import { WinnerMark } from '../winner/WinnerMark'
import { checkedClubColour } from './club-colour'
import {
  hasFiveInARow,
  hasFiveRows,
  isCrowdedFormation,
  isPackedFormation,
  loweredSpots,
  markLetters,
  parseFormation,
  pitchLayout,
  type PitchTeamLayout,
} from './pitch-layout'
import { PitchBreaks } from './PitchBreaks'
import { PitchLines } from './PitchLines'
import { pitchMinute, PitchPlayer, type PitchPlayerData, pitchShownName } from './PitchPlayer'
import { markWords, PlayerMarks } from './PlayerMarks'
import { UitblinkerName } from './UitblinkerName'

export type MatchPitchProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * What stands under everything else, such as the substitutes of the two teams
   * (`MatchSubstitutes.Group`).
   */
  children?: ReactNode
  /** Whether the match went into extra time: the rings then run to 120 minutes, not 90. */
  extraTime?: boolean | undefined
  /**
   * The heading of the card the line-up stands in, such as a `Heading`: it stands on the line
   * of the clubs and their formations, which then stand on the right. It is also there when no
   * team is on the pitch.
   */
  heading?: ReactNode
  /**
   * The level of the heading of a team that is not on the pitch, above the list of its players.
   */
  headingLevel: Exclude<HeadingLevel, 1>
  /**
   * What is to be said about the pitch, such as that a formation was derived: it stands under
   * the explanation of the marks and above the list of a team that is not on the pitch.
   */
  note?: ReactNode
  /**
   * The opponent: at the top of an upright pitch and on the right of one that lies down. Leave
   * it out when his line-up is not known: only sc Heerenveen is then on the pitch, and nothing
   * is said about the opponent.
   */
  opponent?: MatchPitchTeam | undefined
  /** sc Heerenveen: at the bottom of an upright pitch and on the left of one that lies down. */
  ours: MatchPitchTeam
  /**
   * Whether the Uitblinker is one of the substitutes in `children`, so the explanation of the
   * marks names him. The pitch sees it itself for a player of `ours`.
   */
  uitblinkerAmongSubstitutes?: boolean | undefined
}

/** One of the two teams on the pitch. */
export type MatchPitchTeam = {
  /**
   * The colour of the club as `#rrggbb`, for the opponent: his discs on the pitch and the one
   * by his name are filled with it. Without it they are open. It does nothing for `ours`.
   */
  colour?: string | undefined
  /**
   * The formation, such as `4-3-3`. Leave it out when the report has none: the team is then not
   * on the pitch, and a list under the pitch names its players.
   */
  formation?: null | string | undefined
  /** The name of the team. */
  name: string
  /**
   * Whether the order of `players` says nothing about where they stood. The team is then not on
   * the pitch: a list under it names its players, with the formation and a sentence that says
   * that the places are not known.
   */
  placesUnknown?: boolean | undefined
  /**
   * The eleven players of the line-up in the order of the form: the goalkeeper first, then the
   * rows of the formation from the defence to the attack, each row from left to right.
   */
  players: readonly PitchPlayerData[]
}

const hasFormation = (formation: null | string | undefined) =>
  formation !== undefined && formation !== null && formation.trim() !== ''

type Placed = { formation: null | string | undefined; layout: null | PitchTeamLayout; team: MatchPitchTeam }

/** A team that is not on the pitch: the sentence that says why, and its players as a list. */
function Roster({ headingLevel, placed }: { headingLevel: Exclude<HeadingLevel, 1>; placed: Placed }) {
  const { formation, team } = placed
  // A list where nobody has a number has no column for it.
  const numbered = team.players.some((player) => player.shirtNumber !== null)

  return (
    <div className="hf-match-pitch-roster">
      <p className="hf-meta hf-match-pitch-note">
        {/* Kept out of the text of a search result: Google reads it on a span, not on a p. */}
        <span data-nosnippet>
          {team.placesUnknown === true
            ? `Waar de spelers van ${team.name} op het veld stonden, weten we niet; ze staan in de lijst hieronder.`
            : hasFormation(formation)
              ? `Voor ${team.name} past de formatie niet bij de spelers; de lijst hieronder toont de opstelling.`
              : `Van ${team.name} hebben we de formatie niet; de spelers staan in de lijst hieronder.`}
        </span>
      </p>
      <Heading appearance={4} level={headingLevel}>
        {team.name}
        {hasFormation(formation) ? (
          <>
            <Dot />
            <span className="hf-match-pitch-roster-formation">{formation}</span>
          </>
        ) : null}
      </Heading>
      <ol className="hf-match-pitch-roster-list" role="list">
        {team.players.map((player, index) => (
          <li className="hf-match-pitch-roster-line" key={player.shirtNumber ?? `no-number-${index}`}>
            <RosterLine numbered={numbered} player={player} />
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * The line of a player in the list of a team that is not on the pitch: his number, his name,
 * which alone is the link, behind it his goals and cards and, when he was substituted, the red
 * arrow of "eruit" with the minute, and under it "aanvoerder". A screen reader hears the name,
 * then the number, "aanvoerder", the marks as words (`markWords`) and "eruit in minuut 74";
 * the drawing of the number, the marks and "aanvoerder" is hidden from it.
 */
function RosterLine({ numbered, player }: { numbered: boolean; player: PitchPlayerData }) {
  const off = player.substitutedOffAt
  const marks = { cards: player.cards ?? (player.card === undefined ? [] : [player.card]), goals: player.goals ?? [] }
  const words = [
    ...(player.shirtNumber === null ? [] : [`rugnummer ${player.shirtNumber}`]),
    ...(player.uitblinker === true ? ['uitblinker'] : []),
    ...(player.captain === true ? ['aanvoerder'] : []),
    ...markWords(marks),
    ...(off === undefined ? [] : [off === null ? 'eruit' : `eruit in minuut ${off}`]),
  ]

  return (
    <>
      {numbered ? (
        <span aria-hidden="true" className="hf-player-name-number">
          {player.shirtNumber}
        </span>
      ) : null}
      <span className="hf-match-pitch-roster-text">
        <UitblinkerName marked={player.uitblinker}>
          <PlayerName givenName={player.name.givenName} href={player.name.href} surname={player.name.surname} />
        </UitblinkerName>
        {words.length === 0 ? null : <span className="hf-visually-hidden">, {words.join(', ')}</span>}
        <span aria-hidden="true">
          <PlayerMarks {...marks} />
          {off === undefined ? null : (
            <>
              <Dot className="hf-meta" />
              <span className="hf-meta hf-match-mark">
                <MatchIcon name="out" /> {pitchMinute(off)}
              </span>
            </>
          )}
          {player.captain === true ? <span className="hf-meta hf-player-name-meta">aanvoerder</span> : null}
        </span>
      </span>
    </>
  )
}

function Team({ extraTime, ours, placed }: { extraTime: boolean; ours: boolean; placed: Placed }) {
  const { layout, team } = placed

  if (layout === null) {
    return null
  }

  const lowered = loweredSpots(
    placed.formation,
    // The mark takes room beside the name, as some letters do.
    team.players.map(
      (player) =>
        `${player.uitblinker === true ? markLetters : ''}${pitchShownName(player.name, player.lead, player.shortName)}`,
    ),
  )

  return (
    <ol
      aria-label={`Opstelling ${team.name}, ${placed.formation}`}
      className={classNames(
        'hf-match-pitch-team',
        ours ? 'hf-match-pitch-team-ours' : 'hf-match-pitch-team-theirs',
        hasFiveRows(placed.formation) && 'hf-match-pitch-five-rows',
      )}
      role="list"
      style={
        {
          '--hf-pitch-landscape-rows': layout.landscapeRows,
        } as CSSProperties
      }
    >
      {team.players.map((player, index) => {
        const spot = layout.spots[index]

        return (
          <PitchPlayer
            {...player}
            className={lowered.has(index) ? 'hf-match-pitch-lowered' : undefined}
            colour={team.colour}
            extraTime={extraTime}
            key={player.shirtNumber ?? `no-number-${index}`}
            ours={ours}
            style={
              {
                '--hf-pitch-landscape-row': spot?.landscape.row,
                '--hf-pitch-landscape-share': `${spot?.landscapeShare}%`,
                '--hf-pitch-landscape-x': `${spot?.landscape.x}%`,
                '--hf-pitch-order': spot?.portrait.order,
                '--hf-pitch-share': `${spot?.share}%`,
              } as CSSProperties
            }
          />
        )
      })}
      <PitchBreaks spots={layout.spots} />
    </ol>
  )
}

/**
 * The line-up of the teams on a pitch: a striped grass mat with the halfway line, the centre
 * circle, the penalty areas and the goal areas, and on it the eleven players of each team in
 * the place of their formation (see `pitchLayout`). It stands upright on a phone, with sc
 * Heerenveen at the bottom, and lies down from 40 rem wide, with sc Heerenveen on the left.
 * Above the pitch stand the teams on it with their disc (filled for sc Heerenveen; the
 * opponent filled with the colour of his club, or open without one) and their formation, and
 * under it the explanation of the marks. The player of `ours` with `uitblinker` has the mark of
 * the Uitblinker before his name, and the explanation then names it; without a team on the
 * pitch that entry is the whole explanation.
 *
 * Every player on the pitch has the name under the disc, whole, at every width. On an upright
 * pitch no word of a name breaks, unless it is wider than the pitch: a line of the formation
 * that doesn't fit its names runs on to a next row, and the pitch is higher. An upright pitch
 * wider than a phone has larger discs, numbers and names, which grow with the pitch, and in a
 * wide window, where a page has two columns, the discs and the shirt numbers are at their
 * largest. With five in a row or five rows the discs grow less, and with six or more in a row
 * not at all.
 *
 * A player is never narrower than the longest word of his name, nor than his disc with its
 * marks, and a prefix stays with its surname. On a narrow pitch a short line across the middle
 * stands between two lines of a team. A screen reader doesn't hear that line: the lists stay in
 * the order of the line-up.
 *
 * A `heading` stands on the line of the teams and their formations. In a `Card`, a pitch that
 * lies down runs to the edges of the card. A half pitch stands at the start of the line there,
 * with `children` beside it.
 *
 * The pitch is as big as the number of teams on it. With two teams it is the whole pitch. With
 * one it is the half of that team, at the same scale, so the players are as big and as far
 * apart as on the whole pitch. With none there is no pitch, no teams above it and no
 * explanation of the marks but that of the Uitblinker.
 *
 * For a screen reader the pitch is a list for each team, "Opstelling <team>, <formation>", with
 * one sentence for each player in the order of the formation; everything drawn is hidden from
 * it. A player whose `name` has an `href` is a link, named by that sentence; the pitch has no
 * other controls. A team that was given but is not on the pitch has
 * a block under it: one sentence (the formation is not known, it does not fit the number of
 * players, or the places of the players are not known),
 * a heading and the list of its players, with a link for a player who has a page.
 * match-pitch.css gives it its look.
 */
export const MatchPitch = ({
  children,
  className,
  extraTime = false,
  heading,
  headingLevel,
  note,
  opponent,
  ours,
  uitblinkerAmongSubstitutes = false,
  ...props
}: MatchPitchProps) => {
  const teams = [{ side: true, team: ours }, ...(opponent === undefined ? [] : [{ side: false, team: opponent }])].map(
    ({ side, team }) => ({
      ours: side,
      placed: {
        formation: team.formation,
        layout: team.placesUnknown === true ? null : pitchLayout(team.formation, team.players.length, side),
        team,
      } satisfies Placed,
    }),
  )
  const drawn = teams.filter(({ placed }) => placed.layout !== null)
  const half = drawn.length === 1
  const withoutPitch = teams.filter(({ placed }) => placed.layout === null).map(({ placed }) => placed)
  const crowded = drawn.some(({ placed }) => isCrowdedFormation(parseFormation(placed.formation) ?? []))
  const packed = drawn.some(({ placed }) => isPackedFormation(parseFormation(placed.formation) ?? []))
  // With five in a row the short line between two lines shows on a wider pitch.
  const five = drawn.some(({ placed }) => hasFiveInARow(parseFormation(placed.formation) ?? []))

  const teamNames =
    drawn.length === 0 ? null : (
      <div className="hf-match-pitch-teams">
        {drawn.map(({ ours: isOurs, placed }) => {
          const club = isOurs ? undefined : checkedClubColour(placed.team.colour)

          return (
            <span className="hf-match-pitch-team-name" key={placed.team.name}>
              <span className="hf-match-pitch-team-club">
                <span
                  aria-hidden="true"
                  className={classNames(
                    'hf-match-pitch-swatch',
                    isOurs && 'hf-match-pitch-swatch-ours',
                    club !== undefined && 'hf-match-pitch-swatch-club',
                  )}
                  style={club === undefined ? undefined : ({ '--hf-club-colour': club } as CSSProperties)}
                />
                {placed.team.name}
              </span>
              <Tag className="hf-match-pitch-formation">{placed.formation ?? ''}</Tag>
            </span>
          )
        })}
      </div>
    )
  const field =
    drawn.length === 0 ? null : (
      <div
        className={classNames(
          'hf-match-pitch-field',
          half && 'hf-match-pitch-field-half',
          half && (drawn[0]?.ours === true ? 'hf-match-pitch-field-ours' : 'hf-match-pitch-field-theirs'),
          crowded && 'hf-match-pitch-crowded',
          packed && 'hf-match-pitch-packed',
          five && 'hf-match-pitch-five',
        )}
      >
        <PitchLines ends={['first', 'second']} />
        {drawn.map(({ ours: isOurs, placed }) => (
          <Team extraTime={extraTime} key={placed.team.name} ours={isOurs} placed={placed} />
        ))}
      </div>
    )
  // The mark can stand on the pitch, in a list under it and among the substitutes.
  const marked = uitblinkerAmongSubstitutes || ours.players.some((player) => player.uitblinker === true)
  const markEntry = marked ? (
    <li>
      <WinnerMark /> Uitblinker
    </li>
  ) : null
  // Without a team on the pitch there are no other marks to explain.
  const legend =
    drawn.length === 0 ? (
      markEntry === null ? null : (
        <ul aria-label="Uitleg van de merken" className="hf-match-pitch-legend" role="list">
          {markEntry}
        </ul>
      )
    ) : (
      <ul aria-label="Uitleg van de merken" className="hf-match-pitch-legend" role="list">
        <li>
          <span aria-hidden="true" className="hf-match-pitch-legend-disc">
            9
          </span>
          Rugnummer
        </li>
        <li>Ring: minuten gespeeld</li>
        <li>
          <MatchIcon name="goal" /> Doelpunt
        </li>
        <li>
          <MatchIcon name="yellowCard" /> Kaart
        </li>
        <li>
          <MatchIcon name="out" /> Eruit gewisseld
        </li>
        <li>
          <b aria-hidden="true">A</b> Aanvoerder
        </li>
        {markEntry}
      </ul>
    )
  // Beside a half pitch that lies down, what stands under everything else stands next to it.
  const beside = half && children !== undefined && children !== null

  return (
    <div {...props} className={classNames('hf-match-pitch', className)}>
      {heading === undefined || heading === null ? (
        teamNames
      ) : (
        <div className="hf-match-pitch-header">
          {heading}
          {teamNames}
        </div>
      )}
      {half ? (
        // A wrapper, because a container query can't place what is in its own container.
        <div className="hf-match-pitch-one">
          {field}
          {legend}
          {beside ? <div className="hf-match-pitch-beside">{children}</div> : null}
        </div>
      ) : (
        <>
          {field}
          {legend}
        </>
      )}
      {note}
      {withoutPitch.length === 0 ? null : (
        <div className="hf-match-pitch-rosters">
          {withoutPitch.map((placed) => (
            <Roster headingLevel={headingLevel} key={placed.team.name} placed={placed} />
          ))}
        </div>
      )}
      {beside ? null : children}
    </div>
  )
}
