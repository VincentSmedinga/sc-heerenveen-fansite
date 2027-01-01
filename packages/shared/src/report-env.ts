import * as z from 'zod'

import { parseEnv } from './env.ts'
import { isMailbox } from './mail-env.ts'
import { isServiceAddress, siteEnvSchema } from './site-env.ts'

// The settings of the daily report (#3029), for the importer. Each part is read apart, so wrong
// settings for GoatCounter leave out the visitors and not the whole mail.

const recipientSchema = z.object({
  REPORT_MAIL_TO: z
    .string()
    .refine(isMailbox, 'must be an email address, or a name followed by an address in < >')
    .optional(),
})

const goatCounterSchema = siteEnvSchema
  .extend({
    GOATCOUNTER_READ_TOKEN: z.string().regex(/^\S+$/, 'must not contain spaces'),
    GOATCOUNTER_URL: z.string(),
  })
  .superRefine(({ GOATCOUNTER_URL: address, SITE_ENV }, context) => {
    if (!isServiceAddress(address, SITE_ENV)) {
      context.addIssue({
        code: 'custom',
        message: 'must be an https address without a path, such as https://code.goatcounter.com',
        path: ['GOATCOUNTER_URL'],
      })
    }
  })

/**
 * Where the report reads the visitors: the address of GoatCounter and a key that may only read
 * statistics. It throws when either is missing or wrong, and names the variable without its
 * value.
 */
export function readGoatCounterReadEnv(source: Record<string, string | undefined> = process.env) {
  const { GOATCOUNTER_READ_TOKEN: token, GOATCOUNTER_URL: url } = parseEnv(goatCounterSchema, source)

  return { token, url }
}

const gitHubSchema = z.object({
  GITHUB_READ_TOKEN: z.string().regex(/^\S+$/, 'must not contain spaces').optional(),
})

/**
 * The key that may only read public data on GitHub, for Site › Stand (#3065), or nothing: then
 * GitHub is asked without a key. It throws when the value is wrong, without naming the value.
 */
export function readGitHubToken(source: Record<string, string | undefined> = process.env) {
  return parseEnv(gitHubSchema, source).GITHUB_READ_TOKEN
}

/** Who gets the daily report, or nothing when nobody does: then there is no report. */
export function readReportRecipient(source: Record<string, string | undefined> = process.env) {
  return parseEnv(recipientSchema, source).REPORT_MAIL_TO
}
