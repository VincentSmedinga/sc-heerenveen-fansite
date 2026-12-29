import { WinnerMark } from './WinnerMark'

/**
 * The mark of an Uitblinker with the word "uitblinker", as one item of a quiet line behind a
 * name or a match, such as a goal or a card. Put a `Dot` before it. The two stay on one line.
 * The mark is hidden from a screen reader, so it hears the word once. winner.css gives it its
 * look.
 */
export function WinnerWord() {
  return (
    <span className="hf-meta hf-winner-word">
      <WinnerMark /> uitblinker
    </span>
  )
}

WinnerWord.displayName = 'Winner.Word'
