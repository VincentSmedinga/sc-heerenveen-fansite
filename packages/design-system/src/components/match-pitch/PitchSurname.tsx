import { Fragment, type ReactNode } from 'react'

import { classNames } from '../classNames'

/** A word before a surname that stays with it, such as `van`, `de` or an initial. */
const prefix =
  /^(?:van|de|den|der|het|'t|’t|ten|ter|te|op|in|el|al|le|la|da|das|di|do|dos|del|della|von|zu|ben|bin|abu|\p{L}\.)$/iu

/**
 * The words of a name as they stand under a disc, with a prefix or an initial kept with the
 * word after it: "Van den Berg" is one, so it doesn't break between "Van" and "den".
 */
export const nameWords = (name: string) =>
  name.split(' ').reduce<string[]>((words, part) => {
    const last = words.at(-1)

    if (last !== undefined && last.split(' ').every((word) => prefix.test(word))) {
      words[words.length - 1] = `${last} ${part}`
    } else {
      words.push(part)
    }

    return words
  }, [])

/**
 * The most letters of a word in a surname of ours, such as "Constantinovici". A longer one may
 * break on a lying pitch, where a whole one would run over its neighbours (#2794).
 */
const longestWholeWord = 15

/**
 * A name under a disc, with what follows it (`children`, such as a share). Each word is a box
 * of its own that is as wide as the word, so a player is never narrower than it: it breaks only
 * when it is wider than the pitch (pitch-player.css). The text is the name itself. A `mark`
 * stands after the last word, in one box with it, so they never part.
 */
export const PitchSurname = ({
  children,
  className,
  mark,
  name,
}: {
  children?: ReactNode
  className?: string
  mark?: ReactNode
  name: string
}) => {
  const words = nameWords(name)
  const long = name.split(/[ -]/u).some((part) => part.length > longestWholeWord)
  const classes = classNames('hf-pitch-player-surname', long && 'hf-pitch-player-surname-long', className)

  if (words.length === 1 && children === undefined && mark === undefined) {
    return <span className={classes}>{name}</span>
  }

  return (
    <span className={classNames(classes, 'hf-pitch-player-words')}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          {index === 0 ? null : ' '}
          {index === words.length - 1 && mark !== undefined ? (
            <span className="hf-pitch-player-marked">
              <span className="hf-pitch-player-word">{word}</span>
              {mark}
            </span>
          ) : (
            <span className="hf-pitch-player-word">{word}</span>
          )}
        </Fragment>
      ))}
      {children === undefined ? null : <> {children}</>}
    </span>
  )
}
