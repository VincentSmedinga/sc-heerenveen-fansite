// What the form of a person is made of (issue 1164), with nothing the browser should not load:
// the form is a client component, and it imports this file. The checks are in `person-form.ts`.

/** The names of the fields of the form, in the order of the form, also their `id`. */
export const personFieldNames = [
  'voornaam',
  'tussenvoegsel',
  'achternaam',
  'wikipedia',
  'wikipedia-niet-beschikbaar',
  'geboren',
  'geboren-niet-beschikbaar',
  'overleden',
  'land',
  'linie',
  'kant',
  'reden',
] as const

export type PersonFieldName = (typeof personFieldNames)[number]

/** The parts of the form, in its order: each has an address of its own. */
export const personParts = ['naam', 'leven', 'land', 'linie', 'rugnummers'] as const

export type PersonPart = (typeof personParts)[number]

/** What the navigation and the heading of a part say. */
export const personPartLabels: Record<PersonPart, string> = {
  land: 'Land',
  leven: 'Leven',
  linie: 'Linie en kant',
  naam: 'Naam',
  rugnummers: 'Rugnummers',
}

/**
 * The fields of each part. The reason is on every page. The part Rugnummers has a field per
 * season of the person (`ShirtNumberFieldName`), so it has none here.
 */
export const personPartFields: Record<PersonPart, readonly PersonFieldName[]> = {
  land: ['land'],
  leven: ['geboren', 'geboren-niet-beschikbaar', 'overleden'],
  linie: ['linie', 'kant'],
  naam: ['voornaam', 'tussenvoegsel', 'achternaam', 'wikipedia', 'wikipedia-niet-beschikbaar'],
  rugnummers: [],
}

/** The errors by the `id` of the field. `algemeen` is an error that belongs to no field. */
export type PersonErrors = Partial<Record<'algemeen' | PersonFieldName | ShirtNumberFieldName, string>>

/**
 * What the form shows after a save that did not work: the errors and the values. `merge` is the
 * link to the page that merges two persons, for a page that belongs to another person.
 */
export type PersonFormState = {
  errors: PersonErrors
  merge?: { href: string; label: string }
  values: PersonValues
}

/**
 * What an editor filled in, as text. A field left out is an empty string. The two boxes
 * `-niet-beschikbaar` (issue 1308) are `1` when checked.
 */
export type PersonValues = Record<PersonFieldName, string> & {
  /** The shirt numbers, by the number of the row of the player of the season. */
  rugnummers?: Record<number, ShirtNumberInput>
}

/** The name and `id` of the number field of a season, by the number of its player row. */
export type ShirtNumberFieldName = `rugnummer-${number}`

/** What a shirt number field holds: what the form opened with, and what the editor sends. */
export type ShirtNumberInput = { value: string; was: string }

/** A season of a person with its shirt number, as the part Rugnummers shows it (#2401). */
export type ShirtSeason = {
  /** The other players in the squad of the season who wear this number. */
  doubles: string[]
  /** The number of the row of the player of this season. */
  id: number
  inSquad: boolean
  /** Why the number is changed on the form of the season only; null when it is not locked. */
  locked: 'opstelling' | 'vorig' | null
  number: null | number
  season: string
}

/** Whether a name is one of the parts, also a name such as `constructor` that is no part. */
export function isPersonPart(name: string): name is PersonPart {
  return Object.hasOwn(personPartLabels, name)
}
