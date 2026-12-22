/**
 * The pages that are never counted (#2371): the admin and the personal pages of Fans. A path on
 * this list covers everything under it too. `public/stats.js` is a plain file and holds its own
 * copy; src/stats-script.test.ts fails when the two differ.
 */
export const uncountedPaths = [
  '/beheer',
  '/fans/mijn-account',
  '/fans/herinnering',
  '/fans/inloggen',
  '/fans/aanmelden',
  '/fans/geblokkeerd',
] as const

/** Whether a page view of this path is never counted: `/beheer/x` is, `/beheerder` isn't. */
export const isUncountedPath = (pathname: string) =>
  uncountedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
