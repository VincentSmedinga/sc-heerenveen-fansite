// The description of the page of a player for search engines and for sharing (#2444). Code
// makes it for every player in the same order: name, nationality and line, birthplace, seasons,
// then his goals and his internationals or other clubs while there is room.
import type { PlayerFixedFacts } from './player-fixed-facts'
import type { PlayerPage } from './player-page'

import { demonyms } from './demonyms'
import { periodsOf } from './player-page'

/** The most characters of a description, about what a search engine shows. */
export const descriptionLength = 155

const numberWords = [
  'nul',
  'één',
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
]
const written = (value: number) => numberWords[value] ?? String(value)
// Dutch writes "Eén" with a capital E without its accent.
const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`.replace(/^É/u, 'E')
const list = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} en ${items.at(-1)}`

/**
 * The description of a player, at most 155 characters of whole sentences: what does not fit
 * falls off from the end. `goals` are his goals for us, only when we have them all.
 */
export function playerDescription(
  page: Pick<
    PlayerPage,
    'birthPlace' | 'bornLongAgo' | 'country' | 'fixedFacts' | 'inSquadNow' | 'line' | 'name' | 'seasons'
  >,
  goals: number | undefined,
): string {
  const nationality = page.country === undefined ? undefined : demonyms[page.country.toUpperCase()]?.[0]
  // The page shows no place for someone born more than a hundred years ago.
  const place = page.bornLongAgo ? undefined : page.birthPlace
  const noun = nationality === undefined ? page.line : `${nationality} ${page.line ?? 'voetballer'}`
  const from = place === undefined ? '' : ` uit ${place}`
  const seasons = seasonsText(page)
  const rest = [
    goals === undefined || goals === 0 || page.line === 'doelman'
      ? undefined
      : `Hij maakte er ${written(goals)} ${goals === 1 ? 'doelpunt' : 'doelpunten'}.`,
    ...careerText(page.fixedFacts),
  ].filter((part) => part !== undefined)
  // The first sentence loses its parts from the end too, when the name leaves no room.
  const openings = [
    noun === undefined && place === undefined ? undefined : `${page.name}, ${noun ?? 'voetballer'}${from}.`,
    noun === undefined ? undefined : `${page.name}, ${noun}.`,
  ].filter((part) => part !== undefined)
  const fits = (text: string) => text.length <= descriptionLength

  if (openings.length === 0 && seasons !== undefined) {
    const whole = `${page.name} speelde ${seasons}.`

    return fits(whole) ? append(whole, rest) : `${page.name}.`
  }

  const opening = openings.find(fits)

  if (opening === undefined) {
    return `${page.name}.`
  }
  // Without the whole first sentence, nothing comes after it.
  if (opening !== openings[0]) {
    return opening
  }

  return append(opening, [...(seasons === undefined ? [] : [`${capital(seasons)}.`]), ...rest])
}

/** The sentences behind a text, up to the first that does not fit. */
function append(start: string, sentences: readonly string[]) {
  let text = start

  for (const sentence of sentences) {
    const longer = `${text} ${sentence}`

    if (longer.length > descriptionLength) {
      break
    }
    text = longer
  }

  return text
}

/** His internationals, or else the clubs before and after ours, each a sentence. */
function careerText(facts: PlayerFixedFacts | undefined) {
  const [international] = facts?.internationals ?? []

  if (international !== undefined) {
    const { caps, team } = international

    return [
      caps === undefined
        ? `Hij speelde interlands voor ${team}.`
        : `Hij speelde ${written(caps)} ${caps === 1 ? 'interland' : 'interlands'} voor ${team}.`,
    ]
  }

  const clubs = (when: 'after' | 'before') =>
    [...(facts?.clubs ?? [])]
      .filter((entry) => entry.when === when)
      .sort((a, b) => a.year - b.year)
      .map((entry) => entry.club)
  const before = clubs('before')
  const after = clubs('after')

  return [
    before.length === 0 ? undefined : `Eerder speelde hij bij ${list(before)}.`,
    after.length === 0 ? undefined : `Later speelde hij bij ${list(after)}.`,
  ].filter((part) => part !== undefined)
}

/**
 * How many seasons he had with us and which years. A player of the squad of now has no last
 * year yet.
 */
function seasonsText({ inSquadNow, seasons }: Pick<PlayerPage, 'inSquadNow' | 'seasons'>) {
  const periods = periodsOf(seasons)

  if (periods.length === 0) {
    return undefined
  }

  const count = new Set(seasons).size
  const many = `${count === 1 ? 'één' : written(count)} ${count === 1 ? 'seizoen' : 'seizoenen'}`
  const years = periods.map(({ first, last }, index) => {
    const start = first.slice(0, 4)

    if (inSquadNow === true && index === periods.length - 1) {
      return `sinds ${start}`
    }

    return first === last ? `in ${first}` : `van ${start} tot ${Number(last.slice(0, 4)) + 1}`
  })

  return `${many} bij sc Heerenveen, ${list(years)}`
}
