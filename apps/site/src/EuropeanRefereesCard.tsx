import { Card, Heading, RefereeList, type RefereeListReferee, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { matchKey } from './all-time-players'
import { DataLine, missingData } from './DataLine'
import { type EuropeanReferee, recentRefereeCount } from './european-referees'
import { ListLink } from './ListPage'
import { formatShortDay } from './match-format'
import { europeanRefereesCard } from './matchShortcuts'
import { europeRefereesPath } from './season-page'
import { shortMatchProps } from './short-match-props'

/** The referees as the list of the design system shows them, with a link to each match page. */
export const refereeListOf = (
  referees: readonly EuropeanReferee[],
  reportHrefs: ReadonlyMap<string, string>,
): RefereeListReferee[] =>
  referees.map(({ country, givenName, matches, name, surname, years }) => ({
    country,
    givenName: givenName ?? undefined,
    id: name,
    matches: matches.map((match) => {
      const id = matchKey(match.season, match.competition, match.round)
      const href = reportHrefs.get(id)
      const day = formatShortDay(match.matchDate)

      return {
        competition: match.competition,
        date: match.matchDate,
        dateText: day,
        id,
        // The name of a link ends with the day, which tells two like results apart.
        match: { ...shortMatchProps(match), ...(href === undefined ? {} : { href, linkContext: day }) },
      }
    }),
    surname,
    years,
  }))

/**
 * The card "Scheidsrechters in Europa" of the theme page Rondom (#2243): the referees of our
 * European matches with their flag and the matches under each, the one who had us last first.
 * With `top`, for all seasons, it shows the first `recentRefereeCount` and, when there are
 * more, ends with the link to the page that has them all. Without a European match with a
 * referee there is no card. It has no button for an image: it is a list to open.
 */
export function EuropeanRefereesCard({
  known,
  played,
  referees,
  reportHrefs,
  top = false,
}: {
  known: number
  played: number
  referees: readonly EuropeanReferee[]
  reportHrefs: ReadonlyMap<string, string>
  top?: boolean
}) {
  if (referees.length === 0) {
    return null
  }

  const shown = top ? referees.slice(0, recentRefereeCount) : referees
  const more = shown.length < referees.length

  return (
    <Card aria-labelledby={europeanRefereesCard.id}>
      <Heading anchor id={europeanRefereesCard.id} level={2}>
        {europeanRefereesCard.name}
      </Heading>
      <RefereeList referees={refereeListOf(shown, reportHrefs)} />
      <DataLine
        missing={[
          more && `De ${formatNumber(recentRefereeCount)} die ons het laatst floten.`,
          missingData(known, played, 'de scheidsrechter'),
        ]}
      />
      {more ? (
        <ListLink competition="all" path={europeRefereesPath}>
          {`Alle ${formatNumber(referees.length)} scheidsrechters in Europa`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/** The list page: every referee without a heading, or a sentence when we know none. */
export function EuropeanRefereesList({
  known,
  played,
  referees,
  reportHrefs,
}: {
  known: number
  played: number
  referees: readonly EuropeanReferee[]
  reportHrefs: ReadonlyMap<string, string>
}) {
  if (referees.length === 0) {
    return <Text>We kennen nog geen scheidsrechter van een Europese wedstrijd.</Text>
  }

  return (
    <>
      <RefereeList referees={refereeListOf(referees, reportHrefs)} />
      <DataLine missing={[missingData(known, played, 'de scheidsrechter')]} />
    </>
  )
}
