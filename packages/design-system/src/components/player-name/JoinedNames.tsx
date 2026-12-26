import { Fragment, type Key, type ReactNode } from 'react'

/**
 * Names in one line, separated by commas, such as the players who share a place. Each comma
 * stays with the name before it, so a line never starts with a comma: a name with a link is a
 * block in the line (see player-name.css), and the line could break before the comma that
 * follows it. A long name still breaks inside itself. Each name has a key, such as the id of
 * the player, and can hold more than the name, such as how often (`2×`). What closes the
 * sentence, such as a full stop, goes in `end`: it stays with the last name, like a comma.
 */
export const JoinedNames = ({ end, names }: { end?: string; names: readonly { key: Key; name: ReactNode }[] }) =>
  names.map(({ key, name }, index) =>
    index === names.length - 1 ? (
      <Fragment key={key}>
        {end === undefined ? (
          name
        ) : (
          <span className="hf-joined-name">
            {name}
            {end}
          </span>
        )}
      </Fragment>
    ) : (
      <Fragment key={key}>
        <span className="hf-joined-name">{name},</span>{' '}
      </Fragment>
    ),
  )
