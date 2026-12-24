import { isPlayerSlug } from '@fansite/db/person-slugs'
// Fixed football facts about players (#2444), taken in our own words from the life stories in
// the archive of the Fansite or checked from a hint of the editors, by the slug of the player
// in `player-fixed-facts.json`. player-introductions.md says which facts may be there and how a
// session checks them.
import * as z from 'zod'

import file from './player-fixed-facts.json' with { type: 'json' }

const oneLine = z
  .string()
  .min(1)
  .refine((value) => !/[\n\r\u2028\u2029]/u.test(value), 'has a line break')
const year = z.int().min(1900).max(2100)
/**
 * Where a fact comes from: the archive or a hint of the editors (#2507), each alone or with the
 * Dutch Wikipedia, or the Dutch Wikipedia alone (#2553).
 */
const source = z.enum(['archive', 'archive and Wikipedia', 'hint', 'hint and Wikipedia', 'Wikipedia'])

const factsSchema = z
  .strictObject({
    /**
     * The title of his article on the Dutch Wikipedia, which his page credits when a fact of
     * him comes from Wikipedia alone (#2553).
     */
    article: oneLine.optional(),
    /** The clubs he played for before or after ours, with the year he came or went. */
    clubs: z
      .array(z.strictObject({ club: oneLine, source, when: z.enum(['before', 'after']), year }))
      .min(1)
      .optional(),
    /** His matches for a senior national team. */
    internationals: z
      .array(z.strictObject({ caps: z.int().positive().optional(), source, team: oneLine, year: year.optional() }))
      .min(1)
      .optional(),
    /** Something that happened in a match that is on his fact sheet, in our own words. */
    matches: z
      .array(z.strictObject({ date: z.iso.date(), note: oneLine.max(160), source }))
      .min(1)
      .optional(),
    /** A fact that is no club, international, prize or match, in our own words (#2507). */
    other: z
      .array(z.strictObject({ note: oneLine.max(160), source, year: year.optional() }))
      .min(1)
      .optional(),
    prizes: z
      .array(z.strictObject({ club: oneLine.optional(), prize: oneLine, source, year }))
      .min(1)
      .optional(),
  })
  .refine((facts) => Object.keys(facts).some((key) => key !== 'article'), 'holds no fact')
  .refine((facts) => facts.article !== undefined || !hasWikipediaFact(facts), 'has a fact of Wikipedia and no article')

/** Whether one of the facts comes from the Dutch Wikipedia alone. */
export const hasWikipediaFact = (facts: object) =>
  Object.values(facts).some(
    (list) => Array.isArray(list) && list.some((fact: { source?: string }) => fact.source === 'Wikipedia'),
  )

/** What the file holds: the facts for each slug. */
export const fixedFactsSchema = z.record(z.string().refine(isPlayerSlug, 'is no address of a player'), factsSchema)

export type PlayerFixedFacts = z.infer<typeof factsSchema>

/** The facts of the file, checked in CI and not again while the site runs. */
export const playerFixedFacts = file as Readonly<Record<string, PlayerFixedFacts>>
