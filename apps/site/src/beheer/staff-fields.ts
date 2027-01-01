// The fields of the form that adds or changes a member of the staff of a season (issue 3050).
// The form is a client component, so nothing here needs the database.

/** The value of the choice that adds a function instead of picking one. */
export const newFunctionChoice = 'nieuw'

export const staffFieldNames = ['naam', 'functie', 'enkelvoud', 'meervoud'] as const

export type StaffFieldName = (typeof staffFieldNames)[number]

/** What the form holds: the name, the chosen function and the words of a new one. */
export type StaffValues = Record<StaffFieldName, string>

export const emptyStaffValues: StaffValues = { enkelvoud: '', functie: '', meervoud: '', naam: '' }

/** An error per field; `algemeen` belongs to none. */
export type StaffErrors = Partial<Record<'algemeen' | StaffFieldName, string>>

/** What a form that did not work comes back with. */
export type StaffFormState = { errors: StaffErrors; values: StaffValues }

/** The id of the form, for the buttons in the toolbar. */
export const staffFormId = 'staflid'
