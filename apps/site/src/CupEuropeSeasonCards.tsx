import { Card, DataTable, type DataTableTextRow, Heading, Link, Text } from '@fansite/design-system'

import type { CupSeason, EuropeSeason, SeasonProgress } from './cup-europe-seasons'
import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { cupBySeasonCard, europeBySeasonCard } from './matchShortcuts'
import { seasonThemePath } from './season-page'
import { seasonAddress } from './seasons'

type Cell = DataTableTextRow['cells'][number]

/** The footnote of a season whose round has no name: the old European matches. */
const unnamedRound = 'Van de Europese wedstrijden tot en met 2006/07 kennen we de ronde niet.'

/** A dash for the eye, and in words for a screen reader why there is nothing. */
const dash = (words: string) => (
  <>
    <Text aria-hidden="true" as="span">
      –
    </Text>
    <Text as="span" className="hf-visually-hidden">
      {words}
    </Text>
  </>
)

/**
 * The card "De beker per seizoen" of the theme page Beker en Europa: a row for each season with
 * a cup match, the newest first, with how far we got and our last match. The season links to
 * its page Seizoen and the match to its own page, if it has one. Where the card is narrow, as
 * on a phone, the last match waits behind the button Toon meer. Under the table a sentence
 * names the seasons we have no cup match of. Without a cup match there is no card.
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
    <Card aria-labelledby={cupBySeasonCard.id}>
      <Heading anchor id={cupBySeasonCard.id} level={2}>
        {cupBySeasonCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${cupBySeasonCard.name}`}>
        <DataTable
          appearance="text"
          caption="De seizoenen van sc Heerenveen in de KNVB Beker, het nieuwste bovenaan: hoe ver we kwamen en onze laatste wedstrijd"
          columns={['Seizoen', 'Hoe ver', { more: true, name: 'Laatste wedstrijd' }]}
          rows={seasons.map((season) => ({
            cells: [progressCell(season.progress), lastMatchCell(season, matchPages)],
            header: season.season,
            href: seasonAddress(seasonThemePath, season.season, current),
          }))}
          // The seasons stand in their order, the newest first.
          sortable={false}
        />
      </DataTable.More>
      {without.length === 0 ? null : (
        <Text appearance="meta">{`Van ${listOf(without)} hebben we geen bekerwedstrijden.`}</Text>
      )}
    </Card>
  )
}

/**
 * The card "Europa per seizoen" of the theme page Beker en Europa: a row for each season with a
 * European match, the newest first, with the tournament and how far we got. The season links
 * to its page Seizoen. Where the card is narrow, the tournament waits behind the button Toon
 * meer. Without a European match there is no card.
 */
export function EuropeBySeasonCard({ current, seasons }: { current: string; seasons: readonly EuropeSeason[] }) {
  if (seasons.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={europeBySeasonCard.id}>
      <Heading anchor id={europeBySeasonCard.id} level={2}>
        {europeBySeasonCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${europeBySeasonCard.name}`}>
        <DataTable
          appearance="text"
          caption="De Europese seizoenen van sc Heerenveen, het nieuwste bovenaan: het toernooi en hoe ver we kwamen"
          columns={['Seizoen', { more: true, name: 'Toernooi' }, 'Hoe ver']}
          rows={seasons.map(({ progress, season, tournaments }) => ({
            cells: [tournaments.join(', '), progressCell(progress)],
            header: season,
            href: seasonAddress(seasonThemePath, season, current),
          }))}
          // The seasons stand in their order, the newest first.
          sortable={false}
        />
      </DataTable.More>
    </Card>
  )
}

/**
 * The last match of a season: a link to its page when it has one. A screen reader also hears
 * which season it is of, because two seasons can end with the same words.
 */
function lastMatchCell({ last, season }: CupSeason, matchPages: ReadonlyMap<string, MatchPage>): Cell {
  if (last === undefined) {
    return dash('nog niet gespeeld')
  }

  const href = matchPages.get(matchPageKey(last))?.href
  const result = <Result {...last} />

  return href === undefined ? (
    result
  ) : (
    <Link href={href}>
      {result}
      <Text as="span" className="hf-visually-hidden">{`, KNVB Beker ${season}`}</Text>
    </Link>
  )
}

/**
 * How far we got, as a cell. A round without a name is a dash with a footnote, whose text a
 * screen reader hears after the dash.
 */
function progressCell(progress: SeasonProgress): Cell {
  if (progress.kind === 'text') {
    return progress.text
  }

  return progress.kind === 'unnamed' ? { content: '–', footnote: unnamedRound, sortValue: null } : dash('onbekend')
}

/** A score, such as `2–1`, on one line: a narrow table would break it after its dash. */
const Score = ({ ours, theirs }: { ours: number; theirs: number }) => (
  <Text as="span" className="hf-data-table-whole">{`${ours}–${theirs}`}</Text>
)

/** The opponent and the result, our goals first, and the shoot-out when there was one. */
function Result({ goalsAgainst, goalsFor, opponent, penaltiesAgainst, penaltiesFor }: AllMatch) {
  // Some names from Wikipedia end with an asterisk, which would read as a footnote.
  const name = opponent.replace(/\s*\*$/u, '')

  if (goalsFor === null || goalsAgainst === null) {
    return `${name}, uitslag onbekend`
  }

  return (
    <>
      {`${name} `}
      <Score ours={goalsFor} theirs={goalsAgainst} />
      {penaltiesFor === null || penaltiesAgainst === null ? null : (
        <>
          {', '}
          <Score ours={penaltiesFor} theirs={penaltiesAgainst} />
          {' na strafschoppen'}
        </>
      )}
    </>
  )
}
