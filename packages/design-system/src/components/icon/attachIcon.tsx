import { Children, type ReactNode } from 'react'

/**
 * Puts an icon in front of or behind some content and keeps it with the word next to it. The
 * icon and the letter of that word next to it go in a group that does not break (`hf-icon-head`
 * or `hf-icon-tail`, see icon.css), so the icon never ends up alone on a line. The word around
 * the group goes in a span that may break anywhere (`hf-icon-word`), but only when the word
 * does not fit on a line of its own, as with large text at 320 pixels wide: a word that fits
 * stays whole, and the line breaks before it. So the icon stays inside its button or card.
 *
 * That needs text at the edge: the last child behind, the first child in front. A string is
 * split at its last or first space. Other content, such as an element, takes the icon alone in
 * its group; it can then end up on a line of its own, so end a link with text.
 *
 * `keep` says whether the word goes in a span that may break (`word`), or only its letter next
 * to the icon in the group (`letter`): the rest of the word then breaks by the rules of its own
 * element, as for an email address or a heading.
 */
export const attachIcon = (
  children: ReactNode,
  icon: ReactNode,
  place: 'after' | 'before',
  keep: 'letter' | 'word' = 'word',
): ReactNode => {
  const nodes = Children.toArray(children)

  if (place === 'after') {
    const last = nodes.at(-1)
    const split = typeof last === 'string' ? /^([\s\S]*?)(\S*)(\S)\s*$/u.exec(last) : null
    // `rest` is the text before the word, `word` the word without its last letter.
    const [rest, word] = keep === 'word' ? [split?.[1], split?.[2]] : [`${split?.[1] ?? ''}${split?.[2] ?? ''}`, '']
    const group = (
      <span className="hf-icon-tail" key="icon">
        {split?.[3]}
        {icon}
      </span>
    )

    return [
      ...nodes.slice(0, split ? -1 : undefined),
      split ? rest || undefined : undefined,
      split && keep === 'word' ? (
        <span className="hf-icon-word" key="word">
          {word}
          {group}
        </span>
      ) : (
        group
      ),
    ]
  }

  const first = nodes[0]
  const split = typeof first === 'string' ? /^\s*(\S)(\S*)([\s\S]*)$/u.exec(first) : null
  const [word, rest] = keep === 'word' ? [split?.[2], split?.[3]] : ['', `${split?.[2] ?? ''}${split?.[3] ?? ''}`]
  const group = (
    <span className="hf-icon-head" key="icon">
      {icon}
      {split?.[1]}
    </span>
  )

  return [
    split && keep === 'word' ? (
      <span className="hf-icon-word" key="word">
        {group}
        {word}
      </span>
    ) : (
      group
    ),
    split ? rest || undefined : undefined,
    ...nodes.slice(split ? 1 : 0),
  ]
}
