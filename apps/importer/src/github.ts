import type * as z from 'zod'

// Asks GitHub about the repository of the site (issue 3065), for Site › Stand. Only our own
// server asks. A key is optional: the repository is public.
import { repository } from '@fansite/db/site-status'

/** How long a call to GitHub may take, in milliseconds. */
const timeout = 10_000

/** Why GitHub could not be asked: a text of our own, without the address or the key. */
export class GitHubError extends Error {}

/** What the repository answers at `path`, such as `pulls?state=open`. */
export async function askGitHub<Schema extends z.ZodType>(
  token: string | undefined,
  path: string,
  schema: Schema,
  accept = 'application/vnd.github+json',
): Promise<z.infer<Schema>> {
  let response: Response
  let body: unknown

  try {
    response = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
      headers: {
        Accept: accept,
        'User-Agent': 'sc-heerenveen-fansite',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      // The key goes to GitHub and nowhere else.
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    })
    body = response.ok ? await response.json() : await response.body?.cancel()
  } catch {
    // The error may quote the request, so only say that there was no answer.
    throw new GitHubError('GitHub did not answer')
  }

  if (!response.ok) {
    throw new GitHubError(`GitHub answered ${response.status}`)
  }

  return schema.parse(body)
}

/** Without a key GitHub takes 60 requests an hour from the whole host. */
const pauseWithoutKeyMs = 55 * 60 * 1000

/**
 * Whether what is stored is new enough to keep: without a key, GitHub is asked once an hour,
 * and again at once after a failure.
 */
export function isFresh(token: string | undefined, failed: boolean, checkedAt: string, now: Date) {
  return !token && !failed && now.getTime() - Date.parse(checkedAt) < pauseWithoutKeyMs
}
