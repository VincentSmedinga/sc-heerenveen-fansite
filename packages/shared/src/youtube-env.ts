import * as z from 'zod'

import { parseEnv } from './env.ts'

/**
 * The key of the YouTube Data API, for the importer (issue 18). Optional: without it the
 * importer skips the sources it reads with that API and writes a line in its log. A key has
 * letters, digits, hyphens and underscores; anything else, such as a space or a new line, would
 * not be a key and must never reach a header.
 */
export const youtubeEnvSchema = z.object({
  YOUTUBE_API_KEY: z
    .string()
    .regex(/^[\w-]{10,256}$/, 'must be a key of the YouTube Data API: letters, digits, hyphens and underscores')
    .optional(),
})

/** The key of the YouTube Data API, or undefined if there is none (see `youtubeEnvSchema`). */
export function readYoutubeEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(youtubeEnvSchema, source).YOUTUBE_API_KEY
}
