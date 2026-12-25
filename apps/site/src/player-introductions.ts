// The introductions of players (#2434): a short text that a language model wrote from the fact
// sheet of a player (`player-fact-sheet.ts`). The texts are in `player-introductions.json`, by
// the slug of the player. player-introductions.md says how a session writes one.
import type { Database } from '@fansite/db/client'

import { isPlayerSlug } from '@fansite/db/person-slugs'
import * as z from 'zod'

import { entryOf, entryOfPerson } from './player-entries'
import file from './player-introductions.json' with { type: 'json' }

/** The fewest and most words of a text. */
export const introductionLimits = { maxWords: 130, minWords: 15 } as const

/** The words of a text: the parts between spaces that hold a letter or a digit. */
export const wordsOf = (text: string) => text.split(/\s+/u).filter((part) => /[\p{L}\p{N}]/u.test(part))

const oneLine = z
  .string()
  .min(1)
  .refine((value) => !/[\n\r\u2028\u2029]/u.test(value), 'has a line break')

const introductionSchema = z.strictObject({
  /** The hash of the fact sheet the text was written from (`factsHashOf`). */
  factsHash: z.string().regex(/^[0-9a-f]{64}$/u, 'is no SHA-256 in hexadecimals'),
  /** The number of the issue of the round in which the text was last written (#2502). */
  round: z.int().positive(),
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
export const introductionOf = (slugs: readonly string[], introductions = playerIntroductions) =>
  entryOf(slugs, introductions)

/** The introduction of a person, under his address of now or an older one. */
export const introductionOfPerson = (
  db: Pick<Database, 'select'>,
  personId: number,
  slug: string,
  introductions = playerIntroductions,
): Promise<PlayerIntroduction | undefined> => entryOfPerson(db, personId, slug, introductions)
