// The players the owner renamed after their names were in the database already (#3008). The
// article on Wikipedia keeps its title, and `personNames` gives the person the new name. This
// step is for what that name alone does not reach: the copies the database keeps as text, and
// the address of his page.
import type { PersonName } from '@fansite/db/persons'

import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import { addPersonSpelling } from '@fansite/db/person-spellings'
import { storePersonNames } from '@fansite/db/persons'
import { matchAppearances, matchGoals, persons, players } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { renamedPlayers } from './old-site-names.ts'
import { manualNames } from './person-name.ts'
import { personNames } from './person-names.ts'
import { renamedSearchTerm } from './person-pages.ts'

/**
 * The step `schrijfwijzen` of `import:old-site`: gives each renamed player the new name on
 * his person, keeps the old name and surname as spellings of his (so a goal or a row that
 * still has one finds him), renames the copies in `players`, the line-ups and the goals, and
 * gives him the address of the new name. The old address keeps working. A second run changes
 * nothing.
 */
export async function importRenamedPlayers(db: OldSiteDatabase): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const manual: ReadonlyMap<string, PersonName> = manualNames(personNames)

  for (const { from, surname, title, to } of renamedPlayers) {
    const before = await db.select().from(persons).where(eq(persons.wikipediaPage, title))

    if (before.length === 0) {
      continue
    }

    // A name the editors set stays.
    const named = await storePersonNames(db, new Map([[title, manual.get(title)!]]))
    const [person] = await db.select().from(persons).where(eq(persons.wikipediaPage, title))
    let changed = named.counts.manual

    for (const spelling of surname === undefined ? [from] : [from, surname]) {
      if ((await addPersonSpelling(db, person!, spelling)) === 'done') {
        changed += 1
      }
    }

    const rows = await db.select().from(players).where(eq(players.sourceName, from))

    for (const row of rows) {
      await db
        .update(players)
        .set({ searchTerm: renamedSearchTerm(row, to), sourceName: to })
        .where(eq(players.id, row.id))
    }

    const [appearances] = await db
      .update(matchAppearances)
      .set({ sourceName: to })
      .where(eq(matchAppearances.sourceName, from))
    const [goals] = await db.update(matchGoals).set({ sourceName: to }).where(eq(matchGoals.sourceName, from))

    changed += rows.length + appearances.affectedRows + goals.affectedRows

    if (changed === 0) {
      report.unchanged += 1
    } else {
      report.changed += changed
      report.lines.push(
        `${from} is now ${to}: ${rows.length} squad rows, ${appearances.affectedRows} line-up rows, ${goals.affectedRows} goals`,
      )
    }
  }

  if (report.changed > 0) {
    await updatePlayerAddresses(db)
  }

  return report
}
