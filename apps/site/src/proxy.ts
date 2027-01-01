import { type NextRequest, NextResponse } from 'next/server'

import { accessCookieName, gateHeader, gatePath, hasAccess, isOpenPath } from './beheer/access'
import { pageParameter } from './beheer/login-return'
import { getDatabase } from './database'
import { isGated, isIndexable } from './env'

/**
 * Blocks requests to other domains: a page loads everything from our own server (editorial
 * principle 3). Next.js needs inline scripts and styles. We allow them rather than use nonces,
 * so a page is the same for every visitor and can be cached (see docs/beslissingen/site/).
 * `next dev` also needs eval, for reloading code while you work. Images may also be `data:`
 * addresses: the image of a card is drawn from one in the browser (see CardShare in the design
 * system), and a `data:` image is in the page itself and asks nothing of another domain.
 * No other site may put a page of ours in a frame (`frame-ancestors 'none'`), because the admin
 * has a login and a framed page can be used for clickjacking. We frame nothing ourselves.
 */
export const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
].join('; ')

/** Whether a path is the admin or under it. `/beheerder` is not. */
export function isAdminPath(pathname: string) {
  return pathname === '/beheer' || pathname.startsWith('/beheer/')
}

/** Whether a path is the chapter Fans or under it. `/fansite` is not. */
export function isFansPath(pathname: string) {
  return pathname === '/fans' || pathname.startsWith('/fans/')
}

// Runs for every request, including the files in /_next/static, so every response carries the
// headers. Every response also keeps itself out of frames for the browsers that don't know
// `frame-ancestors` (`X-Frame-Options`), and out of the group of windows of other sites
// (`Cross-Origin-Opener-Policy: same-origin`): the site shows no frame and opens no window with
// an opener. The admin gets two more on every environment, production too: no search engine may
// index it, and nothing of it is kept in a cache of the browser or of anything on the way. It
// sends a referrer only to our own pages (`same-origin`), so the login link in the address bar
// goes to no other site. `no-referrer` would do that too, but Chromium then sends `Origin:
// null` with a form that posts, and Next.js refuses a server action with it, so no form of the
// admin would work without JavaScript.
//
// On acceptance it is also the gate (#302): a request for a closed path without a pass gets the
// page of the gate in its place, at the same address, with status 403. On local and production
// there is no gate, and no request reads the database here.
export async function proxy(request: NextRequest) {
  const closed = isGated() && !isOpenPath(request.nextUrl.pathname) && !(await holdsPass(request))
  const response = closed ? shut(request) : pass(request)

  response.headers.set('Content-Security-Policy', contentSecurityPolicy)
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')

  if (isFansPath(request.nextUrl.pathname)) {
    // Personal pages may never be kept, and the page of a supporter sends a referrer only to
    // our own pages. Whether a search engine may index one is for the page to say; Mijn account
    // and the pages of the games say it in a header too, on every environment.
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('Referrer-Policy', 'same-origin')
  }

  if (isAdminPath(request.nextUrl.pathname) || isPersonalFansPath(request.nextUrl.pathname)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  if (isAdminPath(request.nextUrl.pathname)) {
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('Referrer-Policy', 'same-origin')
  } else if (!isIndexable()) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  if (closed) {
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  return response
}

/**
 * The page of the gate in the place of the one asked for, with the address of that page for the
 * login to come back to. The path of the gate itself keeps its own query.
 */
function gate(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  // A clone of `nextUrl` and not a URL of our own: Next.js only serves a rewrite itself when
  // its origin is the one of the request it has, which it builds from HOSTNAME and PORT.
  // Another one it would fetch over the network, through this gate again. It writes 127.0.0.1
  // in `nextUrl` as `localhost`, so a server that should show the gate can't have a loopback
  // address as its HOSTNAME.
  const url = request.nextUrl.clone()
  url.pathname = gatePath

  if (pathname !== gatePath) {
    url.search = new URLSearchParams({ [pageParameter]: `${pathname}${search}` }).toString()
  }

  const headers = new Headers(request.headers)
  headers.set(gateHeader, '1')

  return NextResponse.rewrite(url, { request: { headers }, status: 403 })
}

/** Whether the request has a valid pass. Without a database nobody gets in. */
async function holdsPass(request: NextRequest) {
  const token = request.cookies.get(accessCookieName)?.value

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
}

/**
 * Whether the path is a page of a supporter that no search engine may index: Mijn account and
 * its pages, the games Foarsizzing and Útblinker, whose pages show what a supporter predicted
 * or graded, and the page of the link in a reminder, which has a code in its address.
 */
function isPersonalFansPath(pathname: string) {
  return ['/fans/herinnering', '/fans/mijn-account', '/fans/foarsizzing', '/fans/utblinker'].some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  )
}

/** Passes the request on. Only the gate may say that a request is for its page. */
function pass(request: NextRequest) {
  if (!request.headers.has(gateHeader)) {
    return NextResponse.next()
  }

  const headers = new Headers(request.headers)
  headers.delete(gateHeader)

  return NextResponse.next({ request: { headers } })
}

/**
 * What somebody without a pass gets for a closed path. Only a request to read gets the page of
 * the gate: a rewrite keeps the method and the headers, so a POST would reach Next.js, which
 * could run a server action of a closed page with it. Such a request is answered here.
 */
function shut(request: NextRequest) {
  if (request.method === 'GET' || request.method === 'HEAD') {
    return gate(request)
  }

  return new NextResponse('Alleen voor de redactie.', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    status: 403,
  })
}

export const config = {
  matcher: '/:path*',
}
