// The command that removes what fans filled in on acceptance (see clear-fans-input.ts and
// issue 2349). On the host it is the file that `assemble` makes of this one,
// packages/db/clear-fans.mjs, started with Node from the same file of variables as the
// importer. Without a flag it counts and changes nothing; `--remove` removes the rows in one
// transaction. It refuses unless SITE_ENV is `acceptance`, before it opens the database.
import { assertAcceptance, clearFansInput, describeClear } from './clear-fans-input.ts'
import { connect } from './client.ts'
import { readDatabaseEnv } from './env.ts'

const args = process.argv.slice(2)

try {
  if (args.some((arg) => arg !== '--remove')) {
    throw new Error('Usage: clear-fans.mjs [--remove]. Without --remove it only counts.')
  }

  assertAcceptance(process.env)

  const { close, pool } = connect(readDatabaseEnv().DATABASE_URL)

  try {
    const report = await clearFansInput(pool, process.env, { apply: args.includes('--remove') })

    console.info(describeClear(report).join('\n'))
  } finally {
    await close()
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
