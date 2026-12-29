import type { SignUpErrors } from './sign-up'

import { invalidAddressMessage } from './log-in-form'
import { screenNameMaxLength, screenNameMinLength } from './screen-name'

// What the form of signing up shows: the names of its fields, its state and the words of its
// messages. The design of the chapter Fans gives the words.

/** The pages of signing up. */
export const signUpPaths = {
  account: '/fans/mijn-account',
  confirm: '/fans/aanmelden/bevestigen',
  form: '/fans/aanmelden',
  sent: '/fans/aanmelden/verstuurd',
} as const

/** The names of the fields, which are also their `id`: an error links to the field with it. */
export const signUpFields = { email: 'e-mail', screenName: 'schermnaam' } as const

/** What the form shows after a submit: the values, the errors per field, and a failure. */
export type SignUpState = {
  errors: { email?: string | undefined; screenName?: string | undefined }
  failure?: 'ceiling' | 'limited'
  values: { email: string; screenName: string }
}

export const emptySignUpState: SignUpState = { errors: {}, values: { email: '', screenName: '' } }

export const screenNameHint = `Andere fans zien hem in de standen. ${screenNameMinLength} tot ${screenNameMaxLength} tekens: letters, cijfers, spaties, punten (.) en streepjes (‘-’ of ‘_’). Een punt staat niet aan het begin of aan het eind.`

export const emailHint = 'Hierheen mailen we een link en een code om in te loggen. Niemand anders ziet het.'

/** The words of a limit, the same for the limit of an address and the ceiling of the site. */
export const failureMessage = 'Het lukt nu even niet. Probeer het over een kwartier opnieuw.'

/** The message of a screen name that another supporter confirmed while this one waited. */
export const takenMeanwhileMessage = 'Een ander koos die schermnaam net eerder. Kies een andere.'

/** The words of the errors of the fields, with the address that was typed. */
export function errorMessages(errors: SignUpErrors, address = ''): SignUpState['errors'] {
  return { email: emailMessage(errors.email, address), screenName: screenNameMessage(errors.screenName) }
}

export function screenNameMessage(error: SignUpErrors['screenName']) {
  switch (error?.problem) {
    case 'character':
      return `Gebruik alleen letters, cijfers, een spatie, een punt, - of _. Dit teken kan niet: ${error.character}`
    case 'dot-edge':
      return 'Een punt staat niet aan het begin of aan het eind van een schermnaam.'
    case 'empty':
      return 'Vul een schermnaam in.'
    case 'length':
      return `Een schermnaam heeft ${screenNameMinLength} tot ${screenNameMaxLength} tekens.`
    case 'no-letter':
      return 'Een schermnaam heeft minstens één letter of cijfer.'
    case 'refused':
      return 'Die naam lijkt op de club, de site of de redactie. Kies een andere.'
    case 'spaces':
      return 'Zet niet twee spaties achter elkaar.'
    case 'taken':
      return 'Die schermnaam is al bezet. Kies een andere.'
    case undefined:
      return undefined
  }
}

function emailMessage(error: SignUpErrors['email'], address: string) {
  switch (error) {
    case 'empty':
      return 'Vul je e-mailadres in.'
    case 'invalid':
      return invalidAddressMessage(address)
    case undefined:
      return undefined
  }
}
