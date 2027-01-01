import { after } from 'next/server'

import { gatePath } from '#src/beheer/access'
import { handleLoginRequest } from '#src/beheer/login'
import { sendLoginMail } from '#src/beheer/login-mail'
import { pageParameter, parsePage, withReturn } from '#src/beheer/login-return'
import { getDatabase } from '#src/database'
import { isGated, originOf } from '#src/env'

// Takes the form of the gate of acceptance (#302). It does what the form of /beheer/inloggen
// does, with the same mail, limits and answer for every address. It is a route and not a server
// action, because the form stands on every closed address, and an action posts to the address
// it stands on, which the gate keeps closed.
export async function POST(request: Request) {
  if (!isGated()) {
    return new Response(null, { status: 404 })
  }

  // As Next.js checks a server action: no form of another site may ask for mail. A browser
  // sends `Origin` with every post.
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')

  if (origin !== null && (!URL.canParse(origin) || new URL(origin).host !== host)) {
    return new Response(null, { status: 403 })
  }

  // The form posts as `application/x-www-form-urlencoded`, the default of a browser.
  const form = new URLSearchParams(await request.text().catch(() => ''))
  const email = form.get('email')
  const back = parsePage(form.get(pageParameter)) ?? '/'
  const result = await handleLoginRequest(
    getDatabase().db,
    email ?? '',
    { defer: after, deliver: sendLoginMail, origin: originOf() },
    back,
  )

  if (result.answer === 'sent') {
    return seeOther(
      withReturn(`/beheer/inloggen/verstuurd?${new URLSearchParams({ ref: result.ref }).toString()}`, back),
    )
  }

  return seeOther(withReturn(`${gatePath}?fout=${result.answer === 'invalid' ? 'ongeldig' : 'te-veel'}`, back))
}

// A relative address, so it holds behind the proxy of the host too.
function seeOther(location: string) {
  return new Response(null, { headers: { 'Cache-Control': 'no-store', Location: location }, status: 303 })
}
