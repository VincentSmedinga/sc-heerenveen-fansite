// The introductions of players (#2434): a short text that a language model wrote from the fact
// sheet of a player (`player-fact-sheet.ts`). The texts are in `player-introductions.json`, by
// the slug of the player. player-introductions.md says how a session writes one.
import type { Database } from '@fansite/db/client'

import { isPlayerSlug } from '@fansite/db/person-slugs'
import { personSlugs } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'
import * as z from 'zod'

import file from './player-introductions.json' with { type: 'json' }

/** The fewest and most words of a text, and the most characters of the sentence. */
export const introductionLimits = { maxSummary: 155, maxWords: 110, minWords: 35 } as const

/** The words of a text: the parts between spaces that hold a letter or a digit. */
export const wordsOf = (text: string) => text.split(/\s+/u).filter((part) => /[\p{L}\p{N}]/u.test(part))

const oneLine = z
  .string()
  .min(1)
  .refine((value) => !/[\n\r\u2028\u2029]/u.test(value), 'has a line break')

const introductionSchema = z.strictObject({
  /** The hash of the fact sheet the text was written from (`factsHashOf`). */
  factsHash: z.string().regex(/^[0-9a-f]{64}$/u, 'is no SHA-256 in hexadecimals'),
  /** One sentence for search engines and for sharing. */
  summary: oneLine.max(introductionLimits.maxSummary),
  /** The text on his page: one paragraph. */
  text: oneLine.refine((value) => {
    const count = wordsOf(value).length

    return count >= introductionLimits.minWords && count <= introductionLimits.maxWords
  }, `has fewer than ${introductionLimits.minWords} or more than ${introductionLimits.maxWords} words`),
})

/** What the file holds: an introduction for each slug. */
export const introductionsSchema = z.record(
  z.string().refine(isPlayerSlug, 'is no address of a player'),
  introductionSchema,
)

export type PlayerIntroduction = z.infer<typeof introductionSchema>

/** The introductions of the file, checked in CI and not again while the site runs. */
export const playerIntroductions = file as Readonly<Record<string, PlayerIntroduction>>

/** The introduction under one of these slugs, the first first. */
export function introductionOf(slugs: readonly string[], introductions = playerIntroductions) {
  const slug = slugs.find((candidate) => Object.hasOwn(introductions, candidate))

  return slug === undefined ? undefined : introductions[slug]
}

/**
 * The introduction of a person. A text stays with him when his address changes, so without one
 * under his slug of now we look under the slugs he had before (`person_slugs`).
 */
export async function introductionOfPerson(
  db: Pick<Database, 'select'>,
  personId: number,
  slug: string,
  introductions = playerIntroductions,
): Promise<PlayerIntroduction | undefined> {
  const now = introductionOf([slug], introductions)

  if (now !== undefined || Object.keys(introductions).length === 0) {
    return now
  }

  const rows = await db.select({ slug: personSlugs.slug }).from(personSlugs).where(eq(personSlugs.personId, personId))

  return introductionOf(
    rows.map((row) => row.slug),
    introductions,
  )
}
