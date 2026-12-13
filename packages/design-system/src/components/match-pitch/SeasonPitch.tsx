import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { Tag } from '../tag/Tag'
import { pitchLayout } from './pitch-layout'
import { PitchLines } from './PitchLines'
import { pitchFullName, pitchShownName } from './PitchPlayer'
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
    <li className="hf-pitch-player hf-pitch-player-ours" style={style}>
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
          <span className="hf-pitch-player-surname">{pitchShownName(first.name, first.lead, first.shortName)}</span>
          {second === undefined ? null : (
            <span className="hf-pitch-player-surname hf-season-pitch-second">
              {pitchShownName(second.name, second.lead, second.shortName)}{' '}
              <span className="hf-season-pitch-share">{second.percentage}%</span>
            </span>
          )}
        </span>
      </span>
    </li>
  )
}

const SeasonPitchRoot = ({ className, formation, matches, places, teamName, ...props }: SeasonPitchProps) => {
  const layout = pitchLayout(formation, places.length, true)

  if (layout === null || matches < 1) {
    return null
  }

  // The narrowest room a player has across the pitch: a disc is never wider than that.
  const column = Math.min(...layout.spots.map((spot) => spot.share))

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
        className="hf-match-pitch-field hf-match-pitch-field-half hf-match-pitch-field-ours hf-season-pitch-field"
        style={{ '--hf-season-pitch-column': `${column}cqw` } as CSSProperties}
      >
        <PitchLines ends={['first', 'second']} />
        <ol
          aria-label={`Opstelling ${teamName}, ${formation}`}
          className="hf-match-pitch-team hf-match-pitch-team-ours"
          role="list"
          style={{ '--hf-pitch-portrait-rows': layout.portraitRows } as CSSProperties}
        >
          {places.map((place, index) => {
            const spot = layout.spots[index]!

            return (
              <SeasonPitchSpot
                key={place.label}
                matches={matches}
                place={place}
                style={
                  {
                    '--hf-pitch-portrait-row': spot.portrait.row,
                    '--hf-pitch-portrait-x': `${spot.portrait.x}%`,
                    '--hf-pitch-share': `${spot.share}%`,
                  } as CSSProperties
                }
              />
            )
          })}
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
 * it two lines that explain the figures. A long name runs over more lines and the pitch is then
 * higher. The disc is as large as on a wide match pitch and smaller only where it does not fit.
 *
 * For a screen reader the pitch is a list, "Opstelling <team>, <formation>", with one sentence
 * for each place; everything drawn is hidden from it. The pitch has no controls. The same facts
 * for everyone are in `SeasonPitch.Table`. season-pitch.css gives it its look, on top of that
 * of the match pitch.
 */
export const SeasonPitch = Object.assign(SeasonPitchRoot, { Table: SeasonPitchTable })
