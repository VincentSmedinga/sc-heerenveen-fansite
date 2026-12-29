// The commands of the introductions of players (#2434), see player-introductions.md. They only
// read the database.
//
//   pnpm --filter site introductions facts <slug>
//   pnpm --filter site introductions check [<slug>...]
//   pnpm --filter site introductions hinted
import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'

import { checkTexts } from './introductions-check-texts'
import { readAppreciation } from './player-appreciation'
import { factsHashOf, readSheetAndHints } from './player-fact-sheet'
import { readHintedWithoutText } from './player-hints'

const usage = 'Use: facts <slug>, check [<slug>...], or hinted.'
const [command, ...slugs] = process.argv.slice(2)

if (
  !['check', 'facts', 'hinted'].includes(command ?? '') ||
  (command === 'facts' && slugs.length !== 1) ||
  (command === 'hinted' && slugs.length !== 0)
) {
  console.error(usage)
  process.exit(2)
}

async function run() {
  const { close, db } = connect(readDatabaseEnv().DATABASE_URL)

  try {
    if (command === 'hinted') {
      const waiting = await readHintedWithoutText(db)

      console.log(
        waiting.length === 0
          ? 'No player with hints lacks a text.'
          : `Players with hints and without a text: ${waiting.join(', ')}.`,
      )
    } else if (command === 'facts') {
      const read = await readSheetAndHints(db, slugs[0] ?? '')

      if (read === undefined) {
        console.error(`There is no player at /spelers/${slugs[0]}.`)
        process.exitCode = 1
      } else {
        const { hints, personId, sheet } = read
        // Beside the sheet, as the hints are, but not in the hash (#2888).
        const appreciation = await readAppreciation(db, personId)

        console.log(JSON.stringify({ appreciation, factsHash: factsHashOf(sheet, hints), hints, sheet }, null, 2))
      }
    } else {
      const { changed, checked, findings } = await checkTexts(db, slugs)

      for (const finding of findings) {
        console.log(finding)
      }

      console.log(`Checked ${checked} texts: ${findings.length} findings.`)
      console.log(
        changed.length === 0
          ? 'No fact sheet changed since its text was written.'
          : `The fact sheet changed since the text was written: ${changed.join(', ')}.`,
      )
      process.exitCode = findings.length + changed.length === 0 ? 0 : 1
    }
  } finally {
    await close()
  }
}

// Not a top-level await, which our browsers don't all have (the Baseline rule of ESLint).
run().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
