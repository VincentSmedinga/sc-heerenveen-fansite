import type { Namesake } from './namesakes'
import type { NewProfile } from './opponent-choices'

// The form of a new profile on the screen that links an opponent's player (#2397): what the
// editor filled in, checked.
import { parseItemId } from './items'
import { checkBirthDate, checkName, type PersonCheckErrors } from './person-checks'
import { describeDetails, profileLabels } from './person-details'

export const newProfileFields = ['voornaam', 'tussenvoegsel', 'achternaam', 'geboren'] as const

/** The errors by the `id` of the field. `wie` asks which of the namesakes it is. */
export type NewProfileErrors = PersonCheckErrors & { wie?: string }

export type NewProfileState = {
  errors: NewProfileErrors
  /** The choice between the profiles with the name and someone else; none until asked. */
  options: { hint: string; label: string; value: string }[]
  values: NewProfileValues
  /** The answer to the question about the name, to keep it next to the error of a field. */
  who?: string | undefined
}

export type NewProfileValues = Record<(typeof newProfileFields)[number], string>

/** The start of the value of "someone else", with the numbers of the profiles he is not. */
const someoneElse = 'nieuw:'

/** The choice between the profiles with the name, and someone else. */
export function namesakeOptions(namesakes: readonly Namesake[]): NewProfileState['options'] {
  const labels = profileLabels(namesakes)

  return [
    ...namesakes.map((one, index) => ({
      hint: describeDetails(one.details),
      label: labels[index]!,
      value: String(one.id),
    })),
    {
      hint: 'We maken een nieuw profiel.',
      label: 'Iemand anders',
      value: `${someoneElse}${namesakes.map(({ id }) => id).join(',')}`,
    },
  ]
}

/**
 * What the form holds: the errors, the existing profile the editor chose, or the new one.
 */
export function readNewProfile(
  formData: FormData,
  now = new Date(),
):
  | { errors: NewProfileErrors; values: NewProfileValues; who: string | undefined }
  | { errors?: undefined; existing: number; profile?: undefined; values: NewProfileValues }
  | { errors?: undefined; existing?: undefined; profile: NewProfile; values: NewProfileValues } {
  const values = Object.fromEntries(
    newProfileFields.map((field) => {
      const value = formData.get(field)

      return [field, typeof value === 'string' ? value.trim().replaceAll(/\s+/gu, ' ') : '']
    }),
  ) as NewProfileValues
  const who = formData.get('wie')
  const existing = typeof who === 'string' ? parseItemId(who) : undefined

  // A profile chosen from the namesakes needs nothing else of the form.
  if (existing !== undefined) {
    return { existing, values }
  }

  const errors: NewProfileErrors = {}
  const name = checkName(values, errors)
  const birthDate = checkBirthDate(values.geboren, errors, now)

  if (Object.keys(errors).length > 0) {
    return { errors, values, who: typeof who === 'string' ? who : undefined }
  }

  const confirmed =
    typeof who === 'string' && who.startsWith(someoneElse)
      ? who
          .slice(someoneElse.length)
          .split(',')
          .flatMap((one) => parseItemId(one) ?? [])
      : []

  return { profile: { birthDate, confirmed, name }, values }
}
