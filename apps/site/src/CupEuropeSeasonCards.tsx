import { Card, DataTable, type DataTableTextRow, Heading, Link, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

import type { CupSeason, EuropeSeason, SeasonProgress } from './cup-europe-seasons'
import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { bySeasonCard, resultsCardOf } from './matchShortcuts'
import { matchesPath, seasonThemePath } from './season-page'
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
 * The card "Per seizoen" of the theme page Beker: a row for each season with a cup match, the
 * newest first, with how far we got and our last match. How far is the round alone, such as
 * "Kwartfinale" (#1944), as the column says the rest. The season links to its page Seizoen and
 * the match to its own page, if it has one. Where the card is narrow, as on a phone, the last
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
            href: seasonAddress(seasonThemePath, season.season, current),
          }))}
          // The seasons stand in their order, the newest first.
          sortable={false}
        />
      </DataTable.More>
      <Legend seasons={seasons} />
      {without.length === 0 ? null : (
        <Text appearance="meta">{`Van ${listOf(without)} hebben we geen bekerwedstrijden.`}</Text>
      )}
    </Card>
  )
}

/**
 * The card "Per seizoen" of the theme page Europa: a row for each season with a
 * European match, the newest first, with the tournament and how far we got. The season links
 * to the card with its European results on Wedstrijden, of the tournament we played first
 * (#2546). Where the card is narrow, the tournament waits behind the button Toon meer. Without
 * a European match there is no card.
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
          columns={['Seizoen', { more: true, name: 'Toernooi' }, 'Hoe ver']}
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
    </Card>
  )
}

/** The address of the card with our results of a European tournament on Wedstrijden. */
const europeanResultsOf = (season: string, current: string, tournament: EuropeSeason['tournaments'][number]) =>
  `${seasonAddress(matchesPath, season, current)}#${resultsCardOf(tournament).id}`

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

/** A score, such as `2–1`, on one line: a narrow table would break it after its dash. */
const Score = ({ first, second }: { first: number; second: number }) => (
  <Text as="span" className="hf-data-table-whole">{`${first}–${second}`}</Text>
)

type ResultMatch = Pick<
  AllMatch,
  'extraTime' | 'goalsAgainst' | 'goalsFor' | 'home' | 'neutral' | 'opponent' | 'penaltiesAgainst' | 'penaltiesFor'
>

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

/**
 * The opponent and the result, the home club first, written as the lines of matches do (#1944):
 * "2–3 n.v." after extra time, and "2–2 (5–4 n.s.)" after a shoot-out, without n.v. Away,
 * "uit" comes before the result, so a win does not read as a defeat (#2374). A screen
 * reader hears the full words, "na verlenging" and "na strafschoppen", in place of the
 * abbreviations, and the line under the table gives them to the eye (see `Legend`).
 */
function Result(match: ResultMatch) {
  const { extraTime, goalsAgainst, goalsFor, home, neutral, opponent, penaltiesAgainst, penaltiesFor } = match
  // Some names from Wikipedia end with an asterisk, which would read as a footnote.
  const name = opponent.replace(/\s*\*$/u, '')

  if (goalsFor === null || goalsAgainst === null) {
    return `${name}, uitslag onbekend`
  }

  const [first, second] = homeFirst(home, goalsFor, goalsAgainst)
  const shootOut =
    penaltiesFor !== null && penaltiesAgainst !== null ? homeFirst(home, penaltiesFor, penaltiesAgainst) : undefined

  return (
    <>
      {home || neutral ? `${name} ` : `${name} uit `}
      <Score first={first} second={second} />
      {shootOut ? (
        <>
          <Text aria-hidden="true" as="span">
            {' ('}
            <Score first={shootOut[0]} second={shootOut[1]} />
            {'\u00a0n.s.)'}
          </Text>
          <Text as="span" className="hf-visually-hidden">
            {`, na strafschoppen ${shootOut[0]}–${shootOut[1]}`}
          </Text>
        </>
      ) : extraTime ? (
        <>
          <Text aria-hidden="true" as="span">
            {'\u00a0n.v.'}
          </Text>
          <Text as="span" className="hf-visually-hidden">
            , na verlenging
          </Text>
        </>
      ) : null}
    </>
  )
}
