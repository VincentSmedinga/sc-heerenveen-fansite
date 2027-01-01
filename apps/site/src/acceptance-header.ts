import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { cache } from 'react'

import { accessCookieName, hasAccess } from './beheer/access'
import { getDatabase } from './database'
import { siteEnvironment } from './env'

/**
 * Whether the header is red: on acceptance, for somebody who is signed in, which is a browser
 * with a valid pass (see beheer/access.ts). So the test environment is told apart from the real
 * site at a glance. The layout and the viewport both ask, once per request.
 */
export const showsAcceptanceHeader = cache(async () => {
  // Not while Next.js builds: SITE_ENV is read where the server runs.
  await connection()

  if (siteEnvironment() !== 'acceptance') {
    return false
  }

  const token = (await cookies()).get(accessCookieName)?.value

  if (token === undefined) {
    return false
  }

  try {
    return await hasAccess(getDatabase().db, token)
  } catch (error) {
    // The name only: the message of a failed query can quote its values.
    console.error(`Could not check a pass (${error instanceof Error ? error.name : 'unknown error'}).`)

    return false
  }
})
