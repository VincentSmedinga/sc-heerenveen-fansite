import { createTransport } from 'nodemailer'
import SMTPConnection from 'nodemailer/lib/smtp-connection'

import { contactEmail } from './contact-email.ts'
import { isMailbox, readMailEnv } from './mail-env.ts'

// The mail code of the site and of the importer: the site sends the contact form and the login
// link with it, the importer the alerts about an import that keeps failing.

/**
 * A mail in plain text, which a caller may also give in HTML (see `frameMail`). `from` is
 * MAIL_FROM unless the caller names another address.
 */
export type Mail = {
  attachments?: MailAttachment[] | undefined
  from?: string
  html?: string | undefined
  replyTo?: string
  subject: string
  text: string
  to: string
}

/** A file that travels inside a mail, for the HTML to show with `cid:`. */
export type MailAttachment = {
  cid: string
  /** The bytes in base64. */
  content: string
  contentType: string
  filename: string
}

/**
 * Why a mail was not sent. The message never holds the password, an address or any of the text,
 * because callers log it and the text may be a visitor's message. `code` is the code of the
 * mail library or the mail server, such as EAUTH for a wrong password, ECONNECTION for a server
 * that can't be reached, or EENVELOPE when the mail server or the mail library refused an
 * address.
 */
export class MailError extends Error {
  readonly code: string | undefined
  /** The number the mail server answered with, such as 535, when it did. */
  readonly responseCode: number | undefined

  constructor(message: string, code?: string, responseCode?: number) {
    super(code === undefined ? message : `${message} (${code})`)
    this.name = 'MailError'
    this.code = code
    this.responseCode = responseCode
  }
}

const tenSeconds = 10_000

/**
 * Sends a mail through the mail server in the environment variables (SMTP_HOST and
 * the others), over TLS: port 465 starts with TLS, any other port must switch to it, and a
 * server that can't is not used. It rejects with a `MailError` when the mail is wrong or the
 * server doesn't take it, so the caller can catch that. It tries once.
 *
 * Without those variables, which only the local environment allows, it writes the mail to the
 * log of the developer and sends nothing. That log holds the whole plain text, so it must
 * never be where visitors' messages end up.
 *
 * A new line in the addresses and the subject is refused, so nobody can add headers of their
 * own, and each address must be exactly one mailbox, so nobody can add recipients.
 */
export async function sendMail(mail: Mail, source: Record<string, string | undefined> = process.env) {
  const settings = readMailEnv(source)
  const from = mail.from ?? settings.MAIL_FROM ?? contactEmail

  for (const [field, value] of [
    ['from', from],
    ['to', mail.to],
    ['replyTo', mail.replyTo],
  ] as const) {
    if (value !== undefined && !isMailbox(value)) {
      throw new MailError(`The ${field} address of the mail is not exactly one email address`)
    }
  }

  if (/[\r\n]/.test(mail.subject)) {
    throw new MailError('The subject of the mail has a new line')
  }

  const { SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER } = settings

  if (SMTP_HOST === undefined || SMTP_PASSWORD === undefined || SMTP_PORT === undefined || SMTP_USER === undefined) {
    console.log(
      [
        'No mail was sent: the SMTP settings are not set, which only the local environment allows. This is the mail:',
        `From: ${from}`,
        `To: ${mail.to}`,
        ...(mail.replyTo === undefined ? [] : [`Reply-To: ${mail.replyTo}`]),
        `Subject: ${mail.subject}`,
        '',
        mail.text,
      ].join('\n'),
    )

    return
  }

  const transport = createTransport({
    auth: { pass: SMTP_PASSWORD, user: SMTP_USER },
    ...serverOptions(SMTP_HOST, SMTP_PORT),
  })

  try {
    await transport.sendMail({
      attachments: mail.attachments?.map((file) => ({ ...file, contentDisposition: 'inline', encoding: 'base64' })),
      // A mail never reads a file or an address of its own.
      disableFileAccess: true,
      disableUrlAccess: true,
      from,
      html: mail.html,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
      to: mail.to,
    })
  } catch (error) {
    throw mailError('Could not send the mail', error)
  } finally {
    transport.close()
  }
}

/**
 * Logs in to the mail server in the environment variables and closes the connection again,
 * without sending a mail. It rejects with a `MailError` when the server refuses the login
 * (EAUTH), doesn't answer within `timeout` milliseconds (ETIMEDOUT) or can't be reached.
 * The connection is closed in every case.
 */
export async function verifyMail(
  source: Record<string, string | undefined> = process.env,
  { timeout = 3 * tenSeconds }: { timeout?: number } = {},
) {
  const { SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER } = readMailEnv(source)

  if (SMTP_HOST === undefined || SMTP_PASSWORD === undefined || SMTP_PORT === undefined || SMTP_USER === undefined) {
    throw new MailError('The settings of the mail server are not set')
  }

  const connection = new SMTPConnection(serverOptions(SMTP_HOST, SMTP_PORT))
  let timer: NodeJS.Timeout | undefined

  try {
    await new Promise<void>((resolve, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error('Too slow'), { code: 'ETIMEDOUT' })), timeout)
      // Both stay on, so a late error of a closed connection never ends the process.
      connection.on('error', reject)
      connection.on('end', () => reject(Object.assign(new Error('Closed'), { code: 'ECONNECTION' })))
      connection.connect((failed) => {
        if (failed) {
          reject(failed)

          return
        }

        connection.login({ credentials: { pass: SMTP_PASSWORD, user: SMTP_USER } }, (refused) => {
          if (refused) {
            reject(refused)
          } else {
            resolve()
          }
        })
      })
    })
  } catch (error) {
    throw mailError('Could not log in to the mail server', error)
  } finally {
    clearTimeout(timer)
    connection.close()
  }
}

/**
 * A `MailError` for an error of the mail library. It keeps only the codes, never the error
 * itself, also not as a cause: its message can quote an address, the name of the server or the
 * reply of the server.
 */
function mailError(message: string, error: unknown) {
  const { code, responseCode } = (typeof error === 'object' && error !== null ? error : {}) as {
    code?: unknown
    responseCode?: unknown
  }

  return new MailError(
    message,
    typeof code === 'string' && /^[A-Z]+$/.test(code) ? code : undefined,
    typeof responseCode === 'number' && Number.isInteger(responseCode) ? responseCode : undefined,
  )
}

/** How to reach the mail server: over TLS always, and with a limit on each wait. */
function serverOptions(host: string, port: number) {
  return {
    connectionTimeout: tenSeconds,
    greetingTimeout: tenSeconds,
    host,
    port,
    requireTLS: port !== 465,
    secure: port === 465,
    socketTimeout: 3 * tenSeconds,
  }
}
