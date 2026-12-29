import { type ReactNode } from 'react'

import { WinnerMark } from '../winner/WinnerMark'

/**
 * A name in a list of players, with the mark of an Uitblinker before it when `marked`. The mark
 * sits in the padding at the start of the name, so the two never part at the end of a line. The
 * mark is hidden from a screen reader: the list says the word. pitch-player.css gives it its
 * look.
 */
export const UitblinkerName = ({ children, marked = false }: { children: ReactNode; marked?: boolean | undefined }) =>
  marked ? (
    <span className="hf-uitblinker-name">
      <WinnerMark />
      {children}
    </span>
  ) : (
    children
  )
