import { Card, DescriptionList, Heading, PlayerName, Text } from '@fansite/design-system'

import type { StaffGroup } from './staff-groups'

/**
 * The card Staf on the page Spelers (#3049): a block for each function, the function beside the
 * names and each name on a line of its own, above them when they don't fit. A screen reader
 * gets the function as the term of the names. Nobody is a link: the staff have no page.
 */
export function StaffCard({ groups }: { groups: readonly StaffGroup[] }) {
  return (
    <Card aria-labelledby="staf">
      <Heading anchor id="staf" level={2}>
        Staf
      </Heading>
      <DescriptionList aligned stacked>
        {groups.map((group) => (
          <DescriptionList.Item key={group.key} term={group.label}>
            {group.people.map((person) => (
              <Text key={person.key}>
                <PlayerName givenName={person.givenName} surname={person.surname}>
                  {person.period}
                </PlayerName>
              </Text>
            ))}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    </Card>
  )
}
