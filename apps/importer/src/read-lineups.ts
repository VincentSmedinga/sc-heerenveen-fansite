// Reads our line-ups from the page of a season on the Dutch Wikipedia, `Sc Heerenveen in het
// seizoen 2014/15 (mannen)` and the two seasons after it (#2203). Each match has a header row
// (round, home, score, away, `Opstelling sc Heerenveen:`) and a row with the date, the scorers
// of both clubs and, last, the line-up with the cards under it. The line-up is the keeper, then
// each line, separated by `;`, from right to left: `Nordfeldt; Marzo, Buijs; ...`. A player who
// went off has his substitute in brackets: `Uth (54' Dalgaard)`. The page has our team only:
// not the opponent, not who stayed on the bench and no shirt numbers. A match that cannot be
// read is a problem for that match, never a guess; the rest of the page is read.
import { matchGoalPlayerMaxLength, matchPenaltyMissReasonMaxLength } from '@fansite/db/schema'

import { clean, linkedPage, months, plain } from './read-wikipedia.ts'
import { readHeading } from './wikitext-headings.ts'

/** A card as the page has it. `minute` is null when the page gives none. */
export type LineupCard = {
  kind: 'geel' | 'geel-rood' | 'rood'
  minute: null | number
  name: string
  stoppage: null | number
}

/**
 * A missed penalty, of either side. `minute` is null when the page gives none, `playerPage`
 * when the cell links no page and `reason` when the template has none.
 */
export type LineupMiss = {
  minute: null | number
  name: string
  playerPage: null | string
  reason: null | string
  saved: boolean
  stoppage: null | number
}

/** A moment of the clock as the page writes it: `90+3` is minute 90 with 3 of added time. */
export type LineupMoment = { minute: number; stoppage: null | number }

export type LineupPlayer = { captain: boolean; name: string }

export type LineupSubstitution = LineupMoment & { in: LineupPlayer; out: string }

export type ReadLineup = {
  cards: LineupCard[]
  /** The day as the page gives it, without a year. */
  day: number
  home: boolean
  /** The keeper first, then each line of the page, each from right to left. */
  lines: LineupPlayer[][]
  misses: LineupMiss[]
  month: number
  /** The club of the other side as the header row shows it. */
  opponent: string
  /** What of the block could not be read and is left out, each a sentence for the log. */
  problems: string[]
  substitutions: LineupSubstitution[]
  /** The penalties that the other side missed: the page has no line-up of theirs. */
  theirMisses: LineupMiss[]
  /** What of their missed penalties could not be read: a line in the log, not in the report. */
  theirProblems: string[]
}

/** The matches that could not be read at all, and those that were read. */
export type ReadLineups = { kind: 'none'; reason: string } | { kind: 'read'; matches: ReadLineup[]; problems: string[] }

const ourName = 'sc heerenveen'

/** The sections of the page whose matches are official: not the friendlies. */
const officialSection = /eredivisie|play-offs|beker/iu

export function readLineups(text: string): ReadLineups {
  const lines = clean(text).split('\n')
  const rows: string[][] = []
  let inMatches = false
  let official = false

  for (const line of lines) {
    const heading = readHeading(line)

    if (heading?.level === 2) {
      inMatches = /^wedstrijden$/iu.test(heading.title)
      official = false
    } else if (heading?.level === 3) {
      official = inMatches && officialSection.test(heading.title)
    } else if (official) {
      if (line.startsWith('|-') || rows.length === 0) {
        rows.push([])
      }

      rows.at(-1)!.push(line)
    }
  }

  const matches: ReadLineup[] = []
  const problems: string[] = []
  let found = false

  for (let index = 0; index < rows.length - 1; index++) {
    const header = cellsOf(rows[index]!)

    if (header.length < 5 || !plain(header[4]!).toLowerCase().startsWith('opstelling sc heerenveen')) {
      continue
    }

    found = true

    const home = plain(header[1]!).toLowerCase() === ourName
    const opponent = plain(header[home ? 3 : 1]!)
    const data = cellsOf(rows[index + 1]!)
    const lineupCell = data[4] ?? ''
    const cardsStart = lineupCell.search(/\{\{\s*(?:gele|rode)[ _]kaart/iu)
    const lineupText = cardsStart === -1 ? lineupCell : lineupCell.slice(0, cardsStart)

    // A match without a line-up, such as one that is still to be played, has no report.
    if (!lineupText.includes(';')) {
      continue
    }

    const date = /(\d{1,2})\s+(\p{L}+)/u.exec(plain(data[0] ?? ''))
    const month = months.indexOf(date?.[2]?.toLowerCase() ?? '') + 1

    if (date === null || month === 0) {
      problems.push(`the match against ${opponent}: it has no date that can be read`)
      continue
    }

    const label = `${date[1]} ${months[month - 1]} against ${opponent}`
    const lineup = readLineup(lineupText)

    if (typeof lineup === 'string') {
      problems.push(`${label}: ${lineup}`)
      continue
    }

    const cards = readCards(cardsStart === -1 ? '' : lineupCell.slice(cardsStart))
    const ours = readMisses(data[home ? 1 : 3] ?? '')
    const theirs = readMisses(data[home ? 3 : 1] ?? '', true)

    matches.push({
      cards: cards.cards,
      day: Number(date[1]),
      home,
      lines: lineup.lines,
      misses: ours.misses,
      month,
      opponent,
      problems: [...cards.problems, ...ours.problems],
      substitutions: lineup.substitutions,
      theirMisses: theirs.misses,
      theirProblems: theirs.problems,
    })
  }

  return found ? { kind: 'read', matches, problems } : { kind: 'none', reason: 'the page has no line-ups' }
}

/**
 * The cells of a table row. A line that starts with `|` begins a cell, with its attributes
 * (`align=center |`) left out; any other line belongs to the cell before it.
 */
function cellsOf(row: readonly string[]): string[] {
  const cells: string[] = []

  for (const line of row) {
    // The end of the table, and whatever table follows, is not part of the last cell.
    if (line.startsWith('|}') || line.startsWith('{|')) {
      break
    }
    if (line.startsWith('|-')) {
      continue
    }
    if (line.startsWith('|')) {
      cells.push(line.slice(1).replace(/^\s*(?:[\w-]+\s*=\s*(?:"[^"]*"|[^\s|"]+)\s*)+\|/u, ''))
    } else if (cells.length > 0) {
      cells[cells.length - 1] += `\n${line}`
    }
  }

  return cells
}

/** `54` or `90+3`, or null when it is not a minute. */
function momentOf(text: string | undefined): LineupMoment | null {
  const read = /^\s*(\d{1,3})(?:\+(\d{1,2}))?\s*$/u.exec(text ?? '')

  return read === null ? null : { minute: Number(read[1]), stoppage: read[2] === undefined ? null : Number(read[2]) }
}

/** A name of the line-up, with `©` for the captain. */
function playerOf(text: string): LineupPlayer | undefined {
  const name = plain(text.replaceAll('©', ''))

  return name === '' || /[{}()[\]]/u.test(name) ? undefined : { captain: text.includes('©'), name }
}

/**
 * The cards under the line-up: `{{Gele kaart|37}} de Roon`. Of a red card the first value is 0
 * when it was red at once, and the minute of the first yellow card otherwise; the second value
 * then ends with the minute of the second one (`{{Rode kaart|13|13',60}}`).
 */
function readCards(text: string): { cards: LineupCard[]; problems: string[] } {
  const cards: LineupCard[] = []
  const problems: string[] = []
  const card = /\{\{\s*(gele|rode)[ _]kaart\s*((?:\|[^{}]*)?)\}\}([^{]*)/giu

  for (const [, colour, values, after] of text.matchAll(card)) {
    const name = plain((after ?? '').split(/<br\b[^>]*>/iu)[0] ?? '')
    const [first = '', second = ''] = (values ?? '').slice(1).split('|')

    if (name === '') {
      problems.push(`a card without a player is left out`)
      continue
    }

    const add = (kind: LineupCard['kind'], moment: LineupMoment | null) =>
      cards.push({ kind, minute: moment?.minute ?? null, name, stoppage: moment?.stoppage ?? null })

    if (colour!.toLowerCase() === 'gele') {
      add('geel', momentOf(first))
      continue
    }

    const last = momentOf(second.split(',').at(-1)?.replace(/['’′]/gu, ''))
    const yellow = momentOf(first)

    if (first.trim() === '0') {
      add('rood', last)
    } else if (yellow === null) {
      add('rood', null)
    } else {
      // A page with the two yellow cards and the second alone would give the same minute twice.
      if (!cards.some((one) => one.name === name && one.kind === 'geel') && yellow.minute !== last?.minute) {
        add('geel', yellow)
      }

      add('geel-rood', last)
    }
  }

  return { cards, problems }
}

/** The line-up and its substitutions, or what is wrong with it. */
function readLineup(text: string): string | { lines: LineupPlayer[][]; substitutions: LineupSubstitution[] } {
  const captain = /\{\{\s*aanvoerder[^{}]*\}\}/giu
  const marked = text.replace(captain, '©').replace(/<[^>]*>/gu, ' ')
  const substitutions: LineupSubstitution[] = []
  const lines: LineupPlayer[][] = []

  for (const part of marked.split(';')) {
    const entries = splitOutside(part)
    const players: LineupPlayer[] = []

    for (const entry of entries) {
      const open = entry.indexOf('(')
      const starter = playerOf(open === -1 ? entry : entry.slice(0, open))

      if (starter === undefined) {
        return `a player cannot be read in '${plain(entry).slice(0, 40)}'`
      }

      players.push(starter)

      const rest = open === -1 ? '' : entry.slice(open)

      if (rest.replace(/\([^()]*\)/gu, '').trim() !== '') {
        return `a substitution cannot be read in '${plain(entry).slice(0, 60)}'`
      }

      // Brackets after each other, or a list in one, are a chain: each takes the place of the
      // one before.
      let out = starter.name

      for (const [, inner] of rest.matchAll(/\(([^()]*)\)/gu)) {
        for (const change of inner!.split(',')) {
          const read = /^\s*(?:(\d{1,3}(?:\+\d{1,2})?)\s*['’′.]|['’′]\s*(\d{1,3}(?:\+\d{1,2})?))\s*(.+)$/u.exec(change)
          const moment = momentOf(read?.[1] ?? read?.[2])
          const player = playerOf(read?.[3] ?? '')

          if (moment === null || player === undefined) {
            return `a substitution cannot be read in '${plain(entry).slice(0, 60)}'`
          }

          substitutions.push({ ...moment, in: player, out })
          out = player.name
        }
      }
    }

    lines.push(players)
  }

  const starters = lines.reduce((total, line) => total + line.length, 0)

  return lines[0]?.length === 1 && starters === 11
    ? { lines, substitutions }
    : `the line-up has ${starters} players in ${lines.length} lines, and needs one keeper and eleven players`
}

/**
 * The missed penalties in a cell of scorers: `[[X]] {{Penmis|gepakt|88}}`. With `unlinked`, a
 * taker without a link is named by the text of their line.
 */
function readMisses(cell: string, unlinked = false): { misses: LineupMiss[]; problems: string[] } {
  const misses: LineupMiss[] = []
  const problems: string[] = []

  for (const part of cell.split(/<br\b[^>]*>/iu)) {
    for (const found of part.matchAll(/\{\{\s*penmis\s*((?:\|[^{}]*)?)\}\}/giu)) {
      const [reason = '', minute = ''] = (found[1] ?? '').slice(1).split('|')
      const link = [...part.slice(0, found.index).matchAll(/\[\[([^\]]*)\]\]/gu)].at(-1)?.[1]
      const name =
        link !== undefined
          ? plain(link.split('|').at(-1)!)
          : unlinked
            ? plain(part.replace(/\{\{[^{}]*\}\}|\([^()]*\)/gu, ' ')).replace(/^[\s,;]+|[\s,;]+$/gu, '')
            : ''

      if (name === '' || name.length > matchGoalPlayerMaxLength || /[{}[\]|]/u.test(name)) {
        problems.push('a missed penalty without a name of its taker is left out')
        continue
      }

      const moment = momentOf(minute)

      misses.push({
        minute: moment?.minute ?? null,
        name,
        playerPage: link === undefined ? null : linkedPage(`[[${link}]]`),
        reason: plain(reason).slice(0, matchPenaltyMissReasonMaxLength) || null,
        saved: reason.trim().toLowerCase() === 'gepakt',
        stoppage: moment?.stoppage ?? null,
      })
    }
  }

  return { misses, problems }
}

/** The entries of a line, split on the commas that are not between brackets. */
function splitOutside(line: string): string[] {
  const entries: string[] = []
  let depth = 0
  let from = 0

  for (let index = 0; index < line.length; index++) {
    const character = line[index]

    depth += character === '(' ? 1 : character === ')' ? -1 : 0

    if (character === ',' && depth === 0) {
      entries.push(line.slice(from, index))
      from = index + 1
    }
  }

  entries.push(line.slice(from))

  return entries.filter((entry) => entry.trim() !== '')
}
