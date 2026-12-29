import { describe, expect, it, vi } from 'vitest'

import { forgetAddress } from '../app/beheer/supporters/adressen/actions'
import { signUp } from '../app/fans/aanmelden/actions'
import { requestLogIn } from '../app/fans/inloggen/actions'
import { requestEmailChange } from '../app/fans/mijn-account/actions'
import { emptyLogInState } from './log-in-form'
import { emptySignUpState } from './sign-up-form'

vi.mock('#src/env', () => ({ originOf: () => 'https://example.org' }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/sign-up-mail', () => ({
  sendCeilingMail: vi.fn(),
  sendChangeEmailMail: vi.fn(),
  sendEmailChangedMail: vi.fn(),
  sendLogInMail: vi.fn(),
  sendMailCeilingMail: vi.fn(),
  sendSignUpMail: vi.fn(),
}))
vi.mock('#src/fans/log-in', () => ({
  handleLogIn: async () => ({ answer: 'invalid', error: 'invalid' }),
  logInPaths: { confirm: '/fans/inloggen/bevestigen' },
  returnPathOf: () => undefined,
}))
vi.mock('#src/fans/sign-up', () => ({
  handleSignUp: async () => ({ answer: 'invalid', errors: { email: 'invalid' } }),
  signUpPaths: { confirm: '/fans/aanmelden/bevestigen' },
}))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter: async () => ({ supporterId: 1 }) }))
vi.mock('#src/fans/change-email', () => ({
  changeEmailPaths: { confirm: '/fans/mijn-account/e-mail', sent: '/fans/mijn-account/e-mail/verstuurd' },
  changeWithCode: vi.fn(),
  changeWithLink: vi.fn(),
  handleChangeEmail: async () => ({ answer: 'invalid', error: 'invalid' }),
}))
vi.mock('#src/beheer/require-role', () => ({ requireRole: async () => ({ userId: 1 }) }))
vi.mock('#src/beheer/supporter-management', () => ({ forgetBlockedAddress: async () => 'invalid' }))
vi.mock('next/server', () => ({ after: vi.fn() }))

const formOf = (field: string, address: string) => {
  const form = new FormData()

  form.set(field, address)

  return form
}

/** The message of each form that asks for an address. */
const forms = {
  'Adressen in Beheer': async (address: string) => (await forgetAddress({ value: '' }, formOf('adres', address))).error,
  'a new address in Mijn account': async (address: string) =>
    (await requestEmailChange({ value: '' }, formOf('e-mail', address)))?.error,
  'logging in': async (address: string) => (await requestLogIn(emptyLogInState, formOf('e-mail', address))).error,
  'signing up': async (address: string) => (await signUp(emptySignUpState, formOf('e-mail', address))).errors.email,
}

describe.each(Object.entries(forms))('the message of an address that is not one: %s', (_form, messageFor) => {
  it('says that brackets are not allowed for an address with brackets (#2863)', async () => {
    expect(await messageFor('tjalle(thuis)@example.org')).toBe('Dit e-mailadres klopt niet. Haakjes mogen er niet in.')
  })

  it('asks to look for the @ otherwise', async () => {
    expect(await messageFor('tjalle')).toBe('Dit e-mailadres klopt niet. Kijk of er een @ in staat.')
  })
})
