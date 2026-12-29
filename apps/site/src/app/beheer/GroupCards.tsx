import { Card, Heading, Link, List, Page, Strong, Text } from '@fansite/design-system'

/** A group of screens of the menu, as a card on the start of the admin. */
export type GroupCard = {
  /** The lists of what is missing, under a heading Kwaliteit. Only Voetbal has them. */
  quality?: readonly LinkRow[]
  rows: readonly LinkRow[]
  title: string
}

/** A link to a screen or a list, with one line under it that says what is there. */
export type LinkRow = { href: string; name: string; note: string }

/** A link of the start of the admin is at least 24 pixels high, so it is easy to hit. */
export const linkStyle = { display: 'inline-block', minHeight: '1.5rem' } as const

// Between two cards stands the extra large step, side by side and under each other. The gaps
// make that space, so the cards and the pairs have none of the flow (hf-space-end-0).
// Two pairs of cards side by side where there is room, and each pair two columns where there is
// room: four columns on a wide screen, two on a tablet and one on a phone. Three never fit.
const pairsStyle = { alignItems: 'start', display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-xl)' } as const

const pairStyle = {
  alignItems: 'start',
  display: 'grid',
  flex: '1 1 28rem',
  gap: 'var(--hf-space-xl)',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(13rem, 100%), 1fr))',
} as const

/** The anchor on the heading of the card of a group. */
export const groupId = (title: string) => `groep-${title.toLowerCase()}`

/**
 * The screens of the admin as lists of links, one white card for each group of the menu.
 * Without `grouped`, as for an author, all screens stand in one card without headings.
 */
export function GroupCards({ grouped, groups }: { grouped: boolean; groups: readonly GroupCard[] }) {
  if (!grouped) {
    return (
      <Card as="div">
        <Rows rows={groups.flatMap((group) => group.rows)} />
      </Card>
    )
  }

  return (
    <Page.Cell style={pairsStyle}>
      {[groups.slice(0, 2), groups.slice(2)].map((pair) => (
        <Page.Cell className="hf-space-end-0" key={pair[0]?.title} style={pairStyle}>
          {pair.map(({ quality, rows, title }) => {
            const id = groupId(title)

            return (
              <Card aria-labelledby={id} className="hf-space-end-0" key={title}>
                <Heading id={id} level={2}>
                  {title}
                </Heading>
                <Rows labelledBy={id} rows={rows} />
                {quality === undefined ? null : (
                  <>
                    <Heading id={`${id}-kwaliteit`} level={3}>
                      Kwaliteit
                    </Heading>
                    <Rows labelledBy={`${id}-kwaliteit`} rows={quality} />
                  </>
                )}
              </Card>
            )
          })}
        </Page.Cell>
      ))}
    </Page.Cell>
  )
}

function Rows({ labelledBy, rows }: { labelledBy?: string; rows: readonly LinkRow[] }) {
  return (
    <List aria-labelledby={labelledBy} lines role="list">
      {rows.map(({ href, name, note }) => (
        <List.Item key={href}>
          <Strong>
            <Link href={href} style={linkStyle}>
              {name}
            </Link>
          </Strong>
          <Text appearance="meta">{note}</Text>
        </List.Item>
      ))}
    </List>
  )
}
