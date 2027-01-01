'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'

import { grantAccess } from '#src/beheer/access'
import { handleLoginRequest } from '#src/beheer/login'
import { sendLoginMail } from '#src/beheer/login-mail'
import { parseReturn, returnPathOf, withReturn } from '#src/beheer/login-return'
import { sessionCookieName, sessionCookieOptions } from '#src/beheer/require-role'
import { redeemLoginCode, redeemLoginLink } from '#src/beheer/sessions'
import { getDatabase } from '#src/database'
import { isGated, originOf } from '#src/env'

// The only three actions of the admin that a visitor without a session may call.
// require-role.test.ts names this file as the exception; every other action under /beheer
// starts with requireRole.

/**
 * Logs in with the link: it uses the link up, starts a session and puts its token in the
 * cookie. The page of the link binds the token of the link to the action (`logIn.bind(null,
 * token, mail)`), which Next.js keeps encrypted in the form. `returnTo` is the number of a mail
 * about doubtful items or a path of our own site to go back to; anything else ends on the start
 * of the admin.
 */
export async function logIn(token: string, returnTo: unknown) {
  const sessionToken = typeof token === 'string' ? await redeemLoginLink(getDatabase().db, token) : undefined

  if (sessionToken === undefined) {
    redirect(withReturn('/beheer/inloggen?fout=link', returnTo))
  }

  await startedSession(sessionToken)

  redirect(returnPathOf(returnTo))
}

/**
 * Logs in with the code from the mail, on the page "verstuurd": the app on the Home
 * Screen has a cookie jar of its own, so the link, which opens in Safari, can't log it
 * in. The page binds the reference of the request to the action. A code that doesn't work
 * leads back with one message, whatever the reason (see `redeemLoginCode`).
 */
export async function logInWithCode(ref: string, returnTo: unknown, formData: FormData) {
  const code = formData.get('code')
  const sessionToken =
    typeof ref === 'string' && typeof code === 'string' ? await redeemLoginCode(getDatabase().db, ref, code) : undefined

  if (sessionToken === undefined) {
    const query = new URLSearchParams({ fout: 'code', ref: String(ref) }).toString()

    redirect(withReturn(`/beheer/inloggen/verstuurd?${query}`, returnTo))
  }

  await startedSession(sessionToken)

  redirect(returnPathOf(returnTo))
}

/**
 * Asks for a login link. Every address with a good form leads to the same page, "verstuurd",
 * whether it has an account or not (see handleLoginRequest). Only a form that is not an
 * address, or the rate limit, leads back to the form with a message.
 */
export async function requestLoginLink(returnTo: unknown, formData: FormData) {
  const email = formData.get('email')
  const mail = parseReturn(returnTo)
  const result = await handleLoginRequest(
    getDatabase().db,
    typeof email === 'string' ? email : '',
    { defer: after, deliver: sendLoginMail, origin: originOf() },
    mail,
  )

  redirect(
    withReturn(
      result.answer === 'sent'
        ? `/beheer/inloggen/verstuurd?${new URLSearchParams({ ref: result.ref }).toString()}`
        : `/beheer/inloggen?fout=${result.answer === 'invalid' ? 'ongeldig' : 'te-veel'}`,
      mail,
    ),
  )
}

/** Puts the token of a new session in the cookie, and on acceptance also gives a pass. */
async function startedSession(sessionToken: string) {
  ;(await cookies()).set(sessionCookieName, sessionToken, sessionCookieOptions)

  if (isGated()) {
    await grantAccess(getDatabase().db, sessionToken)
  }
}
