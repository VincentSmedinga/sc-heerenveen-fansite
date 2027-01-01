// The command that refreshes acceptance with the data of production (see refresh-acceptance.ts
// and #2543). On the host it is the file that `assemble` makes of this one,
// packages/db/refresh-acceptance.mjs, started with Node from the file of variables of
// acceptance, next to the migrations in packages/db/drizzle. Without a flag it checks and
// reports, and changes nothing; `--apply` does the refresh. The direction is fixed in the
// code: there is no argument for the source or the target.
import os from 'node:os'
import path from 'node:path'

import { describeFailure, productionOnHost, refreshAcceptance } from './refresh-acceptance.ts'

const args = process.argv.slice(2)

try {
  if (args.some((arg) => arg !== '--apply')) {
    throw new Error('Usage: refresh-acceptance.mjs [--apply]. Without --apply it only checks and reports.')
  }

  await refreshAcceptance(process.env, {
    apply: args.includes('--apply'),
    migrationsFolder: path.join(import.meta.dirname, 'drizzle'),
    production: productionOnHost(os.homedir()),
  })
} catch (error) {
  console.error(describeFailure(error))
  process.exitCode = 1
}
