import type { PlayerIntroduction } from './player-introductions'

// The check of an introduction against the fact sheet of the player (#2434): every number,
// date, score and name in a text has to stand on the sheet or follow from it. It reports what
// it cannot find, and a person decides. A report that is wrong is solved by another wording,
// or by a word added to the lists below when it is no name.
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
    'aan aangeven aanvaller acht al als alleen alles ander anders bij bijna binnen daar daarin daarmee daarna daarnaast daarvoor dan dat de deze die dit door drie dus een één eerst eerste eind er even geen halverwege ' +
    'hier het hij hoewel hun ' +
    'in invallen jaren kort later maar met midden na naast negen net niet nog nu om onder ons ondanks onze ook op over pas precies rond samen sinds soms speelde speelt tegen ' +
    'terug thuis tien toch toen tot tussen twee uit uiteindelijk van vanaf vanuit veel verder vier vijf volgde voor vooral vorig want was we weer wel ' +
    'werd wie wij zeven zelfs zes zijn zo zonder deed doelman keer middenvelder verdediger zeker'
  ).split(' '),
)

/** Words with a capital that every text may use. */
const knownWords = ['Heerenveen', 'Eredivisie', 'KNVB', 'AI']

/** The adjective and the noun of a country, such as "Deense" and "Deen". */
const demonyms: Readonly<Record<string, readonly string[]>> = {
  AR: ['Argentijnse', 'Argentijn'],
  AT: ['Oostenrijkse', 'Oostenrijker'],
  AU: ['Australische', 'Australiër'],
  BA: ['Bosnische', 'Bosniër'],
  BE: ['Belgische', 'Belg'],
  BR: ['Braziliaanse', 'Braziliaan'],
  CA: ['Canadese', 'Canadees'],
  CH: ['Zwitserse', 'Zwitser'],
  CL: ['Chileense', 'Chileen'],
  CZ: ['Tsjechische', 'Tsjech'],
  DE: ['Duitse', 'Duitser'],
  DK: ['Deense', 'Deen'],
  EG: ['Egyptische', 'Egyptenaar'],
  ES: ['Spaanse', 'Spanjaard'],
  FI: ['Finse', 'Fin'],
  FR: ['Franse', 'Fransman'],
  GB: ['Britse', 'Engelse', 'Engelsman', 'Schotse', 'Schot'],
  GH: ['Ghanese', 'Ghanees'],
  GR: ['Griekse', 'Griek'],
  HR: ['Kroatische', 'Kroaat'],
  HU: ['Hongaarse', 'Hongaar'],
  IE: ['Ierse', 'Ier'],
  IR: ['Iraanse', 'Iraniër'],
  IS: ['IJslandse', 'IJslander'],
  IT: ['Italiaanse', 'Italiaan'],
  JP: ['Japanse', 'Japanner'],
  LV: ['Letse', 'Let'],
  MA: ['Marokkaanse', 'Marokkaan'],
  MK: ['Macedonische', 'Macedoniër'],
  NG: ['Nigeriaanse', 'Nigeriaan'],
  NL: ['Nederlandse', 'Nederlander', 'Fries', 'Friese'],
  NO: ['Noorse', 'Noor'],
  NZ: ['Nieuw-Zeelandse'],
  PL: ['Poolse', 'Pool'],
  PT: ['Portugese', 'Portugees'],
  RO: ['Roemeense', 'Roemeen'],
  RS: ['Servische', 'Serviër'],
  SE: ['Zweedse', 'Zweed'],
  SI: ['Sloveense', 'Sloveen'],
  SK: ['Slowaakse', 'Slowaak'],
  SR: ['Surinaamse', 'Surinamer'],
  TR: ['Turkse', 'Turk'],
  US: ['Amerikaanse', 'Amerikaan'],
  UY: ['Uruguayaanse', 'Uruguayaan'],
  ZA: ['Zuid-Afrikaanse'],
}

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

const sum = <Item>(items: readonly Item[], value: (item: Item) => number) =>
  items.reduce((total, item) => total + value(item), 0)

/** The club we played against in one of our matches. */
const opponentOf = (match: FactSheet['matches'][number]) => (match.home === club ? match.away : match.home)

/** Every number that is on the sheet or counts something on it, dates and scores apart. */
function numbersOf(sheet: FactSheet) {
  const figures = (row: SheetFigures) => [
    row.assists,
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

  return new Set<number | undefined>([
    ...figures(sheet.totals),
    sheet.totals.seasons,
    ...sheet.seasons.flatMap((season) => [...figures(season), season.shirtNumber]),
    ...sheet.seasons.flatMap(({ season }) => [Number(season.slice(0, 4)), Number(season.slice(0, 4)) + 1]),
    sheet.birthYear,
    sheet.deathYear,
    ...matchesOf(sheet).map((match) => Number(match.date.slice(0, 4))),
    against.length,
    matches.length,
    starts.length,
    substitutes.length,
    sum(against, (match) => match.goals.length),
    ...against.map((match) => match.minutes),
    ...[...matches, ...against].map((match) => match.goals.length),
    ...matches.map((match) => match.assists),
    ...countsPer(matches, (match) => match.competition),
    ...countsPer(
      matches,
      (match) => match.competition,
      (match) => match.goals.length,
    ),
    ...countsPer(matches, opponentOf),
    ...countsPer(matches, opponentOf, (match) => match.goals.length),
    ...countsPer(against, (match) => match.club),
    ...countsPer(
      against,
      (match) => match.club,
      (match) => match.goals.length,
    ),
    ...minutes.map(Number),
  ])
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

/** Everything the check finds in the text and in the sentence for search engines. */
export function checkIntroduction(
  sheet: FactSheet,
  { summary, text }: Pick<PlayerIntroduction, 'summary' | 'text'>,
): string[] {
  return [
    ...findingsOf(sheet, text).map((finding) => `text: ${finding}`),
    ...findingsOf(sheet, summary).map((finding) => `summary: ${finding}`),
    ...(summary.includes('sc Heerenveen') ? [] : ['summary: does not name "sc Heerenveen"']),
    ...(/(?<!\p{L})(?:we|wij|ons|onze)(?!\p{L})/iu.test(summary) ? ['summary: says "we" or "ons"'] : []),
  ]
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

  take(
    new RegExp(String.raw`\b(\d{1,2}) ${month}\b(?: (\d{4}))?`, 'giu'),
    ([found = '', day = '', name = '', year]) => {
      const end = `${monthNumber(name)}-${day.padStart(2, '0')}`

      if (!all.some(({ date }) => date.endsWith(end) && (year === undefined || date.startsWith(year)))) {
        findings.push(`the date "${found}" is no day of a match on the sheet`)
      }
    },
  )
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
    if (!numbers.has(value) && !(next !== '' && years.has(value))) {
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

  if (!sheet.allReports) {
    const without = text.replaceAll(/eerste (?:divisie|helft)/giu, '')

    for (const [word] of without.matchAll(/(?<!\p{L})(?:eerst|eerste|enige|nooit)(?!\p{L})/giu)) {
      findings.push(`"${word}" can't be said: we don't have every report of his seasons`)
    }
  }

  return findings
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
      ...matchesOf(sheet).flatMap((match) => [match.home, match.away, match.competition, match.round]),
    ]
      .flatMap(partsOf)
      // "De Proef" at the start of a name has a capital the full name doesn't have.
      .flatMap((part) => [part, `${part.charAt(0).toUpperCase()}${part.slice(1)}`]),
  )
}
