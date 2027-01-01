// Checks acceptance after a refresh with the data of production (#2543): `/gezondheid` must say
// that the site and the database are in order. It is the one page outside the gate of
// acceptance (#302) that reads the database. The workflow `refresh-acceptance.yml` runs it
// after the restart of the app.
//
//   node apps/site/scripts/check-acceptance.js <address of the site> [seconds to try, 60]
//
// It asks as check-sources.js does, with the same way round the wait page of the host against
// bots, and it needs SSH_USER, SSH_HOST and the key of the deploys for that.
import { fileURLToPath } from 'node:url'

import { checkHealth, timing } from './check-sources.js'

/** Returns true when acceptance is in order. */
export function checkAcceptance(url, options) {
  return checkHealth(new URL('/gezondheid', url).href, options)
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
