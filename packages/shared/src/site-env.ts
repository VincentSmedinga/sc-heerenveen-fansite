import * as z from 'zod'

/** Which environment the site and the importer run in. */
export const siteEnvSchema = z.object({
  SITE_ENV: z.enum(['local', 'acceptance', 'production']),
})

// The address of each environment (see the decision Adressen in
// docs/beslissingen/hosting-en-data/). Locally it is `next dev`.
export const siteOrigins = {
  acceptance: 'https://acc.sc.heerenveen.org',
  local: 'http://localhost:3000',
  production: 'https://sc.heerenveen.org',
} as const

/**
 * Whether a value is the address of a service without a path, query or login: `https`, and
 * `http` only on your own computer, for the tests.
 */
export function isServiceAddress(value: string, siteEnv: string) {
  const url = URL.canParse(value) ? new URL(value) : undefined
  const protocols = siteEnv === 'local' ? ['https:', 'http:'] : ['https:']

  return url !== undefined && protocols.includes(url.protocol) && url.href === `${url.origin}/`
}

/** The environment in the words of a mail. */
export const environmentNames = { acceptance: 'acceptatie', local: 'lokaal', production: 'productie' } as const
