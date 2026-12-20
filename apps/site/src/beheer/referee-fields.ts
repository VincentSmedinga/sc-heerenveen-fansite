// The fields of the form of a referee in the admin (#2242), for the server and the browser.

export type RefereeFieldName = 'achternaam' | 'land' | 'tussenvoegsel' | 'voornaam'

export type RefereeFormState = {
  errors: Partial<Record<RefereeFieldName, string>>
  /** A save that did not work and has no field. */
  failure?: string
  values: RefereeValues
}

export type RefereeValues = Record<RefereeFieldName, string>

export const refereeSummaryId = 'scheidsrechter-fouten'
export const refereeFailureId = 'scheidsrechter-fout'

/** The full name of a referee: "Jan van der Voorbeeld". */
export function refereeName({
  familyName,
  familyNamePrefix,
  givenName,
}: {
  familyName: string
  familyNamePrefix: null | string
  givenName: null | string
}) {
  return [givenName, familyNamePrefix, familyName].filter(Boolean).join(' ')
}
