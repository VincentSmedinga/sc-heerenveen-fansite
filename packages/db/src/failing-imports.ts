// The imports that fail now (`import_alerts`), for the daily report of the importer (#3031) and
// the start page of the admin (issue 3062), with what each is called, in Dutch.
import { eq } from 'drizzle-orm'

import type { Database } from './client.ts'

import { feeds, importAlerts, sources } from './schema.ts'
import { seasonOf } from './season.ts'

/** What the mail calls a feed: the source it belongs to. */
export function feedSubject(feed: { id: number; sourceName: string }) {
  return { label: `De feed van ${feed.sourceName}`, subject: `feed:${feed.id}` }
}

/** What the mail calls the import of the matches of a season. */
export function matchesSubject(season: string) {
  return { label: `De import van de wedstrijden ${season}`, subject: `matches:${season}` }
}

/** What the mail calls the import of the squad of a season. */
export function squadSubject(season: string) {
  return { label: `De import van de selectie ${season}`, subject: `squad:${season}` }
}

/** What the mail calls the daily clean-ups of personal data. */
export const cleanUpSubjects = {
  readerMessages: {
    label: 'Het opruimen van berichten van bezoekers',
    subject: 'clean-up:reader-messages',
  },
  supporters: { label: 'Het opruimen van accounts van fans', subject: 'clean-up:supporters' },
}

/**
 * The imports that fail now, the one that has failed longest first. A feed of a source that is
 * switched off and a season that has passed are not read any more, so what is left of them is
 * no failure.
 */
export async function readFailingImports(db: Pick<Database, 'select'>, now = new Date()) {
  const season = seasonOf(now)
  const named = [
    ...(
      await db
        .select({ id: feeds.id, sourceName: sources.name })
        .from(feeds)
        .innerJoin(sources, eq(feeds.sourceId, sources.id))
        .where(eq(sources.enabled, true))
    ).map(feedSubject),
    matchesSubject(season),
    squadSubject(season),
    ...Object.values(cleanUpSubjects),
    { label: 'De back-up van de database', subject: 'backup' },
  ]
  const labels = new Map(named.map(({ label, subject }) => [subject, label]))
  const alerts = await db.select().from(importAlerts).orderBy(importAlerts.failingSince)
  const failing = new Map<string, Date>()

  // Two feeds of one source have one name: it is named once, since the first of them failed.
  for (const { failingSince, subject } of alerts) {
    const label = labels.get(subject)

    if (label !== undefined && !failing.has(label)) {
      failing.set(label, failingSince)
    }
  }

  return [...failing].map(([label, since]) => ({ label, since }))
}
