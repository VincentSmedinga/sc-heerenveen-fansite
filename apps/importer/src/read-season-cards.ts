// Reads the cards of our players from the page of a season on the Dutch Wikipedia (#2729,
// #2731): `Sc Heerenveen in het seizoen 2010/11 (mannen)`. Every table of matches of the
// league, the play-offs, the cup and the European cups has a column of cards. From 2010/11 it
// is the column Kaarten, with a card template and a name for each card, such as
// `{{Gele kaart|78}} [[Daryl Janmaat|Janmaat]]`. The page of 2008/09 has the cards in the
// column `Doelpuntenmakers/kaarten (Heerenveen)`, after the goals: a picture of a card with the
// players it is for, without a minute. The friendlies are left out. The date of a row is read
// as a day and a month only: the pages get the year wrong in places. A cell that cannot be read
// is a problem for that row, never a guess.
import type { Competition, MatchCardKind } from '@fansite/db/schema'

import { matchUnrecordedCardNameMaxLength } from '@fansite/db/schema'

import { clean, clubName, linkedPage, months, plain } from './read-wikipedia.ts'
import { readHeading } from './wikitext-headings.ts'

/** A match of a table with the cards of our players. */
export type CardRow = {
  cards: ReadCard[]
  competition: Competition
  /** The day of the month. */
  day: number
  /** Whether sc Heerenveen played at home. */
  home: boolean
  /** The month, 1 to 12. */
  month: number
  opponent: string
  opponentPage: null | string
  /** Why the cell of the cards cannot be read, or null. */
  problem: null | string
}

/** A card of one of our players, as the page names him. */
export type ReadCard = {
  kind: MatchCardKind
  minute: null | number
  name: string
  playerPage: null | string
  stoppageMinutes: null | number
}

/** What was read: the rows, and a line for each row or table that could not be read. */
export type ReadCards = { kind: 'none'; reason: string } | { kind: 'read'; problems: string[]; rows: CardRow[] }

const ourNames = new Set(['heerenveen', 'sc heerenveen'])

/** A card template: its name and its parameters. */
const cardTemplate = /\{\{\s*(gele kaart|rode kaart|geel\s*\/\s*rood kaart)\s*(\|[^{}]*)?\}\}/giu

/** Reads the rows of every table of matches with a column of cards on the page of a season. */
export function readSeasonCards(text: string): ReadCards {
  const lines = clean(text)
    .replace(/<ref[^>/]*\/>|<ref[\s\S]*?<\/ref>/giu, '')
    .split('\n')
  const rows: CardRow[] = []
  const problems: string[] = []
  let competition: Competition | undefined
  let tables = 0

  for (let index = 0; index < lines.length; index++) {
    const line = (lines[index] ?? '').trim()
    const heading = readHeading(line)

    if (heading !== undefined) {
      if (heading.level <= 3) {
        competition = competitionOf(plain(heading.title))
      }
      continue
    }
    if (competition === undefined || !line.startsWith('{|')) {
      continue
    }

    const body: string[] = []

    for (index += 1; index < lines.length; index++) {
      const one = (lines[index] ?? '').trim()

      if (one.startsWith('|}')) {
        break
      }
      // A table inside a table, or one that was not closed: read the next one on its own.
      if (one.startsWith('{|') || readHeading(one) !== undefined) {
        index -= 1
        break
      }

      body.push(one)
    }

    const read = readTable(body, competition)

    if (read !== undefined) {
      tables += 1
      rows.push(...read.rows)
      problems.push(...read.problems)
    }
  }

  return tables === 0
    ? { kind: 'none', reason: 'the page has no table of matches with a column of cards' }
    : { kind: 'read', problems, rows }
}

/**
 * The competition of the matches under a heading of the page, or undefined for none we read.
 */
function competitionOf(heading: string): Competition | undefined {
  // First: a heading of the play-offs may name the Europa League they are for.
  if (/play-offs|na competitie/iu.test(heading)) {
    return 'Play-offs Europa League'
  }
  if (/europa league/iu.test(heading)) {
    return 'Europa League'
  }
  if (/uefa cup/iu.test(heading)) {
    return 'UEFA Cup'
  }
  if (/beker/iu.test(heading)) {
    return 'KNVB Beker'
  }

  return /^eredivisie/iu.test(heading) ? 'Eredivisie' : undefined
}

/** Splits a line at `||`, but not inside a template. */
function splitCells(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let depth = 0

  for (let index = 0; index < line.length; index++) {
    const two = line.slice(index, index + 2)

    if (two === '{{' || two === '}}') {
      depth += two === '{{' ? 1 : -1
      cell += two
      index++
    } else if (two === '||' && depth <= 0) {
      cells.push(cell)
      cell = ''
      index++
    } else {
      cell += line[index]
    }
  }

  return [...cells, cell]
}

/** The text of a cell without the attributes before it, such as `align=center |`. */
const withoutAttributes = (cell: string) =>
  cell.replace(/^\s*(?:(?:align|bgcolor|class|style|width)\s*=\s*(?:"[^"]*"|[^\s|[{]+)\s*)+\|/iu, '').trim()

type Time = Pick<ReadCard, 'minute' | 'stoppageMinutes'>

/**
 * Adds a card of a player to the cards of a match. A second yellow card of the same player is
 * the one that sends him off, and the same card twice counts once.
 */
export function addCard(cards: ReadCard[], card: ReadCard): void {
  const had = cards.filter((other) => other.name.toLowerCase() === card.name.toLowerCase())
  const second = card.kind === 'geel' && had.some((other) => other.kind === 'geel')
  const kind = second ? 'geel-rood' : card.kind

  if (!had.some((other) => other.kind === kind)) {
    cards.push({ ...card, kind })
  }
}

/**
 * The cards of a template, or undefined when a parameter cannot be read. The first parameter
 * of `Rode kaart` is the number of yellow cards before it, the next two are the minutes. With
 * two yellow cards the second sends him off (`geel-rood`). Some pages write the minute of the
 * first yellow card as the first parameter (`{{Rode kaart|33|78}}`), which the template shows
 * as two yellow cards too.
 */
export function cardsOfTemplate(name: string, params: string[]): (Time & { kind: MatchCardKind })[] | undefined {
  const [first = '', second = '', third = ''] = params

  if (/^gele/iu.test(name) || /^geel/iu.test(name)) {
    const time = timeOf(first)

    return time === undefined ? undefined : [{ kind: /^gele/iu.test(name) ? 'geel' : 'geel-rood', ...time }]
  }

  const yellows = first === '' ? 0 : Number(first)

  if (!Number.isInteger(yellows)) {
    return undefined
  }

  const make = (kind: MatchCardKind, text: string) => {
    const time = timeOf(text)

    return time === undefined ? undefined : { kind, ...time }
  }
  const made =
    yellows === 0
      ? [make('rood', second || third)]
      : yellows === 1
        ? [make('geel', second), make('rood', third || second)]
        : third !== ''
          ? [make('geel', second), make('geel-rood', third)]
          : [make('geel', yellows > 2 ? first : ''), make('geel-rood', second)]

  return made.every((card) => card !== undefined) ? made : undefined
}

/** The names of the columns, from the lines of the header. */
function columnsOf(body: string[]): string[] {
  const names: string[] = []
  let inHeader = false

  for (const line of body) {
    if (line.startsWith('!')) {
      inHeader = true
      names.push(...line.slice(1).split('!!'))
    } else if (line.startsWith('|')) {
      inHeader = false
    } else if (inHeader && line !== '') {
      names[names.length - 1] = `${names.at(-1) ?? ''} ${line}`
    }
  }

  return names.map((name) => plain(withoutAttributes(name.replace(/^[^|{[]*=[^|{[]*\|/u, ''))).toLowerCase())
}

/** The day and month of `7-08-10`, `06-08-2011` or `3 augustus 2013`. */
function dayAndMonth(text: string): undefined | { day: number; month: number } {
  const numbers = /^(\d{1,2})\s*[-/]\s*(\d{1,2})(?:\s*[-/]\s*\d{2,4})?$/u.exec(text)
  const words = /^(\d{1,2})\s+([a-z]+)(?:\s+\d{4})?$/iu.exec(text)
  const day = Number(numbers?.[1] ?? words?.[1])
  const month = numbers === null ? months.indexOf((words?.[2] ?? '').toLowerCase() as never) + 1 : Number(numbers[2])

  return day >= 1 && day <= 31 && month >= 1 && month <= 12 ? { day, month } : undefined
}

/** Reads one cell of cards: each card template with the name after it. */
function readCardCell(cell: string): { cards: ReadCard[] } | { problem: string } {
  const cards: ReadCard[] = []

  for (const segment of cell.split(/<br\s*\/?>/iu)) {
    const text = segment.trim()
    const templates = [...text.matchAll(cardTemplate)]
    const before = plain(text.slice(0, templates[0]?.index ?? text.length))
    const short = plain(text).slice(0, 40) || text.slice(0, 40)

    if (before !== '' && !/^[-–—]$/u.test(before)) {
      return { problem: `the cards have a text we do not know: '${short}'` }
    }

    for (const [position, found] of templates.entries()) {
      const after = text.slice(found.index + found[0].length, templates[position + 1]?.index).trim()
      const name = plain(after)
        .replace(/\s*\([^()]*\)/gu, '')
        .replace(/[,;]$/u, '')
        .trim()
      const params = (found[2] ?? '')
        .split('|')
        .slice(1)
        .map((param) => param.trim())
      const made = cardsOfTemplate(found[1] ?? '', params)

      if (name === '' || name.length > matchUnrecordedCardNameMaxLength) {
        return { problem: `a card has no usable name: '${short}'` }
      }
      if (made === undefined) {
        return { problem: `a card of ${name} has a minute we do not know: '${found[0].slice(0, 40)}'` }
      }

      const page = linkedPage(after)

      for (const card of made) {
        addCard(cards, { ...card, name, playerPage: page })
      }
    }
  }

  return { cards }
}

/** A picture of a card on the page of 2008/09, with the card it shows. */
const cardPicture = /\[\[\s*(?:bestand|file)\s*:\s*(yellow-red|yellow|red)[ _]card\.svg[^\]]*\]\]/giu

const pictureKinds: Readonly<Record<string, MatchCardKind>> = {
  red: 'rood',
  yellow: 'geel',
  'yellow-red': 'geel-rood',
}

/**
 * Reads a cell of the scorers and the cards of the page of 2008/09: the players after each
 * picture of a card, with `,` and `en` between them. What stands before the first picture are
 * the scorers, which the import of the matches reads.
 */
function readPictureCell(cell: string): { cards: ReadCard[] } | { problem: string } {
  const cards: ReadCard[] = []
  const pictures = [...cell.matchAll(cardPicture)]
  const before = cell.slice(0, pictures[0]?.index)

  if (/\[\[\s*(?:bestand|file)\s*:/iu.test(before) || (pictures.length === 0 && /kaart|card/iu.test(before))) {
    return { problem: `the cards have a picture we do not know: '${plain(cell).slice(0, 40)}'` }
  }

  for (const [position, picture] of pictures.entries()) {
    const after = cell
      .slice(picture.index + picture[0].length, pictures[position + 1]?.index)
      .replace(/<br\s*\/?>/giu, ' ')
    const links = [...after.matchAll(/\[\[[^\]]*\]\]/gu)].map((found) => found[0])
    const rest = links
      .reduce((text, link) => text.replace(link, ' '), after)
      .replace(/,|(?<![^\s,])en(?![^\s,])/giu, ' ')
    const names = links.map((link) => ({ name: plain(link).trim(), playerPage: linkedPage(link) }))
    const kind = pictureKinds[(picture[1] ?? '').toLowerCase()]

    if (names.length === 0 || rest.trim() !== '' || kind === undefined) {
      return { problem: `the cards have a text we do not know: '${plain(after).slice(0, 40)}'` }
    }

    for (const { name, playerPage } of names) {
      if (name === '' || name.length > matchUnrecordedCardNameMaxLength) {
        return { problem: `a card has no usable name: '${plain(after).slice(0, 40)}'` }
      }

      addCard(cards, { kind, minute: null, name, playerPage, stoppageMinutes: null })
    }
  }

  return { cards }
}

/** Reads a table of matches, or undefined when it is not one with a column of cards. */
function readTable(body: string[], competition: Competition): undefined | { problems: string[]; rows: CardRow[] } {
  const columns = columnsOf(body)
  const at = (test: RegExp) => columns.findIndex((name) => test.test(name))
  const [date, home, away, templates] = [at(/^datum/u), at(/^thuis/u), at(/^uit$/u), at(/^kaarten/u)]
  const pictures = at(/^doelpuntenmakers\/kaarten \(heerenveen\)/u)
  const cards = templates === -1 ? pictures : templates

  if (date === -1 || home === -1 || away === -1 || cards === -1) {
    return undefined
  }

  const sets: string[][] = [[]]

  for (const line of body) {
    const cells = sets.at(-1) ?? []

    if (line.startsWith('|-')) {
      sets.push([])
    } else if (line.startsWith('|') && !line.startsWith('|+')) {
      cells.push(...splitCells(line.slice(1)))
    } else if (line !== '' && !line.startsWith('!') && cells.length > 0) {
      // A cell that goes on the next line.
      cells[cells.length - 1] = `${cells.at(-1) ?? ''}\n${line}`
    }
  }

  const rows: CardRow[] = []
  const problems: string[] = []

  for (const set of sets) {
    // A cell may start with a stray bar: `||| [[AFC Ajax]]`.
    const cells = set.map((cell) => withoutAttributes(cell.replace(/\|-?\s*$/u, '').replace(/^\s*\|/u, '')))

    if (cells.every((cell) => cell === '')) {
      continue
    }

    const dateText = plain(cells[date] ?? '')
    const found = dayAndMonth(dateText)

    if (found === undefined) {
      problems.push(`a row of ${competition} has a date we do not know: '${dateText.slice(0, 20)}'`)
      continue
    }

    // The European table of 2008/09 has a flag beside each club: `{{NL-VLAG}}`.
    const nameOfClub = (cell: string) => clubName(cell.replace(/\{\{[^{}]*\}\}/gu, ''))
    const [homeName, awayName] = [nameOfClub(cells[home] ?? ''), nameOfClub(cells[away] ?? '')]
    const ourHome = ourNames.has(homeName.toLowerCase())

    if (ourHome === ourNames.has(awayName.toLowerCase())) {
      problems.push(`a row of ${competition} on ${dateText} does not have sc Heerenveen once`)
      continue
    }

    const other = ourHome ? (cells[away] ?? '') : (cells[home] ?? '')
    const read = (templates === -1 ? readPictureCell : readCardCell)(cells[cards] ?? '')

    rows.push({
      cards: 'cards' in read ? read.cards : [],
      competition,
      ...found,
      home: ourHome,
      opponent: ourHome ? awayName : homeName,
      opponentPage: linkedPage(other),
      problem: 'problem' in read ? read.problem : null,
    })
  }

  return { problems, rows }
}

/** `78`, `90+3`, `90 +2` or nothing; undefined for anything else. */
function timeOf(text: string): Time | undefined {
  if (text === '') {
    return { minute: null, stoppageMinutes: null }
  }

  const found = /^(\d{1,3})(?:\s*\+\s*(\d{1,2}))?$/u.exec(text)
  const [minute, stoppage] = [Number(found?.[1]), Number(found?.[2] ?? 0)]

  return found === null || minute < 1 || minute > 150
    ? undefined
    : { minute, stoppageMinutes: stoppage > 0 ? stoppage : null }
}
