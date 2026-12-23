// The commands of the introductions of players (#2434), see player-introductions.md. They only
// read the database.
//
//   pnpm --filter site introductions facts <slug>
//   pnpm --filter site introductions check [<slug>...]
import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'

import { checkIntroduction } from './introduction-check'
import { factsHashOf, readFactSheet } from './player-fact-sheet'
import { introductionsSchema, playerIntroductions } from './player-introductions'

const usage = 'Use: facts <slug>, or check [<slug>...].'
const [command, ...slugs] = process.argv.slice(2)

if ((command !== 'facts' && command !== 'check') || (command === 'facts' && slugs.length !== 1)) {
  console.error(usage)
  process.exit(2)
}

async function run() {
  const { close, db } = connect(readDatabaseEnv().DATABASE_URL)

  try {
    if (command === 'facts') {
      const sheet = await readFactSheet(db, slugs[0] ?? '')

      if (sheet === undefined) {
        console.error(`There is no player at /spelers/${slugs[0]}.`)
        process.exitCode = 1
      } else {
        console.log(JSON.stringify({ factsHash: factsHashOf(sheet), sheet }, null, 2))
      }
    } else {
      const parsed = introductionsSchema.safeParse(playerIntroductions)
      const findings: string[] = parsed.success
        ? []
        : parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      const changed: string[] = []
      const wanted = slugs.length === 0 ? Object.keys(playerIntroductions) : slugs

      for (const slug of wanted) {
        const introduction = playerIntroductions[slug]
        const sheet = introduction === undefined ? undefined : await readFactSheet(db, slug)

        if (introduction === undefined || sheet === undefined) {
          findings.push(`${slug}: ${introduction === undefined ? 'has no text in the file' : 'is no player here'}`)
          continue
        }
        if (factsHashOf(sheet) !== introduction.factsHash) {
          changed.push(slug)
        }

        findings.push(...checkIntroduction(sheet, introduction).map((finding) => `${slug}: ${finding}`))
      }

      for (const finding of findings) {
        console.log(finding)
      }

      console.log(`Checked ${wanted.length} texts: ${findings.length} findings.`)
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
