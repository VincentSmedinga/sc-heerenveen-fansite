import type { PublicGroupStandingsRow } from '@fansite/db/queries'

import { Heading, StandingsTable } from '@fansite/design-system'

/**
 * The table of the group stage of a European competition (#1405), under the matches of that
 * competition on the card: a heading with the group and the table with sc Heerenveen marked.
 * The page of Wikipedia it was read from is in the credit of the page (#2168). `rows` are the
 * rows of one competition
 * in one season, as `listGroupStandings` gives them; without a row the card shows nothing, so a
 * competition without a group table stays as it was.
 */
export function GroupStageTable({
  headingLevel = 3,
  rows,
  season,
}: {
  headingLevel?: 3 | 4
  rows: readonly PublicGroupStandingsRow[]
  season: string
}) {
  const [first] = rows

  if (first === undefined) {
    return null
  }

  return (
    <>
      <Heading level={headingLevel}>{`Tabel van ${first.groupName.toLowerCase()}`}</Heading>
      <StandingsTable
        caption={`Tabel van ${first.groupName.toLowerCase()} in de ${first.competition} van ${season}`}
        rows={rows.map((row) => ({
          club: row.club,
          played: row.played,
          points: row.points,
          position: row.position,
        }))}
      />
    </>
  )
}
