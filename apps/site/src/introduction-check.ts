// The check of an introduction against the fact sheet of the player (#2434): every number,
// date, score and name in a text has to stand on the sheet or follow from it, and a count only
// when it is complete (#2444). It reports what it cannot find, and a person decides. A report
// that is wrong is solved by another wording, or by a word added to the lists below when it is
// no name.
import type { PlayerFixedFacts } from './player-fixed-facts'
import type { PlayerIntroduction } from './player-introductions'

import { demonyms, townsfolk } from './demonyms'
import { club, type FactSheet, type SheetFigures } from './player-fact-sheet'

const months = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
]

/** Words that may start a sentence with a capital and are no name. */
const sentenceWords = new Set(
  (
    'aan aangeven aanvaller acht al als alleen alles ander anders beide bij bijna binnen daar daarin daarmee daarna daarnaast daarvoor dan dat de desondanks deze die dit door drie dus een één eerst eerste eind er even geen halverwege ' +
    'hier het hij hoewel hun langer ' +
    'in invallen jaren kort later maar met midden na naast negen net niet nog nu om onder ons ondanks onze ook op over pas precies rond samen sinds soms speelde speelt tegen ' +
    'terug thuis tien toch toen tot tussen twee uit uiteindelijk van vanaf vanuit veel via verder vier vijf volgde voor vooral vorig want was we weer wel ' +
    'werd wie wij zeven zelf zelfs zes zijn zo zonder deed doelman keeper keer middenvelder spits verdediger zeker'
  ).split(' '),
)

/**
 * Words with a capital that every text may use. The second line is the story of the club
 * (#2554), which no fact sheet holds.
 */
const knownWords = [
  ...['Heerenveen', 'Eredivisie', 'KNVB', 'AI', 'SC'],
  ...'Tomasson Nistelrooij Huntelaar Allbäck Dost Finnbogason Scandinavië Scandinaviërs Scandinavische Friesland Friese Friezen Europa Europees Europese'.split(
    ' ',
  ),
]

const units = [
  'nul',
  'een',
  'twee',
  'drie',
  'vier',
  'vijf',
  'zes',
  'zeven',
  'acht',
  'negen',
  'tien',
  'elf',
  'twaalf',
  'dertien',
  'veertien',
  'vijftien',
  'zestien',
  'zeventien',
  'achttien',
  'negentien',
]
const tens = ['twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig']
const ordinals: Readonly<Record<string, string>> = {
  acht: 'achtste',
  drie: 'derde',
  een: 'eerste',
}

/** The numbers below a thousand as they are written in Dutch, with their ordinals. */
function numberWords() {
  const below100 = [...units]

  for (const [index, ten] of tens.entries()) {
    below100[(index + 2) * 10] = ten

    for (let unit = 1; unit < 10; unit += 1) {
      const word = units[unit] ?? ''

      below100[(index + 2) * 10 + unit] = `${word}${word.endsWith('e') ? 'ën' : 'en'}${ten}`
    }
  }

  const words = new Map<string, number>([['één', 1]])

  for (let value = 0; value < 1000; value += 1) {
    const hundreds = Math.floor(value / 100)
    const rest = value % 100
    const head = hundreds === 0 ? '' : `${hundreds === 1 ? '' : units[hundreds]}honderd`
    const word = `${head}${rest === 0 && hundreds > 0 ? '' : (below100[rest] ?? '')}`

    // "een" is the article far more often than the number, which is written "één".
    if (word !== 'een') {
      words.set(word, value)
    }

    const last = below100[rest] ?? ''
    const ordinal = ordinals[last] ?? (rest === 0 || rest >= 20 ? `${last}ste` : `${last}de`)

    if (value > 1) {
      words.set(`${head}${rest === 0 ? 'ste' : ordinal}`, value)
    }
  }

  return words
}

const writtenNumbers = numberWords()

const matchesOf = (sheet: FactSheet) => [...sheet.matches, ...sheet.against]

/** Counts of the groups of a list, such as the matches per competition. */
function countsPer<Item>(items: readonly Item[], key: (item: Item) => string, value: (item: Item) => number = () => 1) {
  const counts = new Map<string, number>()

  for (const item of items) {
    counts.set(key(item), (counts.get(key(item)) ?? 0) + value(item))
  }

  return [...counts.values()]
}

/** The club we played against in one of our matches. */
const opponentOf = (match: FactSheet['matches'][number]) => (match.home === club ? match.away : match.home)

/** Every number that is on the sheet or counts something on it, dates and scores apart. */
function numbersOf(sheet: FactSheet) {
  const figures = (row: SheetFigures) => [
    row.cleanSheets,
    row.conceded,
    row.goals,
    row.matches,
    row.red,
    row.starts,
    row.yellow,
    row.matches === undefined || row.starts === undefined ? undefined : row.matches - row.starts,
  ]
  const { against, matches } = sheet
  const starts = matches.filter((match) => match.start === 'basis')
  const substitutes = matches.filter((match) => match.start === 'invaller')
  const minutes = [...matches, ...against].flatMap((match) => match.goals.flatMap((goal) => goal.split('+')))

  // A count over the lists is a total too: it is only complete with every report, or for his
  // goals with every maker of ours. A count of matches or goals against us never is. For a
  // player of the current squad the lists still grow, so they are not counted at all (#2506).
  const growing = sheet.runningSeason !== undefined
  const matchCounts =
    sheet.allReports && !growing
      ? [
          matches.length,
          starts.length,
          substitutes.length,
          ...countsPer(matches, (match) => match.competition),
          ...countsPer(matches, opponentOf),
        ]
      : []
  const goalCounts =
    sheet.allScorers && !growing
      ? [
          ...countsPer(
            matches,
            (match) => match.competition,
            (match) => match.goals.length,
          ),
          ...countsPer(matches, opponentOf, (match) => match.goals.length),
        ]
      : []

  return new Set<number | undefined>([
    ...figures(sheet.totals),
    sheet.totals.seasons,
    ...sheet.seasons.flatMap((season) => [...figures(season), season.shirtNumber]),
    ...sheet.seasons.flatMap(({ season }) => [Number(season.slice(0, 4)), Number(season.slice(0, 4)) + 1]),
    sheet.birthYear,
    sheet.deathYear,
    ...matchesOf(sheet).map((match) => Number(match.date.slice(0, 4))),
    ...matchCounts,
    ...goalCounts,
    ...against.map((match) => match.minutes),
    ...[...matches, ...against].map((match) => match.goals.length),
    ...matches.map((match) => match.assists),
    ...minutes.map(Number),
    ...numbersOfFacts(sheet.fixedFacts),
  ])
}

/** The years, the counts and the numbers in the notes of the fixed facts. */
function numbersOfFacts(facts: PlayerFixedFacts | undefined) {
  const notes = [...(facts?.matches ?? []), ...(facts?.other ?? [])].map(({ note }) => note)

  return [
    ...(facts?.other ?? []).map(({ year }) => year),
    ...(facts?.clubs ?? []).map(({ year }) => year),
    ...(facts?.internationals ?? []).flatMap(({ caps, year }) => [caps, year]),
    ...(facts?.prizes ?? []).map(({ year }) => year),
    ...notes.flatMap((note) =>
      [...note.matchAll(/\d+|\p{L}+/gu)].map(([word]) =>
        /^\d/u.test(word) ? Number(word) : writtenNumbers.get(word.toLowerCase()),
      ),
    ),
  ]
}

/** The whole years between two matches, rounded down and up: "bijna negen jaar later". */
function yearsBetween(sheet: FactSheet) {
  const times = matchesOf(sheet).map((match) => Date.parse(match.date))
  const years = new Set<number>()

  for (const first of times) {
    for (const second of times) {
      const between = Math.abs(second - first) / (365.25 * 86_400_000)

      years.add(Math.floor(between))
      years.add(Math.ceil(between))
    }
  }

  return years
}

/** A word without dots and apostrophes, so "N.E.C." and "NEC" are one. */
const plain = (word: string) => word.replaceAll(/[.'’]/gu, '')

const partsOf = (name: string) => name.split(/[\s\-/()]+/u).map(plain)

/** Everything the check finds in the text, and in the fixed facts of the sheet. */
export function checkIntroduction(sheet: FactSheet, { text }: Pick<PlayerIntroduction, 'text'>): string[] {
  const days = new Set(matchesOf(sheet).map(({ date }) => date))

  return [
    ...findingsOf(sheet, text).map((finding) => `text: ${finding}`),
    ...(sheet.fixedFacts?.matches ?? [])
      .filter(({ date }) => !days.has(date))
      .map(({ date }) => `facts: the match of ${date} is not on the sheet`),
  ]
}

/** Words that say what we don't know, which no text may use. */
const doubtWords =
  /(?<!\p{L})(?:zeker|die\s+(?:we|wij)\s+kennen|bekende|kennen\s+(?:we|wij)|weten\s+(?:we|wij)|in\s+onze\s+gegevens)(?!\p{L})/giu

/**
 * The Uitblinker and a grade, which a text never names, also from the ratings of then (#2888).
 */
const ratingWords = /(?<!\p{L})\p{L}*(?:(?:ui|ú|u)tblinker|cijfer)\p{L}*/giu

/** Words that need every report of his seasons, unless a fixed fact says them. */
const completeWords = /(?<!\p{L})(?:meestal|vaak|altijd|laatste|eerst|eerste|enige|nooit)(?!\p{L})/giu

/** Words that say when "now" is, which a text of the current squad may not use (#2506). */
const nowWords = /(?<!\p{L})(?:tot\s+nu\s+toe|dit\s+seizoen|nu)(?!\p{L})/giu

/** Words that stop being true when a player of the current squad plays again. */
const ageingWords = /(?<!\p{L})(?:meestal|vaak|altijd|laatste|enige|nooit)(?!\p{L})/giu

/** Set phrases that say nothing about the player that the reports could miss. */
const setPhrases =
  /(?<!\p{L})(?:eerste\s+(?:divisie|helft|klasse|ronde|speeldag|speelronde|minuut)|zijn\s+eerste\s+seizoen|laatste\s+(?:speeldag|speelronde|minuut|minuten))(?!\p{L})/giu

/** "enige" and "eerste" before goals, which every maker of our goals is enough for (#2553). */
const goalFirsts =
  /(?<!\p{L})(?:enige|eerste)\s+(?:(?:en\s+enige|officiële|twee|drie|vier)\s+)?\p{L}*(?:doelpunt(?:en)?|goals?|treffers?)(?!\p{L})/giu

/** "de" before a position without an adjective, right before a name (#2553). */
const bareArticle = /(?<!\p{L})[Dd]e\s+(?:doelman|keeper|verdediger|middenvelder|aanvaller|spits)\s+(?=\p{Lu})/gu

/** "ons" reads badly in two sentences in a row (#2554). */
const hasOnsTwice = (text: string) => {
  const ons = text.split(/(?<=[.!?])\s+(?=\p{Lu})/u).map((sentence) => /(?<!\p{L})ons(?!\p{L})/iu.test(sentence))

  return ons.some((found, index) => found && ons[index + 1])
}

/** What a text says that the sheet doesn't have, in words of the report. */
function findingsOf(sheet: FactSheet, text: string): string[] {
  const findings: string[] = []
  const all = matchesOf(sheet)
  let rest = text.replaceAll('\u2060', '')
  /** Looks at every find of a pattern and takes it out, so it is not looked at twice. */
  const take = (pattern: RegExp, look: (found: RegExpExecArray) => void) => {
    rest = rest.replaceAll(pattern, (...parts) => {
      const groups = parts.slice(0, -2) as string[]

      look(Object.assign(groups, { index: 0, input: '' }) as RegExpExecArray)

      return ' · '
    })
  }
  const month = `(${months.join('|')})`
  const monthNumber = (name: string) => String(months.indexOf(name.toLowerCase()) + 1).padStart(2, '0')

  take(new RegExp(String.raw`\b\d{1,2} ${month}\b(?: \d{4})?`, 'giu'), ([found = '']) => {
    findings.push(`the date "${found}" is to the day: name the month or the season`)
  })
  take(new RegExp(String.raw`\b${month}\b(?: (\d{4}))?`, 'giu'), ([found = '', name = '', year]) => {
    const middle = `-${monthNumber(name)}-`

    if (!all.some(({ date }) => date.includes(middle) && (year === undefined || date.startsWith(year)))) {
      findings.push(`"${found}" has no match on the sheet`)
    }
  })
  take(/\b\d{4}\/\d{2}\b/gu, ([found = '']) => {
    if (!sheet.seasons.some(({ season }) => season === found) && !all.some(({ date }) => seasonHolds(found, date))) {
      findings.push(`the season ${found} is not on the sheet`)
    }
  })

  const scores = new Set(all.flatMap((match) => [match.score, match.penalties]))

  take(/(?<![\d+])(\d{1,2})\s?[–-]\s?(\d{1,2})(?![\d+])/gu, ([found = '', home = '', away = '']) => {
    if (!scores.has(`${home}–${away}`)) {
      findings.push(
        scores.has(`${away}–${home}`)
          ? `the score ${found} has to name the home club first: ${away}–${home}`
          : `the score ${found} is not on the sheet`,
      )
    }
  })

  const numbers = numbersOf(sheet)
  // Our final place of a season is no count: it only allows the ordinal (#2553).
  const finishes = new Set(sheet.seasons.map((season) => season.finish?.position))
  const years = yearsBetween(sheet)

  for (const [, word = '', next = ''] of rest.matchAll(/(\d+(?:[.,]\d+)?|\p{L}+)(?=(\s+jaar\b)?)/gu)) {
    const value = /^\d/u.test(word)
      ? Number(word.replaceAll('.', '').replace(',', '.'))
      : writtenNumbers.get(word.toLowerCase())
    // "eerste helft" and "tweede helft" are no counts, and "eerste" has its own rule.
    const fixed = /^(?:eerste|tweede)$/iu.test(word) && new RegExp(`${word} (?:helft|divisie)`, 'iu').test(text)

    if (value === undefined || fixed || word.toLowerCase() === 'eerste') {
      continue
    }
    const place = /(?:de|ste)$/iu.test(word) && finishes.has(value)

    if (!numbers.has(value) && !place && !(next !== '' && years.has(value))) {
      findings.push(`the number "${word}" is not on the sheet`)
    }
  }

  const vocabulary = vocabularyOf(sheet)

  for (const found of rest.matchAll(/\p{L}[\p{L}\p{M}.'’]*/gu)) {
    const word = found[0].replace(/\.$/u, '')

    if (!/^\p{Lu}/u.test(word)) {
      continue
    }

    const name = plain(word.replace(/[’']s?$/u, ''))
    // The start of a sentence: the start of the text, or after a full stop or a colon.
    const starts = /(?:^|[.!?:]["”’']?)\s*(?:·\s*)*["“‘']?$/u.test(rest.slice(0, found.index))

    if (
      vocabulary.has(name) ||
      vocabulary.has(name.replace(/s$/u, '')) ||
      // A written number that starts a sentence is no name; the numbers are checked above.
      (starts && (sentenceWords.has(name.toLowerCase()) || writtenNumbers.has(name.toLowerCase())))
    ) {
      continue
    }

    findings.push(`"${word}" is no name on the sheet${starts ? ' (or a word the check does not know yet)' : ''}`)
  }

  for (const [found] of text.matchAll(bareArticle)) {
    findings.push(`"${found.trim()}" has no "de" without an adjective before a name`)
  }

  if (/['"]/u.test(text)) {
    findings.push('a straight quote or apostrophe; write ’ ‘ “ ”')
  }

  if (hasOnsTwice(text)) {
    findings.push('"ons" is in two sentences in a row')
  }

  for (const [word] of text.matchAll(doubtWords)) {
    findings.push(`"${word}" can't be said: say what we know, or leave it out`)
  }

  for (const [word] of text.matchAll(ratingWords)) {
    findings.push(`"${word}" can't be said: a text names no Útblinker and no grade`)
  }

  if (sheet.runningSeason !== undefined) {
    for (const [word] of text.matchAll(nowWords)) {
      findings.push(`"${word}" can't be said of the current squad: name the date or the season`)
    }
    for (const [word] of text.replaceAll(setPhrases, '').matchAll(ageingWords)) {
      findings.push(`"${word}" can't be said of the current squad: it stops being true when he plays again`)
    }
  }

  if (!sheet.allReports) {
    const facts = JSON.stringify(sheet.fixedFacts ?? {}).toLowerCase()

    const unknowable = sheet.allScorers ? text.replaceAll(goalFirsts, '') : text

    for (const [word] of unknowable.replaceAll(setPhrases, '').matchAll(completeWords)) {
      if (!new RegExp(String.raw`(?<!\p{L})${word}(?!\p{L})`, 'iu').test(facts)) {
        findings.push(`"${word}" can't be said: we don't have every report of his seasons`)
      }
    }
  }

  return findings
}

/** The names in the fixed facts, and the words of their notes. */
function namesOfFacts(facts: PlayerFixedFacts | undefined) {
  return [
    ...(facts?.clubs ?? []).map(({ club: name }) => name),
    ...(facts?.internationals ?? []).map(({ team }) => team),
    ...[...(facts?.matches ?? []), ...(facts?.other ?? [])].map(({ note }) => note.replaceAll(/[.,;:!?]/gu, ' ')),
    ...(facts?.prizes ?? []).flatMap(({ club: name, prize }) => [name ?? '', prize]),
  ]
}

/** Whether a day falls in a season, which runs from July to June. */
function seasonHolds(season: string, date: string) {
  const start = Number(season.slice(0, 4))

  return date >= `${start}-07-01` && date <= `${start + 1}-06-30`
}

/** The words with a capital that the sheet allows. */
function vocabularyOf(sheet: FactSheet) {
  return new Set(
    [
      ...knownWords,
      sheet.name,
      sheet.birthPlace ?? '',
      sheet.country ?? '',
      ...(demonyms[sheet.countryCode ?? ''] ?? []),
      ...(townsfolk[sheet.birthPlace ?? ''] ?? []),
      ...namesOfFacts(sheet.fixedFacts),
      ...matchesOf(sheet).flatMap((match) => [match.home, match.away, match.competition, match.round]),
      ...sheet.seasons.map((season) => season.finish?.competition ?? ''),
    ]
      .flatMap(partsOf)
      // "De Proef" at the start of a name has a capital the full name doesn't have.
      .flatMap((part) => [part, `${part.charAt(0).toUpperCase()}${part.slice(1)}`]),
  )
}
