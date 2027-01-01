// Checks acceptance after a refresh with the data of production (#2543): `/` and `/bronnen`
// must answer 200. The workflow `refresh-acceptance.yml` runs it after the restart of the app.
//
//   node apps/site/scripts/check-acceptance.js <address of the site> [seconds to try, 60]
//
// It asks as check-sources.js does, with the same way round the wait page of the host against
// bots, and it needs SSH_USER, SSH_HOST and the key of the deploys for that.
import { fileURLToPath } from 'node:url'

import { checkPage, checkSources, timing } from './check-sources.js'

const homepage = {
  failure: 'does not answer 200',
  guide: 'docs/acceptatieomgeving.md',
  passed: 'answers 200.',
  title: 'Acceptance check failed',
  unmet: ({ status }) => (status === 200 ? [] : ['the status is not 200']),
}

/** Returns true when both pages pass. */
export async function checkAcceptance(url, options) {
  const home = await checkPage(url, homepage, options)
  const sources = await checkSources(new URL('/bronnen', url).href, options)

  return home && sources
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [url, seconds = String(timing.seconds)] = process.argv.slice(2)

  if (url === undefined || !Number.isFinite(Number(seconds))) {
    console.error('Usage: node check-acceptance.js <address of the site> [seconds to try]')
    process.exit(2)
  }

  if (!(await checkAcceptance(url, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
