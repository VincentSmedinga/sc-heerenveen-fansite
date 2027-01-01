import type { Database } from '@fansite/db/client'

import { cookies } from 'next/headers'

import { cookieOptionsOf } from '../login/account-kind'
import { endSession, findSession, startSession } from '../login/sessions'
import { accessKind, adminKind } from './admin-login'

// The gate of acceptance (#302): only a browser with a valid pass sees the site. The proxy asks
// `hasAccess` for every closed path, the login of the admin gives the pass (`grantAccess`) and
// logging out ends it (`endAccess`). See docs/acceptatieomgeving.md, _De poort_.

/** The name of the cookie with the token of the pass. */
export const accessCookieName = accessKind.cookie.name

/** Set by the proxy on the request for the page of the gate, so the layout shows no menu. */
export const gateHeader = 'x-fansite-gate'

/** The page of the gate, which the proxy puts in the place of a closed page. */
export const gatePath = '/toegang'

/** Where the form of the gate posts to. */
export const gateFormPath = '/toegang/aanvragen'

// What somebody without a pass may reach: the login of the admin and the form that asks for its
// mail, the route the check after a deploy reads, robots.txt, and the files the pages of the
// gate and the login need. A browser asks for the manifest and the icons without cookies.
const openPaths = new Set([
  '/apple-touch-icon.png',
  '/beheer/inloggen',
  '/beheer/inloggen/bevestigen',
  '/beheer/inloggen/verstuurd',
  '/favicon.ico',
  '/gezondheid',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/icon.svg',
  '/manifest.webmanifest',
  '/robots.txt',
  '/theme.js',
  gateFormPath,
])

/** Ends the pass of this browser, on the server and in the browser, if it has one. */
export async function endAccess(db: Database) {
  const store = await cookies()
  const token = store.get(accessCookieName)?.value

  if (token === undefined) {
    return
  }

  await endSession(db, accessKind, token)
  store.set(accessCookieName, '', { ...cookieOptionsOf(accessKind), maxAge: 0 })
}

/**
 * Gives this browser a pass for the account of the admin session that just began, in place of
 * the one it had.
 */
export async function grantAccess(db: Database, sessionToken: string) {
  const user = await findSession(db, adminKind, sessionToken)

  if (user === undefined) {
    return
  }

  await endAccess(db)
  ;(await cookies()).set(accessCookieName, await startSession(db, accessKind, user.id), cookieOptionsOf(accessKind))
}

/**
 * Whether the token of a pass is valid now: known, not ended, and of an account that is on. A
 * valid one counts as a request, at most once an hour.
 */
export async function hasAccess(db: Database, token: string, now = new Date()) {
  return (await findSession(db, accessKind, token, now)) !== undefined
}

/** Whether a path is open to everybody. The scripts, styles and fonts of the build are. */
export function isOpenPath(pathname: string) {
  return openPaths.has(pathname) || pathname.startsWith('/_next/static/')
}
