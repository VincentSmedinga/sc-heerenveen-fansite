import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * A copy of the migrations up to the one that renamed the tables of the match records (#2919),
 * without it and the ones after it in the journal. A test of an older migration runs on this,
 * so it can use the names of its time. Remove the folder when the test is done.
 */
export async function migrationsBeforeTheRename() {
  const folder = await mkdtemp(join(tmpdir(), 'fansite-migrations-'))

  await cp(fileURLToPath(new URL('../drizzle', import.meta.url)), folder, { recursive: true })

  const journalPath = join(folder, 'meta', '_journal.json')
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as { entries: { tag: string }[] }

  journal.entries = journal.entries.slice(
    0,
    journal.entries.findIndex((entry) => entry.tag === '0152_rename_match_record_tables'),
  )
  await writeFile(journalPath, JSON.stringify(journal))

  return folder
}
