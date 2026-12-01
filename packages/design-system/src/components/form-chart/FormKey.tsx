import type { ReactNode } from 'react'

import { classNames } from '../classNames'
import { tableColumns } from '../table-columns'
import { Text } from '../text/Text'
import { type PointsPerWin } from './form'

/**
 * The key to the letters of a form chart: W for winst (3 punten, or 2 with `pointsPerWin`),
 * G for gelijk (1) and V for verlies (0). The letters are the signs of a result, as in
 * `MarkRow`, and the words are those of the columns of the tables, so the two agree. It is
 * the part that `FormChart` and `FormTimeline` share, and it is not exported by itself.
 * `children` is more text in the same paragraph, after the key.
 */
export const FormKey = ({
  children,
  className,
  pointsPerWin = 3,
}: {
  children?: ReactNode
  className?: string
  pointsPerWin?: PointsPerWin
}) => (
  <Text appearance="meta" className={classNames('hf-form-key', className)}>
    <b>W</b> {tableColumns.won.name} ({pointsPerWin} punten), <b>G</b> {tableColumns.drawn.name} (1), <b>V</b>{' '}
    {tableColumns.lost.name} (0).
    {children !== undefined && <> {children}</>}
  </Text>
)
