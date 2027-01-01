import type { Database } from '@fansite/db/client'
import type { SquadCompletenessLevel } from '@fansite/db/schema'

import { squadCompleteness } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { firstCoverageSeason, seasonsBetween } from '@fansite/db/season-coverage'

import type { readMatchGaps } from './quality-table'

import { clubCountryListPath, countClubsWithoutCountry } from './club-country'
import { countNameGroups } from './namesakes'
import { namesQualityPath, personGapColumns, personQualityPath, readPersonGaps } from './person-table'
import { plural } from './plural'
import { matchQualityPath, stadiumQualityPath } from './quality'
import { type GapColumn, type MatchLack, misses } from './quality-table'
import { readStadiumGaps } from './stadium-quality'

// What Voetbal › Gegevens shows (issue 3061): the work lists with what each misses, and for
// each season how many matches miss each thing.

/** A work list: its link and the line under it that says what is missing. */
export type WorkList = { href: string; name: string; note: string }

const nothing = 'niets ontbreekt'

const personWords: Record<(typeof personGapColumns)[number]['key'], string> = {
  geboren: 'zonder geboortedatum',
  land: 'zonder land',
  linie: 'zonder linie',
  naam: 'zonder voornaam',
  wikipedia: 'zonder Wikipedia-pagina',
}

/**
 * The five lists with what waits in each. The counts are read one after the other, never many
 * at once (issue 2406).
 */
export async function readWorkLists(db: Database, matchGaps: Awaited<ReturnType<typeof readMatchGaps>>) {
  const persons = await readPersonGaps(db)
  const names = await countNameGroups(db)
  const stadiums = await readStadiumGaps(db)
  const withoutCountry = (await countClubsWithoutCountry(db)).total

  const matchTotal = matchGaps.reduce(
    (sum, match) => sum + Object.values(match.gaps).reduce((inMatch, gap) => inMatch + gap.total, 0),
    0,
  )
  const personNote = personGapColumns
    .map(({ key }) => ({ key, total: persons.filter((person) => person.gaps[key] === true).length }))
    .filter(({ total }) => total > 0)
    .map(({ key, total }) => `${total} ${personWords[key]}`)
  const stadiumNote = [
    [stadiums.withoutWikidata.length, 'zonder Wikidata-nummer'],
    [stadiums.withoutCoordinates.length, 'zonder coördinaten'],
    [stadiums.withoutAddress.length, 'zonder adres'],
    [stadiums.clubsWithoutGround.length, 'zonder thuisveld'],
  ]
    .filter(([total]) => total !== 0)
    .map(([total, words]) => `${total} ${words}`)

  return [
    {
      href: matchQualityPath,
      name: 'Kwaliteit van wedstrijden',
      note: matchTotal === 0 ? nothing : plural(matchTotal, 'ontbrekend gegeven', 'ontbrekende gegevens'),
    },
    { href: personQualityPath, name: 'Kwaliteit van personen', note: personNote.join(', ') || nothing },
    {
      href: namesQualityPath,
      name: 'Namen die op elkaar lijken',
      note: names === 0 ? 'niets na te kijken' : plural(names, 'groep namen', 'groepen namen'),
    },
    { href: stadiumQualityPath, name: 'Stadions en clubs', note: stadiumNote.join(', ') || nothing },
    {
      href: clubCountryListPath,
      name: 'Clubs zonder land',
      note: withoutCountry === 0 ? nothing : plural(withoutCountry, 'club', 'clubs'),
    },
  ] satisfies WorkList[]
}

/** The columns of the table, with what a number of it counts. */
export const seasonColumns = [
  { key: 'uitslag', letter: 'U', name: 'Uitslag', without: 'zonder uitslag' },
  { key: 'opstelling', letter: 'O', name: 'Opstelling', without: 'zonder opstelling' },
  { key: 'doelpunten', letter: 'D', name: 'Doelpunten', without: 'met ontbrekende doelpunten' },
  { key: 'kaarten', letter: 'K', name: 'Kaarten', without: 'zonder kaarten' },
  { key: 'toeschouwers', letter: 'T', name: 'Toeschouwers', without: 'zonder toeschouwers' },
  { key: 'scheidsrechter', letter: 'S', name: 'Scheidsrechter', without: 'zonder scheidsrechter' },
] as const satisfies readonly { key: GapColumn | MatchLack; letter: string; name: string; without: string }[]

/** One row of the table: a season, its squad and the matches that miss each column. */
export type SeasonRow = {
  counts: Record<(typeof seasonColumns)[number]['key'], number>
  season: string
  squad: SquadWord
}

/** How complete the squad of a season is, as the table says it. */
export type SquadWord = 'Bijna' | 'Compleet' | 'Deels'

/** Every season since 1990/91, the newest first. */
export async function readSeasonRows(
  db: Pick<Database, 'select'>,
  matchGaps: Awaited<ReturnType<typeof readMatchGaps>>,
  now = new Date(),
): Promise<SeasonRow[]> {
  const squads = await db
    .select({ level: squadCompleteness.level, season: squadCompleteness.season })
    .from(squadCompleteness)
  const levelOf = new Map(squads.map((row) => [row.season, row.level]))

  return seasonsBetween(firstCoverageSeason, seasonOf(now))
    .reverse()
    .map((season) => {
      const matches = matchGaps.filter((match) => match.season === season)

      return {
        counts: Object.fromEntries(
          seasonColumns.map(({ key }) => [key, matches.filter((match) => misses(match, key)).length]),
        ) as SeasonRow['counts'],
        season,
        squad: squadWord(levelOf.get(season)),
      }
    })
}

/** The levels `weinig` and `onbekend`, and a season without a squad, count as Deels. */
export function squadWord(level: SquadCompletenessLevel | undefined): SquadWord {
  return level === 'compleet' ? 'Compleet' : level === 'bijna' ? 'Bijna' : 'Deels'
}
