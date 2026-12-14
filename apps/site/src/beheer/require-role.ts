import type { AdminRole } from '@fansite/db/schema'

import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { getDatabase } from '../database'
import { cookieOptionsOf } from '../login/account-kind'
import { adminKind } from './admin-login'
import { withReturn } from './login-return'
import { findSession } from './sessions'

/** The name of the cookie of the admin. The only other cookie is that of supporters (/fans). */
export const sessionCookieName = adminKind.cookie.name

/** The address of the login page, where somebody without a session goes. */
export const loginPath = '/beheer/inloggen'

/**
 * What the cookie of the admin is made of. It holds the token of the session and nothing else.
 * The browser sends it only under /beheer, never to a page of the site, and a script on a page
 * can't read it. It lasts as long as a session can, but the server decides: a session that has
 * ended or been revoked doesn't work, whatever the browser still holds.
 *
 * It is `Secure` everywhere but in the development server, because Safari doesn't keep a
 * `Secure` cookie on http://localhost. The choice comes from `NODE_ENV` and never from the
 * `Host` header or the protocol of the request, which the sender picks. A built site, on
 * acceptance, in production and in the checks, always sets `Secure`.
 */
export const sessionCookieOptions = cookieOptionsOf(adminKind)

/** The account that is logged in. */
export type AdminContext = { email: string; firstName: string; role: AdminRole; userId: number }

/**
 * The one check of the admin: who is logged in, and may this role do this? Every page, route
 * and server action under /beheer calls it first. The proxy is no guard: it sees a path, not
 * which action a request calls, and a path it doesn't match is open. Without a session it sends
 * the visitor to the login page; with a session of another role it answers as if the page isn't
 * there. `routes.test.ts` goes through all of them and fails for one that doesn't call it.
 */
export async function requireRole(...allowed: readonly AdminRole[]): Promise<AdminContext> {
  const token = (await cookies()).get(sessionCookieName)?.value

  if (token === undefined || token === '') {
    redirect(loginPath)
  }

  const session = await findSession(getDatabase().db, token)

  if (session === undefined) {
    redirect(loginPath)
  }

  if (!allowed.includes(session.role)) {
    notFound()
  }

  return session
}

/**
 * Sends somebody without a session to the login page with the number of a mail about doubtful
 * items, so the login ends on the page of that mail (issue 2091). It is no check: the page and
 * each action call `requireRole` after it. Without a number it does nothing.
 */
export async function sendToLoginForMail(mail: number | undefined) {
  if (mail === undefined) {
    return
  }

  const token = await sessionToken()

  if (token === undefined || (await findSession(getDatabase().db, token)) === undefined) {
    redirect(withReturn(loginPath, mail))
  }
}

/**
 * The token in the cookie, or `undefined` without one. It does not check the session;
 * `findSession` does.
 */
export async function sessionToken() {
  const token = (await cookies()).get(sessionCookieName)?.value

  return token === undefined || token === '' ? undefined : token
}
