import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { PitchLines } from './PitchLines'

export type PitchSketchLine = 'aanvaller' | 'keeper' | 'middenvelder' | 'verdediger'

/** A player in one of the places. */
export type PitchSketchPlayer = {
  /** The line he plays on. It puts his disc on the pitch and the text alternative names it. */
  line: PitchSketchLine
  /** The whole name, which a screen reader hears. */
  name: string
  /**
   * Text that says he does not count, such as "telt niet mee". His disc is then open with a
   * dashed rim and his name is struck through, so the strike-through is not the only sign on
   * the grass, and the text alternative says it in words.
   */
  note?: string | undefined
  /** His shirt number, or `null` for a player without one: the disc then has no figure. */
  shirtNumber: null | number
  /** The name that stands under his disc, such as the surname. */
  shortName: string
}

export type PitchSketchProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** What the pitch shows, for a screen reader, such as "Je vier op het veld". */
  label: string
  /** The places, in order. A place without a player is `null`. */
  places: readonly (null | PitchSketchPlayer)[]
}

/** How far along the half a line stands, in percent from our goal line. */
const alongHalf: Record<PitchSketchLine, number> = { aanvaller: 76, keeper: 10, middenvelder: 56, verdediger: 37 }

/** Where the players of one line stand across the pitch, in percent, in the order given. */
const across = (index: number, count: number) => {
  if (count === 2) {
    return index === 0 ? 28 : 72
  }

  return ((index * 2 + 1) * 50) / count
}

/**
 * The sentence a screen reader hears for a place, such as "Bram Visser, verdediger,
 * rugnummer 4" or "Plek 4, nog te kiezen". A player without a shirt number has no word about
 * the number, and the note of a player who does not count comes last.
 */
export function pitchSketchSentence(place: null | PitchSketchPlayer, number: number): string {
  if (place === null) {
    return `Plek ${number}, nog te kiezen`
  }

  return [place.name, place.line, place.shirtNumber === null ? undefined : `rugnummer ${place.shirtNumber}`, place.note]
    .filter((part) => part !== undefined && part !== '')
    .join(', ')
}

/**
 * The spot of each place on the half pitch, in percent: `x` from our goal line to the halfway
 * line and `y` across. One player on a line stands in the middle and two at 28% and 72%, in
 * the order of the places. A place without a player has no spot.
 */
export function pitchSketchSpots(places: readonly (null | Pick<PitchSketchPlayer, 'line'>)[]) {
  return places.map((place, index) => {
    if (place === null) {
      return null
    }

    const before = places.slice(0, index).filter((other) => other?.line === place.line).length
    const count = places.filter((other) => other?.line === place.line).length

    return { x: alongHalf[place.line], y: across(before, count) }
  })
}

/**
 * A few players on a small half pitch that lies down, with our goal on the left. Each player
 * is a disc with his shirt number on his line, and his name stands under it on the grass. The
 * pitch has the grass and the lines of `MatchPitch`, at the same scale. It is one picture for a
 * screen reader: its text alternative is the `label` and then one sentence for each place
 * (`pitchSketchSentence`), so the line he plays on and a player who does not count are known
 * without the drawing. With much larger text there is no room on the grass for the names, so
 * they stand under the pitch in one column instead, for the eye only. The component knows
 * nothing of the rules of a game: it shows the places it is given. pitch-sketch.css gives it
 * its look.
 */
export const PitchSketch = ({ className, label, places, ...props }: PitchSketchProps) => {
  const spots = pitchSketchSpots(places)
  const alternative = `${label}: ${places.map((place, index) => pitchSketchSentence(place, index + 1)).join('; ')}`

  return (
    <div {...props} className={classNames('hf-pitch-sketch', className)}>
      <div aria-label={alternative} className="hf-match-pitch-field hf-pitch-sketch-field" role="img">
        <PitchLines ends={['first']} />
        {places.map((place, index) => {
          const spot = spots[index]

          return place === null || spot === null || spot === undefined ? null : (
            <span
              aria-hidden="true"
              className="hf-pitch-sketch-player"
              key={index}
              style={{ insetBlockStart: `${spot.y}%`, insetInlineStart: `${spot.x}%` }}
            >
              <span
                className={classNames('hf-pitch-sketch-disc', place.note ? 'hf-pitch-sketch-disc-struck' : undefined)}
              >
                {place.shirtNumber}
              </span>
              <span className="hf-pitch-sketch-name" data-struck={place.note ? '' : undefined}>
                {place.shortName}
              </span>
            </span>
          )
        })}
      </div>
      <ul aria-hidden="true" className="hf-pitch-sketch-fallback" role="list">
        {places.map((place, index) => (
          <li key={index}>
            <span
              className={classNames(
                'hf-pitch-sketch-disc',
                place === null && 'hf-pitch-sketch-disc-empty',
                place?.note ? 'hf-pitch-sketch-disc-struck' : undefined,
              )}
            >
              {place?.shirtNumber}
            </span>
            <span className="hf-pitch-sketch-text">
              {place === null ? (
                <span className="hf-meta">nog te kiezen</span>
              ) : (
                <>
                  <span className="hf-pitch-sketch-label" data-struck={place.note ? '' : undefined}>
                    {place.shortName}
                  </span>
                  <span className="hf-meta">{place.note ?? place.line}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
