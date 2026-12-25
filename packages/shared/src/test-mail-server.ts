// A mail server for the tests of everything that mails: it keeps what it is sent, so no real
// mail leaves a test. It speaks just enough SMTP for `sendMail` and `verifyMail`: STARTTLS,
// AUTH PLAIN and one mail per connection.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import tls from 'node:tls'

export const testMailUser = 'redactie@example.org'
export const testMailPassword = 'zeer-geheim-wachtwoord'

export type ReceivedMail = { data: string; from: string; secure: boolean; to: string[]; user: string | undefined }

export type TestCertificate = {
  cert: string
  /** The path of the certificate, for NODE_EXTRA_CA_CERTS of another process. */
  file: string
  key: string
  /** Removes the files and stops trusting the certificate. */
  remove: () => void
}

export type TestMailServerOptions = {
  /** The reply to every login, such as a refusal. Without it, the right password passes. */
  loginReply?: string
  /** The reply to RCPT TO, such as a refusal. */
  recipientReply?: string
  /** Whether the server takes a connection and then says nothing. */
  silent?: boolean
  /** Whether the server offers STARTTLS. */
  startTls?: boolean
}

/**
 * Makes a certificate for 127.0.0.1 that only this test process trusts, so no private key sits
 * in the repository.
 */
export function makeTestCertificate(): TestCertificate {
  const folder = mkdtempSync(path.join(tmpdir(), 'fansite-mail-'))

  execFileSync(
    'openssl',
    [
      ...['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=127.0.0.1'],
      ...['-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', 'key.pem', '-out', 'cert.pem'],
    ],
    { cwd: folder, stdio: 'ignore' },
  )

  const file = path.join(folder, 'cert.pem')
  const cert = readFileSync(file, 'utf8')
  const trusted = tls.getCACertificates('default')

  tls.setDefaultCACertificates([...trusted, cert])

  return {
    cert,
    file,
    key: readFileSync(path.join(folder, 'key.pem'), 'utf8'),
    remove: () => {
      tls.setDefaultCACertificates(trusted)
      rmSync(folder, { force: true, recursive: true })
    },
  }
}

/** Starts a mail server on a free port of this computer. `env` holds the settings for it. */
export async function startTestMailServer(
  { cert, key }: TestCertificate,
  { loginReply, recipientReply = '250 OK', silent = false, startTls = true }: TestMailServerOptions = {},
) {
  const received: ReceivedMail[] = []
  const open = new Set<net.Socket>()

  const server = net.createServer((plain) => {
    let stream: net.Socket = plain
    let buffer = ''
    let secure = false
    let inData = false
    let current: ReceivedMail = { data: '', from: '', secure: false, to: [], user: undefined }

    const reply = (line: string) => stream.write(`${line}\r\n`)

    const command = (line: string) => {
      const verb = line.split(' ')[0]?.toUpperCase()

      if (verb === 'EHLO' || verb === 'HELO') {
        stream.write(
          [
            '250-localhost',
            ...(startTls && !secure ? ['250-STARTTLS'] : []),
            ...(secure ? ['250-AUTH PLAIN'] : []),
            '250 8BITMIME',
          ].join('\r\n') + '\r\n',
        )
      } else if (verb === 'STARTTLS' && !startTls) {
        reply('502 STARTTLS is not supported')
      } else if (verb === 'STARTTLS') {
        reply('220 Ready to start TLS')
        plain.removeListener('data', onData)
        stream = new tls.TLSSocket(plain, { cert, isServer: true, key })
        stream.on('data', onData)
        secure = true
      } else if (verb === 'AUTH') {
        const [user, password] = Buffer.from(line.split(' ')[2] ?? '', 'base64')
          .toString()
          .split('\0')
          .slice(1)

        if (loginReply !== undefined) {
          reply(loginReply)
        } else if (user === testMailUser && password === testMailPassword) {
          current.user = user
          reply('235 Authentication succeeded')
        } else {
          reply('535 Authentication credentials invalid')
        }
      } else if (verb === 'MAIL') {
        current.from = /<(.*)>/.exec(line)?.[1] ?? ''
        reply('250 OK')
      } else if (verb === 'RCPT') {
        const address = /<(.*)>/.exec(line)?.[1] ?? ''

        if (recipientReply.startsWith('250')) {
          current.to.push(address)
        }

        reply(recipientReply.replace('{address}', address))
      } else if (verb === 'DATA') {
        inData = true
        reply('354 End data with <CR><LF>.<CR><LF>')
      } else if (verb === 'QUIT') {
        reply('221 Bye')
        stream.end()
      } else {
        reply('250 OK')
      }
    }

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString('latin1')

      for (;;) {
        if (inData) {
          const end = buffer.indexOf('\r\n.\r\n')

          if (end === -1) return

          current.data = buffer.slice(0, end).replaceAll('\r\n..', '\r\n.')
          current.secure = secure
          buffer = buffer.slice(end + 5)
          inData = false
          received.push(current)
          current = { data: '', from: '', secure: false, to: [], user: current.user }
          reply('250 OK queued')
        } else {
          const end = buffer.indexOf('\r\n')

          if (end === -1) return

          const line = buffer.slice(0, end)
          buffer = buffer.slice(end + 2)
          command(line)
        }
      }
    }

    open.add(plain)
    plain.on('close', () => open.delete(plain))
    plain.on('error', () => undefined)
    plain.on('data', onData)

    if (!silent) {
      reply('220 localhost ESMTP')
    }
  })

  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))

  const { port } = server.address() as net.AddressInfo

  return {
    /** Stops the server, also with connections that are still open. */
    close: () =>
      new Promise((done) => {
        server.close(done)

        for (const socket of open) {
          socket.destroy()
        }
      }),
    /** How many connections are open now. */
    connections: () => open.size,
    env: {
      MAIL_FROM: 'sc Heerenveen Fansite <fansite@example.org>',
      SITE_ENV: 'acceptance',
      SMTP_HOST: '127.0.0.1',
      SMTP_PASSWORD: testMailPassword,
      SMTP_PORT: String(port),
      SMTP_USER: testMailUser,
    },
    received,
  }
}
