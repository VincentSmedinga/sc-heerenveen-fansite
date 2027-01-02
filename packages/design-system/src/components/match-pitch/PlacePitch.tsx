import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { List } from '../list/List'
import { PitchLines } from './PitchLines'

/** The eleven names of a place on the pitch, in the order of the pitch, from the attack. */
export const pitchPlaceNames = [
  'Linksbuiten',
  'Spits',
  'Rechtsbuiten',
  'Aanvallende middenvelder',
  'Linker middenvelder',
  'Centrale middenvelder',
  'Rechter middenvelder',
  'Verdedigende middenvelder',
  'Linksback',
  'Centrale verdediger',
  'Rechtsback',
] as const

export type PitchPlaceName = (typeof pitchPlaceNames)[number]

/**
 * Where each place stands on our half, in percent of the room inside the outline: `x` across
 * the pitch from the left and `y` down from the halfway line.
 */
const spots: Readonly<Record<PitchPlaceName, { x: number; y: number }>> = {
  'Aanvallende middenvelder': { x: 50, y: 31 },
  'Centrale middenvelder': { x: 50, y: 50 },
  'Centrale verdediger': { x: 50, y: 88 },
  'Linker middenvelder': { x: 18, y: 46 },
  Linksback: { x: 18, y: 73 },
  Linksbuiten: { x: 18, y: 12 },
  'Rechter middenvelder': { x: 82, y: 46 },
  Rechtsback: { x: 82, y: 73 },
  Rechtsbuiten: { x: 82, y: 12 },
  Spits: { x: 50, y: 12 },
  'Verdedigende middenvelder': { x: 50, y: 69 },
}

/** A place where a player began, and how often. */
export type PlacePitchPlace = {
  name: PitchPlaceName
  /** The share of his starts at this place, in whole percentages. */
  percentage: number
  /** How often he began at this place. */
  starts: number
}

export type PlacePitchProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The places, the most starts first: the list keeps this order. */
  places: readonly PlacePitchPlace[]
}

/** The largest circle is this many times as wide as a circle of 0%. */
const widest = 1.5

/**
 * How many times as wide as the smallest circle the circle of a share is. The area grows with
 * the percentage. Two circles whose shares add up to 100% or less don't touch.
 */
export const placePitchScale = (percentage: number) => Math.sqrt(1 + ((widest ** 2 - 1) * percentage) / 100)

/** The colour of a circle by the rank of its starts: places with as many share one. */
const shades = ['first', 'second', 'other'] as const

const shadeOf = (starts: number, places: readonly PlacePitchPlace[]) => {
  const more = new Set(places.filter((place) => place.starts > starts).map((place) => place.starts))

  return shades[Math.min(more.size, shades.length - 1)]!
}

/**
 * Where one player began, on our half of the pitch, upright, with our goal at the bottom: a
 * circle with the percentage at each place. The larger the share, the larger the circle, and
 * the most starts have the darkest blue.
 * Under it a list says the same places in words, so nothing is told by size or place alone. The
 * drawing is hidden from a screen reader. place-pitch.css gives it its look, on top of that of
 * the match pitch.
 */
export const PlacePitch = ({ className, places, ...props }: PlacePitchProps) => (
  <div {...props} className={classNames('hf-place-pitch', className)}>
    <div
      aria-hidden="true"
      className="hf-match-pitch-field hf-match-pitch-field-half hf-match-pitch-field-ours hf-place-pitch-field"
    >
      <PitchLines ends={['second']} />
      {places.map(({ name, percentage, starts }) => (
        <span
          className={`hf-place-pitch-spot hf-place-pitch-spot-${shadeOf(starts, places)}`}
          key={name}
          style={
            {
              '--hf-place-pitch-scale': placePitchScale(percentage).toFixed(3),
              '--hf-place-pitch-x': spots[name].x / 100,
              '--hf-place-pitch-y': spots[name].y / 100,
            } as CSSProperties
          }
        >
          {percentage}%
        </span>
      ))}
    </div>
    <List>
      {places.map(({ name, percentage, starts }) => (
        <li key={name}>
          {name}: {percentage}%, {formatNumber(starts)} keer
        </li>
      ))}
    </List>
  </div>
)
