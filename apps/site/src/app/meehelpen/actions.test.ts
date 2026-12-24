import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as MailModule from '#src/mail'

import { emptyHelpState } from '#src/help-message'
import { MailError } from '#src/mail'

const sendMail = vi.hoisted(() => vi.fn())
const findHelpPage = vi.hoisted(() => vi.fn())
const requestHeaders = vi.hoisted(() => ({ current: new Headers() }))

vi.mock('#src/mail', async (importOriginal) => ({ ...(await importOriginal<typeof MailModule>()), sendMail }))
vi.mock('#src/help-page', () => ({ findHelpPage }))
vi.mock('next/headers', () => ({ headers: () => Promise.resolve(requestHeaders.current) }))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect to ${path}`)
  },
}))

const { sendHelpMessage } = await import('./actions')

function formWith(values: Record<string, string> = {}) {
  const formData = new FormData()

  for (const [name, value] of Object.entries({
    bericht: 'Hij speelde ook voor Testclub.',
    'e-mail': '',
    naam: '',
    pagina: '/spelers/jan-de-vries',
    website: '',
    ...values,
  })) {
    formData.set(name, value)
  }

  return formData
}

const send = (values?: Record<string, string>) => sendHelpMessage(emptyHelpState, formWith(values))
const sent = 'redirect to /meehelpen/verstuurd?pagina=%2Fspelers%2Fjan-de-vries'

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  sendMail.mockReset().mockResolvedValue(undefined)
  findHelpPage.mockReset().mockResolvedValue({ name: 'Jan de Vries', path: '/spelers/jan-de-vries' })
  requestHeaders.current = new Headers({ host: 'localhost:3000', origin: 'http://localhost:3000' })
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('sendHelpMessage', () => {
  it('mails the message with the name and the full address of the page', async () => {
    await expect(send()).rejects.toThrow(sent)

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Help mee: Jan de Vries',
        text: expect.stringContaining('Adres: https://acc.sc.heerenveen.org/spelers/jan-de-vries'),
      }),
    )
  })

  it('names a page without a name by its address', async () => {
    findHelpPage.mockResolvedValue({ path: '/over-ons' })

    await expect(send()).rejects.toThrow('redirect to /meehelpen/verstuurd?pagina=%2Fover-ons')
    expect(sendMail.mock.calls[0]?.[0].subject).toBe('Help mee: https://acc.sc.heerenveen.org/over-ons')
  })

  it('sends without a page when the value is none, and nothing of the value goes along', async () => {
    findHelpPage.mockResolvedValue(undefined)

    await expect(send({ pagina: 'https://evil.example.org' })).rejects.toThrow(/^redirect to \/meehelpen\/verstuurd$/)
    expect(JSON.stringify(sendMail.mock.calls)).not.toContain('evil')
  })

  it('refuses a form of another site', async () => {
    requestHeaders.current = new Headers({ host: 'localhost:3000', origin: 'https://example.org' })

    await expect(send()).resolves.toMatchObject({ failure: 'send' })
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('drops the message of a robot, without reading the database', async () => {
    await expect(send({ website: 'x' })).rejects.toThrow(sent)
    expect(sendMail).not.toHaveBeenCalled()
    expect(findHelpPage).not.toHaveBeenCalled()
  })

  it('keeps the text when the message is wrong', async () => {
    await expect(send({ 'e-mail': 'jan' })).resolves.toMatchObject({
      errors: { 'e-mail': expect.any(String) },
      values: { bericht: 'Hij speelde ook voor Testclub.' },
    })
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('keeps the text and logs none of it when the mail fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    sendMail.mockRejectedValue(new MailError('EAUTH'))

    await expect(send()).resolves.toMatchObject({ failure: 'send', values: { bericht: expect.any(String) } })
    expect(log.mock.calls.flat().join(' ')).not.toContain('Testclub')
  })

  it('takes ten messages an hour, and no more', async () => {
    vi.advanceTimersByTime(2 * 60 * 60 * 1000)

    for (let at = 0; at < 10; at++) {
      await expect(send()).rejects.toThrow(sent)
    }

    await expect(send()).resolves.toMatchObject({ failure: 'limit' })
    expect(sendMail).toHaveBeenCalledTimes(10)
  })
})
