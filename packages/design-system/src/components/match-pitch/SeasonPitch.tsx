import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { Tag } from '../tag/Tag'
import { hasFiveInARow, parseFormation, pitchLayout } from './pitch-layout'
import { PitchBreaks } from './PitchBreaks'
import { PitchLines } from './PitchLines'
import { pitchFullName, pitchShownName } from './PitchPlayer'
import { PitchSurname } from './PitchSurname'
import { PlayerDisc } from './PlayerDisc'
import { SeasonPitchTable } from './SeasonPitchTable'

/** A place in the formation, with the players who started there most often. */
export type SeasonPitchPlace = {
  /** Who started there most often. */
  first: SeasonPitchStarter
  /** The name of the place, such as `Linksbuiten`: the sentence of a screen reader starts
   * with it. */
  label: string
  /** The second name, when he started there often enough to show. */
  second?: SeasonPitchStarter | undefined
}

export type SeasonPitchProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The formation the places are of, such as `4-3-3`. */
  formation: string
  /** The number of matches the shares are of. */
  matches: number
  /**
   * The eleven places in the order of the line-up: the goalkeeper first, then the rows of the
   * formation from the defence to the attack, each row from left to right.
   */
  places: readonly SeasonPitchPlace[]
  /** The name of our team, above the pitch with its formation. */
  teamName: string
}

/** A player who started at a place on the pitch, and how often. */
export type SeasonPitchStarter = {
  /**
   * What stands before the surname under the disc, to tell him from a namesake: `J.`, or his
   * given name. Empty for most players.
   */
  lead?: string | undefined
  name: MatchPlayerName
  /** His share of the matches in whole percentages: `starts` of the matches of the pitch. */
  percentage: number
  /** What stands under the disc instead of the surname, such as one with a capital. */
  shortName?: string | undefined
  /** The number of matches he started at this place. */
  starts: number
}

/** The sentence a screen reader hears for a place. */
const placeSentence = ({ first, label, second }: SeasonPitchPlace, matches: number) => {
  const words = `${label}: ${pitchFullName(first.name)}, ${first.starts} van ${matches} wedstrijden, ${first.percentage}%`

  return second === undefined
    ? words
    : `${words}. Ook ${pitchFullName(second.name)}, ${second.starts} van ${matches}, ${second.percentage}%`
}

const SeasonPitchSpot = ({
  matches,
  place,
  style,
}: {
  matches: number
  place: SeasonPitchPlace
  style: CSSProperties
}) => {
  const { first, second } = place
  const arc = { length: Math.round((Math.min(first.starts, matches) / matches) * 360), start: 0 }

  return (
    <div className="hf-pitch-player hf-pitch-player-ours" role="listitem" style={style}>
      <span className="hf-visually-hidden">{placeSentence(place, matches)}</span>
      <span aria-hidden="true" className="hf-pitch-player-drawing">
        <PlayerDisc
          arc={arc}
          figure={
            <span>
              {first.percentage}
              <span className="hf-season-pitch-percent">%</span>
            </span>
          }
          ours
          shirtNumber={null}
        />
        <span className="hf-pitch-player-name">
          <PitchSurname name={pitchShownName(first.name, first.lead, first.shortName)} />
          {second === undefined ? null : (
            <PitchSurname
              className="hf-season-pitch-second"
              name={pitchShownName(second.name, second.lead, second.shortName)}
            >
              <span className="hf-season-pitch-share">{second.percentage}%</span>
            </PitchSurname>
          )}
        </span>
      </span>
    </div>
  )
}

/** From this many players a line has two halves, each of two or more. */
const playersToHalve = 4

/**
 * The halves of a line of the formation, from left to right: the first one is the larger. A
 * line that doesn't fit stands as these two rows, such as 3 above 2, so no player is alone. A
 * line too short for that stays in one piece.
 */
const halvesOf = <Item,>(line: readonly Item[]) =>
  line.length < playersToHalve
    ? [line]
    : [line.slice(0, Math.ceil(line.length / 2)), line.slice(Math.ceil(line.length / 2))]

const SeasonPitchRoot = ({ className, formation, matches, places, teamName, ...props }: SeasonPitchProps) => {
  const layout = pitchLayout(formation, places.length, true)

  if (layout === null || matches < 1) {
    return null
  }

  const rows = parseFormation(formation)!
  // The lines of the formation, from the goalkeeper, each with its players from left to right.
  const spots = places.map((place, index) => ({ place, spot: layout.spots[index]! }))
  const lines = [...new Set(layout.spots.map((spot) => spot.portrait.line))].map(
    (line) => [line, spots.filter(({ spot }) => spot.portrait.line === line)] as const,
  )

  return (
    <div {...props} className={classNames('hf-season-pitch', className)}>
      <div className="hf-match-pitch-teams">
        <span className="hf-match-pitch-team-name">
          <span className="hf-match-pitch-team-club">
            <span aria-hidden="true" className="hf-match-pitch-swatch hf-match-pitch-swatch-ours" />
            {teamName}
          </span>
          <Tag className="hf-match-pitch-formation">{formation}</Tag>
        </span>
      </div>
      <div
        className={classNames(
          'hf-match-pitch-field hf-match-pitch-field-half hf-match-pitch-field-ours hf-season-pitch-field',
          hasFiveInARow(rows) && 'hf-match-pitch-five',
        )}
      >
        <PitchLines ends={['first', 'second']} />
        <ol
          aria-label={`Opstelling ${teamName}, ${formation}`}
          className="hf-match-pitch-team hf-match-pitch-team-ours"
          role="list"
        >
          {lines.map(([line, players]) => (
            // The line and its halves only place the players: a screen reader hears one list.
            <li
              className="hf-season-pitch-line"
              key={line}
              role="none"
              style={{ '--hf-pitch-order': players[0]!.spot.portrait.order } as CSSProperties}
            >
              {halvesOf(players).map((half) => (
                <div
                  className="hf-season-pitch-half"
                  key={half[0]!.place.label}
                  role="none"
                  style={
                    {
                      '--hf-pitch-share': `${half[0]!.spot.share}%`,
                      '--hf-season-pitch-players': half.length,
                    } as CSSProperties
                  }
                >
                  {half.map(({ place, spot }) => (
                    <SeasonPitchSpot
                      key={place.label}
                      matches={matches}
                      place={place}
                      style={{ '--hf-pitch-order': spot.portrait.order } as CSSProperties}
                    />
                  ))}
                </div>
              ))}
            </li>
          ))}
          <PitchBreaks spots={layout.spots} />
        </ol>
      </div>
      <ul aria-label="Uitleg van de cijfers" className="hf-season-pitch-legend" role="list">
        <li>
          <span aria-hidden="true" className="hf-season-pitch-key">
            <span className="hf-match-pitch-legend-disc">%</span>
          </span>
          <span>De eerste naam begon in zoveel van de wedstrijden op die plek.</span>
        </li>
        <li>
          <span aria-hidden="true" className="hf-season-pitch-key">
            Aa
          </span>
          <span>Een tweede naam begon er in minstens 1 op de 5.</span>
        </li>
      </ul>
    </div>
  )
}

/**
 * Who stood where in a season, on our half of the pitch, upright, with the goalkeeper at the
 * bottom: at each place of the formation a disc with the share of the matches the most frequent
 * starter began there, with a ring for the same share, his surname under it and sometimes a
 * second name with its own share. Above the pitch stand our name and the formation, and under
 * it two lines that explain the figures. No word of a name breaks: a line of the formation that
 * doesn't fit its names runs on to a next row, and the pitch is higher. A line of four or more
 * then stands in two halves, such as 3 above 2 (#2788). With five or more in a line, a narrow
 * pitch has a short line between the lines. The disc is 3 rem, and 2.5 rem on a narrow pitch.
 *
 * For a screen reader the pitch is a list, "Opstelling <team>, <formation>", with one sentence
 * for each place; everything drawn is hidden from it. The pitch has no controls. The same facts
 * for everyone are in `SeasonPitch.Table`. season-pitch.css gives it its look, on top of that
 * of the match pitch.
 */
export const SeasonPitch = Object.assign(SeasonPitchRoot, { Table: SeasonPitchTable })
