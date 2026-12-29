import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as MailModule from '../mail'

import { sendCeilingMail, sendMailCeilingMail } from './sign-up-mail'

const sendMail = vi.hoisted(() => vi.fn())

vi.mock('../mail', async (importOriginal) => ({ ...(await importOriginal<typeof MailModule>()), sendMail }))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  sendMail.mockReset().mockResolvedValue(undefined)
})

afterEach(() => vi.unstubAllEnvs())

describe('the mails to the editors about a ceiling of Fans', () => {
  it.each([
    ['of sign-ups', sendCeilingMail, 'Veel aanmeldingen bij Fans'],
    ['of mails', sendMailCeilingMail, 'Veel inlogmails bij Fans'],
  ])('is in the frame, in HTML and plain text: the ceiling %s', async (_, send, subject) => {
    await send()

    const [mail] = sendMail.mock.calls[0] as [MailModule.Mail]

    expect(mail.subject).toBe(subject)
    expect(mail.html).toContain(`>${subject}</h1>`)
    expect(mail.html).toContain('<br>')
    expect(mail.text).toContain('https://acc.sc.heerenveen.org')
    expect(mail.text).not.toContain('Omgeving')
  })
})
