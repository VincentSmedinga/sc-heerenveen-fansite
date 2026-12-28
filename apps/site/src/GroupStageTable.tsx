import type { PublicGroupStandingsRow } from '@fansite/db/queries'

import { Heading, StandingsTable } from '@fansite/design-system'

import type { MatchData } from './matches'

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

  // "Groep D" in a sentence is "groep D".
  const group = first.groupName.charAt(0).toLowerCase() + first.groupName.slice(1)

  return (
    <>
      <Heading level={headingLevel}>{`Tabel van ${group}`}</Heading>
      <StandingsTable
        caption={`Tabel van ${group} in de ${first.competition} van ${season}`}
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

/**
 * The pages of the season with the page of each table of a group stage, which is credited under
 * the whole page and not under its table (#2168).
 */
export function withGroupPages({ groupStandings, pages }: MatchData): MatchData['pages'] {
  const listed = new Set(pages.map((page) => page.title))
  const groups = new Map(
    groupStandings
      .filter((row) => !listed.has(row.sourcePage))
      .map((row) => [
        row.sourcePage,
        { kind: 'matches' as const, language: row.language, readAt: row.readAt, title: row.sourcePage },
      ]),
  )

  return [...pages, ...groups.values()]
}
