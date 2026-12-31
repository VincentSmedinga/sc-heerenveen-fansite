// The command that cron runs on the host to watch the memory and the storage of the account
// (see host-watch.ts and docs/productie.md). `pnpm --filter site assemble` bundles it into
// apps/site/watch-host.mjs, which runs as `node --env-file=<file> watch-host.mjs`, with the
// same file with settings as the importer. `--test-mail` sends the figures once, to see that an
// alert arrives.
import { homedir, userInfo } from 'node:os'

import { watchHost } from './host-watch'

const [flag, ...rest] = process.argv.slice(2)

if ((flag !== undefined && flag !== '--test-mail') || rest.length > 0) {
  console.error('Usage: node watch-host.mjs [--test-mail]')
  process.exitCode = 2
} else {
  void watchHost({ home: homedir(), testMail: flag === '--test-mail', uid: userInfo().uid }).then((code) => {
    process.exitCode = code
  })
}
