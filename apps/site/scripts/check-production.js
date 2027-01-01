// Checks production after a deploy. The workflow Production runs it.
//
//   node scripts/check-production.js <address of the site> [seconds to try, 60 without it]
//
// / and /bronnen answer 200, and /bronnen shows the real sources and no test source. Until the
// variable LANCERING is `true`, / has the header `X-Robots-Tag: noindex, nofollow` and
// /robots.txt names no sitemap; from then on / has no such header. /robots.txt never refuses
// everything: a crawler has to fetch a page to see the header. Each address is asked for as
// check-sources.js does, the wait page of the host included. All three are checked, and one
// that fails makes the run fail (exit code 1).
import { fileURLToPath } from 'node:url'

import { isWaitPageAnswer } from '../../design-system-mcp/scripts/wait-page.js'
import { checkPage, timing, unmetSources } from './check-sources.js'

const noindex = 'noindex, nofollow'
const refusesAll = /^Disallow: \/[ \t\r]*$/m
const namesSitemap = /^Sitemap:/im

/** Checks every address of production. Returns true when all of them passed. */
export async function checkProduction(origin, options = {}) {
  const launched = (options.env ?? process.env)['LANCERING'] === 'true'
  let passed = true

  for (const { requirement, url } of requirements(origin, launched)) {
    passed = (await checkPage(url, requirement, options)) && passed
  }

  return passed
}

/** What each address must do, with `launched` once search engines may find the site. */
export function requirements(origin, launched) {
  const requirement = (path, what, unmet) => ({
    requirement: {
      failure: `does not ${what}`,
      guide: 'docs/productie.md',
      passed: `does ${what}.`,
      title: 'Production check failed',
      // The wait page of the host also answers 200, so it never counts as our site.
      unmet: (answer) => {
        if (answer.status === undefined) {
          return ['there is no answer']
        }

        return isWaitPageAnswer(answer) ? ['it is the wait page of the host'] : unmet(answer)
      },
    },
    url: new URL(path, origin).href,
  })
  const ok = (status) => (status === 200 ? undefined : 'the status is not 200')
  const present = (list) => list.filter((entry) => entry !== undefined)

  return [
    requirement(
      '/',
      launched ? 'answer 200 without a noindex header' : `answer 200 with the header X-Robots-Tag: ${noindex}`,
      ({ robotsTag, status }) => {
        if (launched) {
          return present([ok(status), robotsTag === undefined ? undefined : 'it has the header X-Robots-Tag'])
        }

        return present([ok(status), robotsTag === noindex ? undefined : `it has no header X-Robots-Tag: ${noindex}`])
      },
    ),
    requirement('/bronnen', 'answer 200 with the real sources', unmetSources),
    requirement('/robots.txt', launched ? 'let search engines in' : 'name no sitemap', ({ body, status }) => {
      return present([
        ok(status),
        refusesAll.test(body) ? 'it refuses everything' : undefined,
        !launched && namesSitemap.test(body) ? 'it names a sitemap' : undefined,
      ])
    }),
  ]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [origin, seconds = String(timing.seconds)] = process.argv.slice(2)

  // Seconds that are no number would make a deadline that never comes.
  if (origin === undefined || !Number.isFinite(Number(seconds))) {
    console.error('Usage: node scripts/check-production.js <address of the site> [seconds to try]')
    process.exit(2)
  }

  if (!(await checkProduction(origin, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
