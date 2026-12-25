import type { PlayerPosition } from '@fansite/db/schema'

/** The line of a person, by the title of his article, for a line that Wikidata gets wrong. */
export type PersonLineEntry = {
  line: PlayerPosition
  title: string
}

/**
 * The positions of Wikidata (`P413`) that name a line, by Q-number. The label is what Wikidata
 * calls the item (checked on 8 November 2026). A position that is not here says nothing about
 * the line: the importer skips it, and takes the next position of the person. Add a position
 * when a run shows a person whose line is missing because of it.
 */
export const wikidataPositionLines: ReadonlyMap<string, PlayerPosition> = new Map<string, PlayerPosition>([
  ['Q193592', 'middenvelder'], // midfielder
  ['Q201330', 'doelman'], // goalkeeper
  ['Q268258', 'verdediger'], // centre-back
  ['Q280658', 'aanvaller'], // forward
  ['Q336286', 'verdediger'], // defender
  ['Q8025128', 'middenvelder'], // wing half
  ['Q90173132', 'verdediger'], // full-back
  ['Q90326494', 'middenvelder'], // attacking midfielder
  ['Q114358150', 'aanvaller'], // right winger
])

/**
 * The line of a person, by his title, for a line that neither Wikidata nor the squad lists get
 * right. It goes before everything and is never replaced. Add a person after you checked the
 * line.
 *
 * The persons of #1941 started more than half of their matches with a formation, over
 * their whole time at the club and with at least five starts, in another line than the one we
 * kept: the line-ups of those matches showed it.
 *
 * The persons of #2569 were judged on all sources together: the squad lists, the line-ups, the
 * old site and Wikipedia, mostly against a Wikidata that calls a winger a wing half.
 */
export const personLines: readonly PersonLineEntry[] = [
  { line: 'middenvelder', title: 'Harry Decheiver' },
  { line: 'verdediger', title: 'Erik ten Voorde' },
  { line: 'middenvelder', title: 'Joop Gall' },
  { line: 'aanvaller', title: 'René van der Gijp' },
  { line: 'verdediger', title: 'Stanley MacDonald' },
  { line: 'aanvaller', title: 'Alireza Jahanbakhsh' },
  { line: 'aanvaller', title: 'Antoine Colassin' },
  { line: 'aanvaller', title: 'Bilal Başacıkoğlu' },
  { line: 'aanvaller', title: 'Filip Stevanović' },
  { line: 'aanvaller', title: 'Ignacio Tuhuteru' },
  { line: 'aanvaller', title: 'Loizos Loizou' },
  { line: 'aanvaller', title: 'Luciano Narsingh' },
  { line: 'aanvaller', title: 'Marco Rojas' },
  { line: 'aanvaller', title: 'Patrik Ingelsten' },
  { line: 'aanvaller', title: 'Rajiv van La Parra' },
  { line: 'aanvaller', title: 'Reza Ghoochannejhad' },
  { line: 'aanvaller', title: 'Romeo Wouden' },
  { line: 'aanvaller', title: 'Sebastiaan Steur' },
  { line: 'aanvaller', title: 'Tarik Elyounoussi' },
  { line: 'aanvaller', title: 'Tarik Kada' },
  { line: 'aanvaller', title: 'Yanic Wildschut' },
  { line: 'verdediger', title: 'Caner Cavlan' },
  { line: 'verdediger', title: 'Mats Köhlert' },
]

/** The map for `applyManualLines` and the import: a title to its line. */
export function lineMap(list: readonly PersonLineEntry[]): Map<string, PlayerPosition> {
  return new Map(list.map(({ line, title }) => [title, line] as const))
}
