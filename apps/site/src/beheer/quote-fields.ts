// What the screen of the quotes of forum members is made of, with nothing the browser should
// not load. The checks are in `quote-form.ts`, and a test keeps the numbers the same as the
// schema's.

/** The most characters a quote, a screen name and an address hold, as the columns do. */
export const quoteLimits = { screenName: 100, text: 280, url: 300 } as const

/** The most quotes a match has. */
export const mostQuotes = 3

/** What the form says when the match has the most quotes already. */
export const fullQuotesMessage = 'Er zijn al drie citaten. Haal er een weg om een ander toe te voegen.'

/** Where every address of the forum starts. Anything else is not the forum. */
export const forumPrefix = 'https://forum.heerenveen.org/'

/** The fields of the form that adds a quote, in the order of the form. */
export const quoteFieldNames = ['citaat', 'schermnaam', 'bericht'] as const

/** What the form that adds a quote shows after a try: the errors, the values and the focus. */
export type AddQuoteFormState = { errors: QuoteErrors; focus?: string; values: QuoteValues }

/** An error for a field of the form, or `formulier` for one that belongs to no field. */
export type QuoteErrors = Partial<Record<'formulier' | QuoteFieldName, string>>

export type QuoteFieldName = (typeof quoteFieldNames)[number]

/** What an editor filled in, as text. */
export type QuoteValues = Record<QuoteFieldName, string>

/** What the form of the link to the thread shows: the error and what the editor typed. */
export type ThreadFormState = { error?: string; value: string }

export const emptyQuoteValues: QuoteValues = { bericht: '', citaat: '', schermnaam: '' }

/** The `id` of the field of the thread, and its `name`. */
export const threadFieldId = 'draad'

/** The `id` of the form that adds a quote, of its list of errors and its field-less error. */
export const addQuoteFormId = 'citaat-toevoegen'
export const addQuoteSummaryId = 'citaat-toevoegen-fouten'
export const addQuoteFormErrorId = 'citaat-toevoegen-formulierfout'
