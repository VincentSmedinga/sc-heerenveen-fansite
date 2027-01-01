import { databaseEnvSchema, poolEnvSchema } from '@fansite/db/env'
import { parseEnv } from '@fansite/shared/env'
import { mailEnvSchema, requireSmtpOutsideLocal } from '@fansite/shared/mail-env'
import { isServiceAddress, siteEnvSchema, siteOrigins } from '@fansite/shared/site-env'
import * as z from 'zod'

// The mail code is shared with the importer. The site reads the settings through here still.
export { readMailEnv } from '@fansite/shared/mail-env'

// The counting of page views with GoatCounter (#2371, see src/stats.ts). Both or neither:
// without them the site counts nothing.
const statsEnvShape = {
  GOATCOUNTER_TOKEN: z.string().regex(/^\S+$/, 'must not contain spaces').optional(),
  GOATCOUNTER_URL: z.string().optional(),
}
const statsVariables = Object.keys(statsEnvShape) as (keyof typeof statsEnvShape)[]

// With `on` it keeps production out of search engines: every answer gets the noindex header,
// and robots.txt names no sitemap. It is not set now that the site is live. Without the
// variable, or with `off`, only SITE_ENV decides.
const indexEnvShape = {
  NOINDEX: z.enum(['on', 'off'], 'must be on or off').optional(),
}

// With `off` it opens acceptance to everyone, for the tests and the checks that start the site
// with SITE_ENV=acceptance on their own computer or runner (#302). It changes nothing
// elsewhere: local and production never have the gate. Leave it out on the host.
const gateEnvShape = {
  ACCESS_GATE: z.enum(['on', 'off'], 'must be on or off').optional(),
}

/** `https`, and `http` only on your own computer, for the tests. No path, query or login. */
function checkStats(
  env: { GOATCOUNTER_TOKEN?: string | undefined; GOATCOUNTER_URL?: string | undefined; SITE_ENV: string },
  context: z.RefinementCtx,
) {
  const { GOATCOUNTER_TOKEN: token, GOATCOUNTER_URL: address, SITE_ENV } = env

  if (token === undefined && address === undefined) {
    return
  }

  for (const name of statsVariables) {
    if (env[name] === undefined) {
      context.addIssue({ code: 'custom', message: 'is missing', path: [name] })
    }
  }

  if (address === undefined) {
    return
  }

  if (!isServiceAddress(address, SITE_ENV)) {
    context.addIssue({
      code: 'custom',
      message: 'must be an https address without a path, such as https://code.goatcounter.com',
      path: ['GOATCOUNTER_URL'],
    })
  }
}

const schema = databaseEnvSchema
  .extend(poolEnvSchema.shape)
  .extend(siteEnvSchema.shape)
  .extend(mailEnvSchema.shape)
  .extend(statsEnvShape)
  .extend(indexEnvShape)
  .extend(gateEnvShape)
  .superRefine(requireSmtpOutsideLocal)
  .superRefine(checkStats)

const indexSchema = siteEnvSchema.extend(indexEnvShape)

const gateSchema = siteEnvSchema.extend(gateEnvShape)

const statsSchema = siteEnvSchema.extend(statsEnvShape).superRefine(checkStats)

// Set by `pnpm review` (see scripts/review.js), and nowhere else. Optional, and not part of the
// schema above: only the dev server reads it, and the site must start without it.
const reviewEnvSchema = z.object({
  REVIEW_BRANCH: z
    .string()
    .regex(/^[\w./-]+$/, 'must be the name of a branch')
    .optional(),
})

/**
 * Whether only the editors may see the site: on acceptance, unless ACCESS_GATE is `off` (#302).
 * Never on production, whatever ACCESS_GATE holds. It reads only SITE_ENV and ACCESS_GATE.
 */
export function isGated(source: Record<string, string | undefined> = process.env) {
  const { ACCESS_GATE, SITE_ENV } = parseEnv(gateSchema, source)

  return SITE_ENV === 'acceptance' && ACCESS_GATE !== 'off'
}

/**
 * Whether search engines may index this environment. Only production may be found, and not
 * while NOINDEX is `on`. The same build runs on acceptance and on production, so this reads
 * the environment when the server runs, not when it's built. It reads only SITE_ENV and
 * NOINDEX.
 */
export function isIndexable(source: Record<string, string | undefined> = process.env) {
  const { NOINDEX, SITE_ENV } = parseEnv(indexSchema, source)

  return SITE_ENV === 'production' && NOINDEX !== 'on'
}

/**
 * The address of the site in this environment, such as https://sc.heerenveen.org, for what needs full addresses, such as a
 * feed. Like isIndexable, it reads SITE_ENV when the server runs, and only that.
 */
export function originOf(source: Record<string, string | undefined> = process.env) {
  return siteOrigins[parseEnv(siteEnvSchema, source).SITE_ENV]
}

/**
 * Reads the environment variables of the site and checks them. `instrumentation.ts` calls it
 * when the server starts, so a missing or invalid variable stops the site with one clear
 * message.
 */
export function readEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(schema, source)
}

/**
 * The name of the branch that `pnpm review` is showing, for the title of the tab. Only `next
 * dev` has one: a build, and so acceptance and production, never shows a branch, whatever
 * REVIEW_BRANCH holds. It reads only that variable and NODE_ENV.
 */
export function reviewBranch(source: Record<string, string | undefined> = process.env) {
  return source['NODE_ENV'] === 'development' ? parseEnv(reviewEnvSchema, source).REVIEW_BRANCH : undefined
}

/** SITE_ENV alone, such as for the signature of a mail. */
export function siteEnvironment(source: Record<string, string | undefined> = process.env) {
  return parseEnv(siteEnvSchema, source).SITE_ENV
}

/**
 * Where to send page views, or nothing when the site doesn't count them. Like isIndexable, it
 * reads the environment when the server runs.
 */
export function statsSettings(source: Record<string, string | undefined> = process.env) {
  if (statsVariables.every((name) => (source[name] ?? '') === '')) {
    return undefined
  }

  const { GOATCOUNTER_TOKEN: token, GOATCOUNTER_URL: url } = parseEnv(statsSchema, source)

  return token === undefined || url === undefined ? undefined : { token, url }
}
