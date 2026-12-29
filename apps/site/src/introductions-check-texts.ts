// Checks the texts of players against the database (#2434), for the command `introductions
// check`. It only reads.
import type { Database } from '@fansite/db/client'

import { checkIntroduction } from './introduction-check'
import { factsHashOf, readSheetAndHints } from './player-fact-sheet'
import { fixedFactsSchema, playerFixedFacts } from './player-fixed-facts'
import { introductionsSchema, playerIntroductions } from './player-introductions'

/**
 * Checks the texts of `slugs`, or all texts when there are none. It reports what is wrong
 * with them, and names the players whose fact sheet changed since the text was written.
 */
export async function checkTexts(db: Database, slugs: readonly string[], introductions = playerIntroductions) {
  const parsed = introductionsSchema.safeParse(introductions)
  const findings: string[] = [parsed, fixedFactsSchema.safeParse(playerFixedFacts)].flatMap((result) =>
    result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  )
  const changed: string[] = []
  const wanted = slugs.length === 0 ? Object.keys(introductions) : slugs

  for (const slug of wanted) {
    const introduction = introductions[slug]
    const read = introduction === undefined ? undefined : await readSheetAndHints(db, slug)

    if (introduction === undefined || read === undefined) {
      findings.push(`${slug}: ${introduction === undefined ? 'has no text in the file' : 'is no player here'}`)
      continue
    }
    const { hints, sheet } = read

    if (factsHashOf(sheet, hints) !== introduction.factsHash) {
      changed.push(slug)
    }

    findings.push(...checkIntroduction(sheet, introduction).map((finding) => `${slug}: ${finding}`))
  }

  return { changed, checked: wanted.length, findings }
}
