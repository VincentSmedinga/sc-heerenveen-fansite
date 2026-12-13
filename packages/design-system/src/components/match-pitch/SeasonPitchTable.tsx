import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { PlayerName } from '../player-name/PlayerName'
import { TableScroll } from '../table-scroll/TableScroll'
import { type SeasonPitchStarter } from './SeasonPitch'

/** A place with everyone who started there, who did so most often first. */
export type SeasonPitchTablePlace = {
  /** The name of the place, such as `Linksbuiten`: the heading of its rows. */
  label: string
  players: readonly Pick<SeasonPitchStarter, 'name' | 'percentage' | 'starts'>[]
}

export type SeasonPitchTableProps = Omit<ComponentPropsWithoutRef<'table'>, 'children'> & {
  /** The caption, which only a screen reader hears, such as "Wie er per plek begon". */
  caption: string
  /** The places, from the goalkeeper to the striker, each line from left to right. */
  places: readonly SeasonPitchTablePlace[]
}

/**
 * The facts of a season pitch as a table: a group of rows for each place, headed by the name of
 * the place, with each player who started there, the number of times and the share. A player
 * with a page is a link. It does not sort, because the rows stand by place. In a block that is
 * too narrow for it, such as with large text on a phone, the table scrolls on its own.
 * season-pitch.css gives it its look.
 */
export const SeasonPitchTable = ({ caption, className, places, ...props }: SeasonPitchTableProps) => (
  <TableScroll className="hf-table-block" label={caption}>
    <table {...props} className={classNames('hf-season-pitch-table', className)}>
      <caption className="hf-visually-hidden">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Speler</th>
          <th className="hf-numeric" scope="col">
            Basis
          </th>
          <th className="hf-numeric" scope="col">
            Aandeel
          </th>
        </tr>
      </thead>
      {places.map((place) => (
        <tbody key={place.label}>
          <tr>
            <th colSpan={3} scope="rowgroup">
              {place.label}
            </th>
          </tr>
          {place.players.map((player, index) => (
            // Two players of a place can have the same name, so a row is told by its index.
            <tr key={index}>
              <th scope="row">
                <PlayerName givenName={player.name.givenName} href={player.name.href} surname={player.name.surname} />
              </th>
              <td className="hf-numeric">{player.starts}</td>
              <td className="hf-numeric">{player.percentage}%</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  </TableScroll>
)
