import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { TestCertificate, TestMailServerOptions } from './test-mail-server'

import { MailError, sendMail, verifyMail } from './mail'
import { makeTestCertificate, startTestMailServer, testMailPassword, testMailUser } from './test-mail-server'

const USER = testMailUser
const PASSWORD = testMailPassword

const stops: (() => Promise<unknown>)[] = []
let certificate: TestCertificate

beforeAll(() => {
  certificate = makeTestCertificate()
})

afterAll(() => {
  certificate?.remove()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(stops.splice(0).map((stop) => stop()))
})

/** The text of a mail body, as the server received it. */
function bodyOf(data: string) {
  const [head = '', ...rest] = data.split('\r\n\r\n')
  const body = rest.join('\r\n\r\n')

  if (/content-transfer-encoding: base64/i.test(head)) {
    return Buffer.from(body, 'base64').toString('utf8')
  }

  if (/content-transfer-encoding: quoted-printable/i.test(head)) {
    const unwrapped = body.replaceAll('=\r\n', '')
    const bytes = Buffer.from(
      unwrapped.replaceAll(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16))),
      'latin1',
    )

    return bytes.toString('utf8')
  }

  return body
}

/** The header lines of a mail, unfolded. */
function headerOf(data: string, name: string) {
  const head = data.split('\r\n\r\n')[0] ?? ''

  return new RegExp(`^${name}: (.*(?:\\r\\n[ \\t].*)*)$`, 'im').exec(head)?.[1]?.replaceAll(/\r\n[ \t]+/g, ' ')
}

async function startFakeServer(options: TestMailServerOptions = {}) {
  const server = await startTestMailServer(certificate, options)

  stops.push(server.close)

  return server
}

const mail = {
  from: 'Redactie <redactie@example.org>',
  replyTo: 'Bezoeker <bezoeker@example.net>',
  subject: 'Een vraag over de site',
  text: 'Hallo,\n\nIk heb een vraag.\n',
  to: 'fansite@example.org',
}

describe('sendMail', () => {
  it('sends the mail to the server, over TLS and after logging in', async () => {
    const { env, received } = await startFakeServer()

    await sendMail(mail, env)

    expect(received).toHaveLength(1)
    expect(received[0]).toMatchObject({
      from: 'redactie@example.org',
      secure: true,
      to: ['fansite@example.org'],
      user: USER,
    })
    expect(headerOf(received[0]!.data, 'From')).toBe('Redactie <redactie@example.org>')
    expect(headerOf(received[0]!.data, 'To')).toBe('fansite@example.org')
    expect(headerOf(received[0]!.data, 'Reply-To')).toBe('Bezoeker <bezoeker@example.net>')
    expect(headerOf(received[0]!.data, 'Subject')).toBe('Een vraag over de site')
    expect(bodyOf(received[0]!.data).trim()).toBe('Hallo,\r\n\r\nIk heb een vraag.')
  })

  it('sends from MAIL_FROM when the mail names no sender, and without a reply-to when it names none', async () => {
    const { env, received } = await startFakeServer()

    await sendMail({ subject: 'Hoi', text: 'Tekst', to: 'fansite@example.org' }, env)

    expect(received[0]?.from).toBe('fansite@example.org')
    expect(headerOf(received[0]!.data, 'From')).toBe('sc Heerenveen Fansite <fansite@example.org>')
    expect(headerOf(received[0]!.data, 'Reply-To')).toBeUndefined()
  })

  it('sends HTML beside the plain text, with an attached image the HTML can show', async () => {
    const { env, received } = await startFakeServer()
    const content = Buffer.from('een plaatje').toString('base64')

    await sendMail(
      {
        ...mail,
        attachments: [{ cid: 'schild@fansite', content, contentType: 'image/png', filename: 'schild.png' }],
        html: '<p>Hallo <img src="cid:schild@fansite" alt=""></p>',
      },
      env,
    )

    const data = received[0]!.data

    expect(data).toMatch(/Content-Type: multipart\/alternative/iu)
    expect(data).toMatch(/Content-Type: text\/plain/iu)
    expect(data).toMatch(/Content-Type: text\/html/iu)
    expect(data).toContain('Content-ID: <schild@fansite>')
    expect(data).toMatch(/Content-Disposition: inline; filename=schild\.png/iu)
    expect(data).toContain(content)
  })

  it('writes only the plain text to the log when there is no mail server', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

    await sendMail({ ...mail, html: '<p>Niet in het logboek</p>' }, { SITE_ENV: 'local' })

    expect(log.mock.calls.join('')).toContain('Ik heb een vraag.')
    expect(log.mock.calls.join('')).not.toContain('<p>')
  })

  it('keeps accents and a long line of text intact', async () => {
    const { env, received } = await startFakeServer()
    const text = `Beste redactie, ${'één lange regel met ë en ï en €, '.repeat(10)}\n\n.Een regel die met een punt begint.\n`

    await sendMail({ ...mail, subject: 'Vraag over Abe Lenstra – “de Fries”', text }, env)

    // The server takes the last line break as part of the end of the message.
    expect(bodyOf(received[0]!.data).replaceAll('\r\n', '\n')).toBe(text.trimEnd())
    expect(headerOf(received[0]!.data, 'Subject')).toMatch(/^=\?UTF-8\?/)
  })

  it.each(['Regel\nBcc: iemand@example.net', 'Regel\r\nBcc: iemand@example.net', 'Regel\rBcc: iemand@example.net'])(
    'refuses a subject with a new line, and sends nothing',
    async (subject) => {
      const { env, received } = await startFakeServer()

      await expect(sendMail({ ...mail, subject }, env)).rejects.toThrow(MailError)
      await expect(sendMail({ ...mail, subject }, env)).rejects.toThrow('The subject of the mail has a new line')
      expect(received).toEqual([])
    },
  )

  it.each(['from', 'to', 'replyTo'] as const)(
    'refuses a new line in the %s address, and sends nothing',
    async (field) => {
      const { env, received } = await startFakeServer()
      const injected = { ...mail, [field]: 'bezoeker@example.net\nBcc: iemand@example.net' }

      await expect(sendMail(injected, env)).rejects.toThrow(MailError)
      await expect(sendMail(injected, env)).rejects.not.toThrow('iemand@example.net')
      expect(received).toEqual([])
    },
  )

  it.each([
    'a@example.net, b@example.net',
    'a@example.net;b@example.net',
    'geen adres',
    'a(werk)@example.net',
    '<a@example.net> <b@example.net>',
    'a@example.net\n',
    ' a@example.net',
  ])('refuses %j as the address of the visitor, because it is not exactly one email address', async (replyTo) => {
    const { env, received } = await startFakeServer()

    await expect(sendMail({ ...mail, replyTo }, env)).rejects.toThrow(MailError)
    expect(received).toEqual([])
  })

  it('fails with a MailError that keeps the password, the recipient and the text out of its message', async () => {
    const { env, received } = await startFakeServer()

    const failure = await sendMail(mail, { ...env, SMTP_PASSWORD: 'een-ander-wachtwoord' }).catch(
      (error: unknown) => error,
    )

    expect(failure).toBeInstanceOf(MailError)
    expect(failure).toHaveProperty('code', 'EAUTH')
    expect((failure as MailError).message).toBe('Could not send the mail (EAUTH)')
    expect((failure as MailError).cause).toBeUndefined()
    expect(received).toEqual([])
  })

  it('does not repeat the recipient or the reply of the server when the server refuses the mail', async () => {
    const { env } = await startFakeServer({ recipientReply: '550 5.1.1 <{address}>: Recipient address rejected' })
    const failure = await sendMail({ ...mail, text: 'Een geheim bericht' }, env).catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(MailError)
    expect(failure).toHaveProperty('code', 'EENVELOPE')

    const shown = `${(failure as MailError).message} ${(failure as MailError).stack}`

    expect(shown).not.toContain('fansite@example.org')
    expect(shown).not.toContain('Recipient address rejected')
    expect(shown).not.toContain('geheim')
    expect(shown).not.toContain(PASSWORD)
  })

  it('does not send over a connection it cannot encrypt, so the password never travels in the clear', async () => {
    const { env, received } = await startFakeServer({ startTls: false })

    await expect(sendMail(mail, env)).rejects.toThrow('Could not send the mail (ETLS)')
    expect(received).toEqual([])
  })

  it('fails with a MailError when nothing answers', async () => {
    const { close, env } = await startFakeServer()

    await close()

    await expect(sendMail(mail, env)).rejects.toThrow('Could not send the mail (ESOCKET)')
  })

  it('writes the mail in the log of the developer, and sends nothing, without SMTP settings on local', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

    await sendMail({ subject: 'Hoi', text: 'De tekst van de mail', to: 'fansite@example.org' }, { SITE_ENV: 'local' })

    expect(log).toHaveBeenCalledOnce()
    expect(log.mock.calls[0]?.[0]).toContain('No mail was sent')
    expect(log.mock.calls[0]?.[0]).toContain('To: fansite@example.org')
    expect(log.mock.calls[0]?.[0]).toContain('Subject: Hoi')
    expect(log.mock.calls[0]?.[0]).toContain('De tekst van de mail')
  })

  it('does not write the mail in the log when it sends it', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const { env } = await startFakeServer()

    await sendMail(mail, { ...env, SITE_ENV: 'local' })

    expect(log).not.toHaveBeenCalled()
  })

  it.each(['acceptance', 'production'])('refuses to log the mail instead of sending it on %s', async (siteEnv) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

    await expect(sendMail(mail, { SITE_ENV: siteEnv })).rejects.toThrow('SMTP_HOST is missing')
    expect(log).not.toHaveBeenCalled()
  })
})

describe('verifyMail', () => {
  it('logs in without sending a mail, and closes the connection', async () => {
    const { connections, env, received } = await startFakeServer()

    await verifyMail(env)

    expect(received).toEqual([])
    await vi.waitFor(() => expect(connections()).toBe(0))
  })

  it('says that the server refused the login, without what the server answered', async () => {
    const { connections, env } = await startFakeServer({
      loginReply: `535 5.7.8 Wrong password for ${USER} on mail.example.org`,
    })

    const failure = await verifyMail(env).catch((error: unknown) => error)

    expect(failure).toMatchObject({ code: 'EAUTH', responseCode: 535 })
    expect(`${(failure as MailError).message} ${(failure as MailError).stack}`).not.toMatch(
      new RegExp(`${USER}|Wrong password|mail\\.example\\.org`),
    )
    await vi.waitFor(() => expect(connections()).toBe(0))
  })

  it('gives up on a server that does not answer, and closes the connection', async () => {
    const { connections, env } = await startFakeServer({ silent: true })

    await expect(verifyMail(env, { timeout: 200 })).rejects.toMatchObject({ code: 'ETIMEDOUT' })
    await vi.waitFor(() => expect(connections()).toBe(0), { timeout: 10_000 })
  })

  it('says that nothing answers when nothing listens', async () => {
    const { close, env } = await startFakeServer()

    await close()

    await expect(verifyMail(env)).rejects.toMatchObject({ code: 'ESOCKET' })
  })

  it('does not log in over a connection it cannot encrypt', async () => {
    const { env } = await startFakeServer({ startTls: false })

    await expect(verifyMail(env)).rejects.toMatchObject({ code: 'ETLS' })
  })
})
