// A source of figures about how the site runs (issue 3063). Each has a file of its own in this
// folder and one line in the list of `index.ts`.
import type { Host } from '../daily-report-server.ts'

export type StatusContext = {
  env: Record<string, string | undefined>
  /** Whether the last try of this subject failed. */
  failed: boolean
  /** Where the memory and the storage are measured. A test gives its own. */
  host: Host
  now: Date
  /** What the table holds of this subject now, so a reader asks only for what is new. */
  previous: unknown
}

export type StatusReader = {
  /**
   * Measures. It throws when it can't. What it gives goes in the table as it is, so it holds
   * figures, times and names of sources only: no path, no address of the host and no secret.
   */
  read: (context: StatusContext) => Promise<unknown>
  /** The name of the row in `site_status`. */
  subject: string
}
