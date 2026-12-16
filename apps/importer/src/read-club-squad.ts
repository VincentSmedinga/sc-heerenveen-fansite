// Reads the squad of another club from the wikitext of its article on the Dutch Wikipedia
// (#1541): the tables under the heading "Selectie". It uses the pieces of the reader of our own
// squad (`read-squad.ts`) for the cells, the names and the group headings, and finds the
// columns by their headings when the table has them. Loaned players and staff are not part of
// the squad. What it reads must pass the check of our own squad (`checkSquad`): a section or a
// table of another shape is an error and never a guess, so the import keeps the rows it has.
import type { PlayerPosition } from '@fansite/db/schema'

import { playerNameMaxLength } from '@fansite/db/schema'

import { checkSquad } from './check-wikipedia.ts'
import { dataCells, headerCells, nameOf, squadGroups } from './read-squad.ts'
import { clean, linkedPage, plain } from './read-wikipedia.ts'
import { findHeadings, findHeadingStart } from './wikitext-headings.ts'

/** One player of the squad of a club. */
export type ClubSquadPlayer = {
  name: string
  position: null | PlayerPosition
  shirtNumber: null | number
  /** The page the name links to, with the addition still on it, or null without a link. */
  wikipediaPage: null | string
}

export type ReadClubSquad =
  { kind: 'error'; message: string } | { kind: 'read'; players: ClubSquadPlayer[]; warnings: string[] }

/** The letters and the singular words of a position, besides the words of `squadGroups`. */
const positionLetters: Record<string, PlayerPosition> = {
  a: 'aanvaller',
  doelman: 'doelman',
  k: 'doelman',
  keeper: 'doelman',
  m: 'middenvelder',
  v: 'verdediger',
}

/**
 * A heading of loaned players or staff: of a section inside the squad, of a part of a table or
 * of a whole table. It starts with "verhuurd" or "uitgeleend", or it ends with "staf", with or
 * without a season. A heading that names the squad or the players too, such as "Spelers en
 * staf", is not one.
 */
const notTheSquad = /^(?:verhuurde?|uitgeleende?)(?!\p{L})|^(?!.*(?:selectie|spelers)).*staf(?: \d{4}[/–-]\d{2,4})?$/iu

/** A cell that spans columns, which in a row of one cell is a heading across the table. */
const spanningCell = /^\|[^|\n[]*\bcolspan\s*=/imu

/** Where the columns are in the rows of one table: the index of each, or -1 for none. */
type Columns = { name: number; number: number; position: number }

/** The columns of a table that has no headings: number, flag and name, as our own table. */
const ownShape: Columns = { name: 2, number: 0, position: -1 }

/**
 * Reads the squad of the season, such as `2026/27`: the tables of `readClubSquadRows`, when
 * they pass the check of our own squad and every name has letters. A name without letters
 * means the columns have shifted. Any of these refuses the whole squad.
 */
export function readClubSquad(text: string, season: string): ReadClubSquad {
  const read = readClubSquadRows(text, season)

  if (read.kind === 'error') {
    return read
  }

  const letterless = read.players.find((player) => !/\p{L}/u.test(player.name))

  if (letterless !== undefined) {
    return { kind: 'error', message: `the table under Selectie has a name without letters: '${letterless.name}'` }
  }

  const problems = checkSquad(read.players)

  return problems.length === 0
    ? read
    : { kind: 'error', message: `the table under Selectie is not a squad: ${problems.join('; ')}` }
}

/**
 * Reads the rows of the tables under the heading "Selectie" (also "Huidige selectie",
 * "Spelerskern" and "Eerste selectie", each with or without the season it is read for, or
 * "Eerste elftal" when the article has none of those), up to the next heading of the same level
 * or higher. A heading of a lower level inside it,
 * such as one per position, is a group heading of the tables under it. It does not check that
 * the rows make a squad: `readClubSquad` does.
 */
export function readClubSquadRows(text: string, season: string): ReadClubSquad {
  const section = findSection(clean(text), season)

  if (section.kind === 'error') {
    return section
  }

  const tables = section.text.split(/^(?=\{\|)/mu).filter((part) => part.startsWith('{|'))

  if (tables.length === 0) {
    return { kind: 'error', message: 'the section Selectie has no table' }
  }

  const players: ClubSquadPlayer[] = []
  const warnings: string[] = []
  let skipped = 0

  for (const table of tables) {
    const end = table.indexOf('\n|}')
    const body = end < 0 ? table : table.slice(0, end)

    if (notTheSquad.test(captionOf(body))) {
      continue
    }

    // The caption is not a row of the table.
    const rows = body.replace(/^\|\+.*$/gmu, '').split(/^\|-.*$/gmu)
    let columns: Columns | undefined
    let group: null | PlayerPosition = null

    for (const row of rows) {
      const header = headerCells(row)
      const cells = dataCells(row)
      const heading = headingOf(row, header, cells)

      if (heading !== undefined) {
        // Loaned players and staff come after the squad, so the rest of the table is theirs.
        if (notTheSquad.test(heading)) {
          break
        }
        group = Object.hasOwn(squadGroups, heading) ? (squadGroups[heading] ?? null) : null
      } else if (header.length > 1) {
        // A second row of headings, such as matches and goals, has no column for the name.
        columns = columnsOf(header.map((cell) => plain(cell).toLowerCase())) ?? columns
      } else if (cells.length > 0 && !isAcross(row, header, cells)) {
        // A cell across the table that is no heading is a note: a player never stands in one.
        const player = readRow(cells, columns ?? ownShape, group)

        if (player === undefined) {
          skipped++
        } else {
          players.push(player)
        }
      }
    }
  }

  if (players.length === 0) {
    return { kind: 'error', message: 'the table under Selectie has no player we can read' }
  }
  if (skipped > 0) {
    warnings.push(`${skipped} ${skipped === 1 ? 'row' : 'rows'} of the table under Selectie could not be read`)
  }

  return { kind: 'read', players, warnings }
}

/** The text of the caption of a table (`|+`), without its attributes, or empty. */
function captionOf(table: string): string {
  const line = /^\|\+(.*)$/mu.exec(table)?.[1] ?? ''

  return plain(withoutTemplates(line)).split('|').at(-1)?.trim() ?? ''
}

/** The columns by their headings, or undefined when no heading says a name. */
function columnsOf(headings: string[]): Columns | undefined {
  const find = (pattern: RegExp) => headings.findIndex((heading) => pattern.test(heading))
  const name = find(/^(naam|speler)/u)

  if (name < 0) {
    return undefined
  }

  return { name, number: find(/^(nr|#|nummer|no)\b/u), position: find(/^pos/u) }
}

/**
 * The text of the squad: from its heading to the next heading of the same level or higher,
 * without the sections for loaned players and staff. A heading with more equals signs is
 * inside the section, and so is the text before it. Under "Eerste elftal" the text can name
 * the season of the squad, which must then be this one.
 */
function findSection(
  text: string,
  season: string,
): { kind: 'error'; message: string } | { kind: 'found'; text: string } {
  const headings = findHeadings(text)
  const squad = headings.find(({ title }) => isSquadHeading(title, season))
  // A heading such as "Selectie 2025/26" is the squad of the article, but of another season.
  const otherSeason = headings.some(({ title }) => /^Selectie \d{4}/iu.test(title))
  const heading = squad ?? (otherSeason ? undefined : headings.find(({ title }) => /^Eerste elftal$/iu.test(title)))

  if (heading === undefined) {
    return { kind: 'error', message: 'the article has no section Selectie' }
  }

  const rest = text.slice(heading.end)
  const section = rest.slice(0, findHeadingStart(rest, heading.level))

  if (squad === undefined) {
    const named = /Selectie (\d{4})[/–-](\d{2,4})/iu.exec(section)

    if (named !== null && named[1] !== season.slice(0, 4)) {
      return {
        kind: 'error',
        message: `the section Eerste elftal has the squad of ${named[1]}/${named[2]}, not ${season}`,
      }
    }
  }

  return { kind: 'found', text: withoutOtherSections(section) }
}

/** The text of a row that is one heading across the table, in lower case, else undefined. */
function headingOf(row: string, header: string[], cells: string[]): string | undefined {
  const [only] = header.length === 1 && cells.length === 0 ? header : []
  const [spanning] = isAcross(row, header, cells) ? cells : []
  const heading = plain(withoutTemplates(only ?? spanning ?? '')).toLowerCase()

  if (only !== undefined) {
    return heading
  }

  // A cell across the table is also a note, so only a heading we know counts.
  return Object.hasOwn(squadGroups, heading) || notTheSquad.test(heading) ? heading : undefined
}

/** Whether a row is one cell across the table, which holds a heading or a note. */
function isAcross(row: string, header: string[], cells: string[]): boolean {
  return header.length === 0 && cells.length === 1 && spanningCell.test(row)
}

/**
 * Whether a heading is one of the squad: "Selectie" and its other names, alone or with this
 * season, such as "Selectie 2026/27". With another season it is not.
 */
function isSquadHeading(title: string, season: string): boolean {
  const named = /^(?:Huidige selectie|Selectie|Spelerskern|Eerste selectie)(?: (\d{4})[/–-](?:\d{2})?(\d{2}))?$/iu.exec(
    title,
  )

  return named !== null && (named[1] === undefined || `${named[1]}/${named[2]}` === season)
}

/** The position a cell names: a word of `squadGroups` or one letter, else null. */
function positionOf(cell: string): null | PlayerPosition {
  const word = plain(cell).toLowerCase().replace(/\.$/u, '')

  if (Object.hasOwn(squadGroups, word)) {
    return squadGroups[word] ?? null
  }

  return Object.hasOwn(positionLetters, word) ? (positionLetters[word] ?? null) : null
}

/** One row as a player, or undefined for a row with no usable name (a total, a note). */
function readRow(cells: string[], columns: Columns, group: null | PlayerPosition): ClubSquadPlayer | undefined {
  const nameCell = cells[columns.name]

  if (nameCell === undefined) {
    return undefined
  }

  // A flag or the mark of the captain is a template next to the name, not part of it.
  const cell = withoutTemplates(nameCell)
  const name = nameOf(cell)

  if (name === '' || name.length > playerNameMaxLength || /[{}[\]|<>=]/u.test(name)) {
    return undefined
  }

  const number = columns.number < 0 ? '' : plain(cells[columns.number] ?? '')
  const shirtNumber = /^\d{1,2}$/u.test(number) && Number(number) >= 1 ? Number(number) : null
  const position = columns.position < 0 ? group : (positionOf(cells[columns.position] ?? '') ?? group)

  return { name, position, shirtNumber, wikipediaPage: linkedPage(cell) }
}

/** The text without the sections for loaned players and staff, with the sections under them. */
function withoutOtherSections(section: string): string {
  const kept: string[] = []
  let from = 0
  let level: number | undefined

  for (const heading of findHeadings(section)) {
    if (level !== undefined && heading.level > level) {
      continue
    }
    if (level === undefined) {
      kept.push(section.slice(from, heading.index))
    }
    level = notTheSquad.test(plain(heading.title)) ? heading.level : undefined
    from = heading.index
  }
  if (level === undefined) {
    kept.push(section.slice(from))
  }

  return kept.join('')
}

/**
 * The text outside its templates, also nested ones. It counts the braces in one pass, since
 * anyone can edit Wikipedia and a long line must not hang the import.
 */
function withoutTemplates(text: string): string {
  let depth = 0
  let outside = ''

  for (const part of text.split(/(\{\{|\}\})/u)) {
    if (part === '{{') {
      depth++
    } else if (part === '}}' && depth > 0) {
      depth--
    } else if (depth === 0) {
      outside += part
    }
  }

  return outside.trim()
}
