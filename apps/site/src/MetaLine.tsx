import type { ReactNode } from 'react'

import { DotLine, Text } from '@fansite/design-system'

/**
 * The second line of an item of a list, in small quiet letters: its parts with a middle dot
 * between them. A screen reader gets a comma instead of the dot. See `DotLine`.
 */
export function MetaLine({ parts }: { parts: readonly ReactNode[] }) {
  return (
    <Text appearance="meta">
      <DotLine parts={parts} spoken="," />
    </Text>
  )
}
