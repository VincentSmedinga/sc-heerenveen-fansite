import { Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

/** A part of the line, or nothing when the card has no such limit. */
type Part = false | null | string | undefined

const present = (parts: readonly Part[]) =>
  parts.filter((part): part is string => typeof part === 'string' && part !== '')

/** What a card counts: in the singular with its article, and in the plural. */
export type Counted = { many: string; one: string }

/**
 * What limits the data of a card, as one short line at the end of the card, after the content
 * and the legend and before the link to more and the credit. `limits` say what the card counts,
 * such as "alleen de Eredivisie" or "sinds 1990/91". `missing` are whole sentences, which
 * follow after a full stop. Most say what we don't know (see `missingData`): "Alleen de
 * Eredivisie. Van 1 van de 14 wedstrijden kennen we de doelpunten niet." One can say more
 * about a limit, such as how many clubs meet it. Complete data are the default and say
 * nothing, so without a part it shows nothing. Every limit of a card goes in this one line.
 */
export function DataLine({ limits = [], missing = [] }: { limits?: readonly Part[]; missing?: readonly Part[] }) {
  const words = present(limits).join(', ')
  const sentences = present(missing)
  const first =
    words === '' ? [] : [`${words.charAt(0).toUpperCase()}${words.slice(1)}${sentences.length > 0 ? '.' : ''}`]
  const line = [...first, ...sentences].join(' ')

  return line === '' ? null : (
    <Text appearance="meta" className="hf-text-remark">
      {line}
    </Text>
  )
}

/**
 * The limits of a card that doesn't follow a choice of the page (#2705): what it counts, and
 * then the same words on every card, so the line reads "Alle competities, ook bij een andere
 * keuze."
 */
export const whateverChosen = (counts: string) => [counts, 'ook bij een andere keuze'] as const

export const counted = {
  goals: { many: 'doelpunten', one: 'het doelpunt' },
  homeMatches: { many: 'thuiswedstrijden', one: 'de thuiswedstrijd' },
  matches: { many: 'wedstrijden', one: 'de wedstrijd' },
  players: { many: 'spelers', one: 'de speler' },
} as const satisfies Record<string, Counted>

/** What a dash means under a table with the number of visitors of each match. */
export const unknownCrowdDash = 'Een streepje: van die wedstrijd kennen we het aantal niet.'

/**
 * The sentence that says what we don't know: "Van 92 van de 1.200 wedstrijden kennen we de
 * minuten van de doelpunten niet." for the `total` of which we know `what` for `known`. Nothing
 * when we know it for all of them.
 */
export function missingData(known: number, total: number, what: string, noun: Counted = counted.matches) {
  const missing = total - known

  if (missing <= 0) return undefined

  const which = total === 1 ? noun.one : `${formatNumber(missing)} van de ${formatNumber(total)} ${noun.many}`

  return `Van ${which} kennen we ${what} niet.`
}
