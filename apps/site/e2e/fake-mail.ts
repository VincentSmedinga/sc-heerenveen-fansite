import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Where scripts/fake-smtp.js writes the mails the site sends, and the port it listens on (see
 * playwright.config.ts). The port is the one of this worktree (see scripts/worktree-env.js).
 */
export const fakeMailFolder = fileURLToPath(new URL('../.next/fake-smtp', import.meta.url))
export const fakeMailPort = process.env['FAKE_MAIL_PORT'] ?? '2525'

/**
 * The mails the site has sent to the fake mail server so far, as the server received them:
 * headers and body. A body that the mail library encoded (quoted-printable or base64) is
 * decoded, so a test can search for the words in it.
 */
export function sentMails() {
  return (
    readdirSync(fakeMailFolder)
      .filter((name) => name.endsWith('.eml'))
      // In the order they came: mail-10.eml after mail-9.eml, which an order by the name gets
      // wrong.
      .toSorted((a, b) => numberOf(a) - numberOf(b))
      .map((name) => decode(readFileSync(path.join(fakeMailFolder, name), 'latin1')))
  )
}

/**
 * A mail with HTML and the shield has parts inside parts, each with an encoding of its own, so
 * every part is decoded on its own.
 */
function decode(mail: string): string {
  const [head = '', ...rest] = mail.split('\r\n\r\n')
  const body = rest.join('\r\n\r\n')
  // The header of the type can go on over a second line.
  const boundary = /content-type: multipart\/[\s\S]*?boundary="?([^"\r\n;]+)/i.exec(head)?.[1]

  if (boundary !== undefined) {
    return [head, ...body.split(`--${boundary}`).map((part) => decode(part.replace(/^\r\n/, '')))].join('\r\n\r\n')
  }

  if (/content-transfer-encoding: base64/i.test(head)) {
    return `${head}\r\n\r\n${Buffer.from(body, 'base64').toString('utf8')}`
  }

  if (/content-transfer-encoding: quoted-printable/i.test(head)) {
    const bytes = Buffer.from(
      body
        .replaceAll('=\r\n', '')
        .replaceAll(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16))),
      'latin1',
    )

    return `${head}\r\n\r\n${bytes.toString('utf8')}`
  }

  return mail
}

/** The number of the mail in its file name, `mail-12.eml`. */
function numberOf(name: string) {
  return Number(/\d+/.exec(name)?.[0] ?? 0)
}
