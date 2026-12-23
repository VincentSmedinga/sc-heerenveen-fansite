import { Card, Heading, Link, List, Strong, Text } from '@fansite/design-system'

export type ListsCardProps = {
  /** The other lists and actions: the link, its name and one line that says what is there. */
  lists: readonly { href: string; name: string; note: string }[]
}

/**
 * The card "Andere lijsten" beside a short list of the admin (issue 2422): the other lists and
 * actions, so no link or form stands loose around the list.
 */
export function ListsCard({ lists }: ListsCardProps) {
  return (
    <Card aria-labelledby="andere-lijsten-kop">
      <Heading id="andere-lijsten-kop" level={2}>
        Andere lijsten
      </Heading>
      <List lines role="list">
        {lists.map(({ href, name, note }) => (
          <List.Item key={href}>
            <Strong>
              <Link href={href}>{name}</Link>
            </Strong>
            <Text appearance="meta">{note}</Text>
          </List.Item>
        ))}
      </List>
    </Card>
  )
}
