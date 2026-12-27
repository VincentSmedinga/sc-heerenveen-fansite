import { Card, DataTable, type DataTableTextRow, Heading, Link, ShortMatch, Text } from '@fansite/design-system'

import type { CupSeason, EuropeSeason, SeasonProgress } from './cup-europe-seasons'
import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { DataLine } from './DataLine'
import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { bySeasonCard, resultsCardOf } from './matchShortcuts'
import { matchesPath } from './season-page'
import { seasonAddress } from './seasons'
import { shortMatchProps } from './short-match-props'

type Cell = DataTableTextRow['cells'][number]

/** The footnote of a season whose round has no name: the old European matches. */
const unnamedRound = 'Van de Europese wedstrijden tot en met 2006/07 kennen we de ronde niet.'

/** The quiet dash for the eye, and in words for a screen reader that we don't know it. */
const unknownDash = (
  <>
    <Text appearance="meta" aria-hidden="true" as="span">
      –
    </Text>
    <Text as="span" className="hf-visually-hidden">
      niet bekend
    </Text>
  </>
)

/** What a dash for how far we got means, under the table. */
const unknownProgressDash = 'Een streepje: hoe ver we kwamen weten we niet.'

/**
 * The card "Per seizoen" of the theme page Beker: a row for each season with a cup match, the
 * newest first, with how far we got and our last match. How far is the round alone, such as
 * "Kwartfinale" (#1944), as the column says the rest. The season links to the card with its
 * cup results on Wedstrijden, and the match to its own page, if it has one.
 * Where the card is narrow, as on a phone, the last
 * match waits behind the button Toon meer. Under the table a line gives the full words of the
 * abbreviations in it, and a sentence names the seasons we have no cup match of. Without a cup
 * match there is no card.
 */
export function CupBySeasonCard({
  current,
  matchPages,
  seasons,
  without,
}: {
  current: string
  /** The pages of the last matches, by `matchPageKey`. */
  matchPages: ReadonlyMap<string, MatchPage>
  seasons: readonly CupSeason[]
  /** The seasons without a cup match, the oldest first (see `seasonsWithoutCup`). */
  without: readonly string[]
}) {
  if (seasons.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={bySeasonCard.id}>
      <Heading anchor id={bySeasonCard.id} level={2}>
        {bySeasonCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${bySeasonCard.name}`}>
        <DataTable
          appearance="text"
          caption="De seizoenen van sc Heerenveen in de KNVB Beker, het nieuwste bovenaan: hoe ver we kwamen en onze laatste wedstrijd"
          columns={['Seizoen', 'Hoe ver', { more: true, name: 'Laatste wedstrijd' }]}
          rows={seasons.map((season) => ({
            cells: [
              progressCell(season.outIn === undefined ? season.progress : { kind: 'text', text: season.outIn }),
              lastMatchCell(season, matchPages),
            ],
            header: season.season,
            href: cupResultsOf(season, current),
            linkPrefix: 'Uitslagen in de beker van',
          }))}
          // The seasons stand in their order, the newest first.
          sortable={false}
        />
      </DataTable.More>
      <Legend seasons={seasons} />
      {seasons.some((season) => season.outIn === undefined && season.progress.kind === 'unknown') && (
        <Text appearance="meta">{unknownProgressDash}</Text>
      )}
      <DataLine
        limits={['alleen de beker']}
        missing={[without.length > 0 && `Van ${listOf(without)} hebben we geen bekerwedstrijden.`]}
      />
    </Card>
  )
}

/**
 * The card "Per seizoen" of the theme page Europa: a row for each season with a
 * European match, the newest first, with the tournament and how far we got. The season links
 * to the card with its European results on Wedstrijden, of the tournament we played first
 * (#2546). On most phones all three columns fit; where the card is too narrow for them, the
 * tournament waits behind the button Toon meer (#2721). Without a European match there is no
 * card.
 */
export function EuropeBySeasonCard({ current, seasons }: { current: string; seasons: readonly EuropeSeason[] }) {
  if (seasons.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={bySeasonCard.id}>
      <Heading anchor id={bySeasonCard.id} level={2}>
        {bySeasonCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${bySeasonCard.name}`}>
        <DataTable
          appearance="text"
          caption="De Europese seizoenen van sc Heerenveen, het nieuwste bovenaan: het toernooi en hoe ver we kwamen"
          columns={['Seizoen', { more: 'narrowest', name: 'Toernooi' }, 'Hoe ver']}
          rows={seasons.flatMap(({ progress, season, tournaments }, index): DataTableTextRow[] => {
            const row = {
              cells: [tournaments.join(', '), progressCell(progress)],
              header: season,
              href: europeanResultsOf(season, current, tournaments[0]!),
            }
            const older = seasons[index + 1]?.season

            // Seasons without Europe between this one and the one under it get a row (#2016).
            return older === undefined || seasonAfter(older, 1) === season
              ? [row]
              : [row, { cells: [], gap: true, header: skippedWords(older, season) }]
          })}
          // The seasons stand in their order, the newest first, with the gaps between them.
          sortable={false}
        />
      </DataTable.More>
      {seasons.some(({ progress }) => progress.kind === 'unknown') && (
        <Text appearance="meta">{unknownProgressDash}</Text>
      )}
      <DataLine limits={['alleen Europa']} />
    </Card>
  )
}

/**
 * The address of the card with our results in the cup of a season on Wedstrijden. A season
 * without a played cup match has no such card yet, so its link goes to the page.
 */
const cupResultsOf = ({ last, season }: CupSeason, current: string) =>
  `${seasonAddress(matchesPath, season, current)}${last === undefined ? '' : `#${resultsCardOf('KNVB Beker').id}`}`

/** The address of the card with our results of a European tournament on Wedstrijden. */
const europeanResultsOf = (season: string, current: string, tournament: EuropeSeason['tournaments'][number]) =>
  `${seasonAddress(matchesPath, season, current)}#${resultsCardOf(tournament).id}`

/**
 * The last match of a season: a link to its page when it has one. A screen reader also hears
 * which season it is of, because two seasons can end with the same words.
 */
function lastMatchCell({ last, season }: CupSeason, matchPages: ReadonlyMap<string, MatchPage>): Cell {
  if (last === undefined) {
    return 'Nog niet gespeeld'
  }

  const href = matchPages.get(matchPageKey(last))?.href

  // Without a score there is no `ShortMatch`: the words say it, with the link around them.
  if (last.goalsFor === null || last.goalsAgainst === null) {
    const { opponent, venue } = { opponent: shortMatchProps(last).opponent, venue: venueOf(last) }
    const words = `${opponent} ${venue}, uitslag onbekend`

    return href === undefined ? (
      words
    ) : (
      <Link href={href}>
        {words}
        <Text as="span" className="hf-visually-hidden">{`, KNVB Beker ${season}`}</Text>
      </Link>
    )
  }

  return <ShortMatch {...shortMatchProps(last)} href={href} linkContext={`KNVB Beker ${season}`} />
}

/** Where we played, as `ShortMatch` says it. */
const venueOf = ({ home, neutral }: AllMatch) => (neutral ? 'neutraal' : home ? 'thuis' : 'uit')

type ResultMatch = Pick<AllMatch, 'penaltiesAgainst' | 'penaltiesFor'>

/**
 * How far we got, as a cell: the quiet dash when we don't know it. A round without a name has
 * a footnote with the reason, whose text a screen reader hears after the dash.
 */
function progressCell(progress: SeasonProgress): Cell {
  if (progress.kind === 'text') {
    return progress.text
  }

  return progress.kind === 'unnamed' ? { content: unknownDash, footnote: unnamedRound, sortValue: null } : unknownDash
}

/** The season `count` seasons after a season: `2003/04` one after `2002/03`. */
function seasonAfter(season: string, count: number) {
  const start = Number(season.slice(0, 4)) + count

  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

/**
 * What a screen reader hears for the seasons without Europe between two European ones: "geen
 * Europees voetbal in 2003/04", or "van 2003/04 tot en met 2008/09" for more than one.
 */
function skippedWords(older: string, newer: string) {
  const first = seasonAfter(older, 1)
  const last = seasonAfter(newer, -1)

  return first === last ? `geen Europees voetbal in ${first}` : `geen Europees voetbal van ${first} tot en met ${last}`
}

const hasShootOut = ({ penaltiesAgainst, penaltiesFor }: ResultMatch) =>
  penaltiesFor !== null && penaltiesAgainst !== null

/**
 * The full words of the abbreviations in the column Laatste wedstrijd, and nothing when there
 * are none: a title only shows under a mouse, so the words are text, as under the lines of
 * matches (see `MatchLegend`).
 */
function Legend({ seasons }: { seasons: readonly CupSeason[] }) {
  const results = seasons.flatMap(({ last }) =>
    last === undefined || last.goalsFor === null || last.goalsAgainst === null ? [] : [last],
  )
  const legend = [
    results.some((match) => match.extraTime && !hasShootOut(match)) && 'n.v. na verlenging',
    results.some(hasShootOut) && 'n.s. na strafschoppen',
  ].filter((part) => part !== false)

  return legend.length > 0 ? <Text appearance="meta">{legend.join(', ')}</Text> : null
}
