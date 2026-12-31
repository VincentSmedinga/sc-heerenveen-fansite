import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { pitchShownName } from '../match-pitch/PitchPlayer'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { SplitBar, type SplitBarTone } from '../split-bar/SplitBar'
import { Text } from '../text/Text'

/** A player who began at a place. */
export type PlaceContender = {
  /**
   * What stands before the surname, to tell him from a namesake: `J.`, or his given name.
   * Empty for most players.
   */
  lead?: string | undefined
  name: MatchPlayerName
  /** What is shown instead of the surname, such as one with a capital. */
  shortName?: string | undefined
}

export type PlaceContendersProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The places with competition, from the goalkeeper to the striker. */
  places: readonly PlaceContest[]
  /** Of each other place the player who began there most often, in the same order. */
  settled: readonly PlaceContender[]
}

/** A place with more than one player who counts, with everyone who began there. */
export type PlaceContest = {
  /** The name of the place, such as `Linksbuiten`. */
  label: string
  /** Who began there, the one who did so most often first, with how often. */
  players: readonly (PlaceContender & { starts: number })[]
}

/** The first part is the darkest, the second lighter, and every next one grey. */
const toneOf = (index: number): SplitBarTone => (index === 0 ? 'substituted' : index === 1 ? 'came-on' : 'theirs')

const ContenderName = ({ lead, name, shortName }: PlaceContender) => {
  const shown = pitchShownName(name, lead, shortName)

  return name.href === undefined ? <span>{shown}</span> : <a href={name.href}>{shown}</a>
}

/**
 * Names side by side with a middle dot between them. Each stays in one piece with its count,
 * so the line breaks between two players (dot-line.css).
 */
const Names = ({ players }: { players: readonly (PlaceContender & { starts?: number })[] }) => (
  <ul className="hf-place-contenders-names" role="list">
    {players.map((player, index) => (
      // Two players can have the same name, so an item is told by its index.
      <li key={index}>
        {index > 0 ? <Dot /> : null}
        <span className="hf-dot-part">
          <ContenderName {...player} />
          {player.starts === undefined ? null : (
            <>
              {' '}
              <span className="hf-place-contenders-count">{player.starts}</span>
            </>
          )}
        </span>
      </li>
    ))}
  </ul>
)

/**
 * For which places of a formation there was competition: for each such place a bar in parts
 * with how often each player began there, and under it their surnames with the same numbers.
 * The other places follow on one line, with only the player who began there most often. The
 * bar is hidden from a screen reader: the list of names says the same. With no place with
 * competition it draws nothing. place-contenders.css gives it its look.
 */
export const PlaceContenders = ({ className, places, settled, ...props }: PlaceContendersProps) =>
  places.length === 0 ? null : (
    <div {...props} className={classNames('hf-place-contenders', className)}>
      <Text appearance="meta">Hoe vaak ieder op die plek begon.</Text>
      {places.map((place) => (
        <div className="hf-place-contenders-place" key={place.label}>
          <h3 className="hf-place-contenders-heading">{place.label}</h3>
          <SplitBar
            numbers
            parts={place.players.map(({ starts }, index) => ({ count: starts, tone: toneOf(index) }))}
          />
          <Names players={place.players} />
        </div>
      ))}
      {settled.length === 0 ? null : (
        <div className="hf-place-contenders-place hf-place-contenders-settled">
          <h3 className="hf-place-contenders-heading">Vast op hun plek</h3>
          <Names players={settled} />
        </div>
      )}
    </div>
  )
