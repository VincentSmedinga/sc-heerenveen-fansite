import * as z from 'zod'

import { parseEnv } from './env.ts'
import { siteEnvSchema } from './site-env.ts'

// No brackets: nodemailer reads text between them as a comment, so the mail would go to another
// address than the one we checked. The name in front of an address may have them.
const address = String.raw`[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+`
const mailbox = new RegExp(String.raw`^(?:${address}|[^<>,;:"\\\r\n]*<${address}>)$`)

/**
 * Whether a string is exactly one mailbox: an address, or an address in angle brackets after a
 * name, as in `Naam <naam@example.org>`. A comma, a semicolon or a new line never passes, so
 * one value can't name a second recipient or start a second header. An address with `(` or `)`
 * doesn't pass either.
 */
export function isMailbox(value: string) {
  return mailbox.test(value)
}

/**
 * The settings of the mail server, and the address that mail comes from. See
 * `requireSmtpOutsideLocal` for which are needed.
 */
export const mailEnvSchema = z.object({
  MAIL_FROM: z
    .string()
    .refine(isMailbox, 'must be an email address, or a name followed by an address in < >')
    .optional(),
  SMTP_HOST: z
    .string()
    .regex(/^[\w.-]+$/, 'must be the name of a server, without a port or a scheme')
    .optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_USER: z.string().optional(),
})

/**
 * Where the importer mails when an import keeps failing. Optional: without it the importer
 * writes a line in its log and carries on.
 */
export const alertEnvSchema = z.object({
  ALERT_MAIL_TO: z
    .string()
    .refine(isMailbox, 'must be an email address, or a name followed by an address in < >')
    .optional(),
})

const smtpVariables = ['MAIL_FROM', 'SMTP_HOST', 'SMTP_PASSWORD', 'SMTP_PORT', 'SMTP_USER'] as const

/**
 * Refines a schema that has SITE_ENV and the variables above. On acceptance and production all
 * five are required, so the site doesn't start without them. Locally they may all be missing,
 * and the mail goes to the log of the developer, but never some of them: a half-filled set is a
 * mistake the developer would only find out when sending.
 */
export function requireSmtpOutsideLocal(
  env: Partial<Record<(typeof smtpVariables)[number], unknown>> & { SITE_ENV: string },
  ctx: z.RefinementCtx,
) {
  const noneSet = smtpVariables.every((name) => env[name] === undefined)

  if (env.SITE_ENV === 'local' && noneSet) {
    return
  }

  for (const name of smtpVariables) {
    if (env[name] === undefined) {
      ctx.addIssue({ code: 'custom', message: 'is missing', path: [name] })
    }
  }
}

// What sendMail needs: the settings of the mail server, and SITE_ENV to know whether they may
// be missing. It doesn't need the database, so the command that sends a test mail on the host
// runs without DATABASE_URL.
const mailSchema = siteEnvSchema.extend(mailEnvSchema.shape).superRefine(requireSmtpOutsideLocal)

// Everything the importer needs to mail an alert, none of it optional, for the check of that
// (`import.mjs --check-mail`). SITE_ENV doesn't matter here: a host must have all of it.
const mailCheckSchema = siteEnvSchema.extend(mailEnvSchema.required().shape).extend(alertEnvSchema.required().shape)

/** Reads where alerts go, and checks it. See `alertEnvSchema`. */
export function readAlertEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(alertEnvSchema, source)
}

/**
 * Checks that every setting for mailing an alert is there and valid: ALERT_MAIL_TO, SITE_ENV
 * and the five of the mail server. The error names each one that isn't, without a value.
 */
export function readMailCheckEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(mailCheckSchema, source)
}

/**
 * Reads the settings for sending mail (see sendMail) and checks them. It reads them when the
 * code runs, and only them and SITE_ENV.
 */
export function readMailEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(mailSchema, source)
}
