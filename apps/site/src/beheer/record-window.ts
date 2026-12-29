/**
 * How the form of a match record and the preview in a window of its own talk to each other:
 * over a `BroadcastChannel`, which goes from one window of this browser to another. Nothing is
 * stored and nothing is sent to a server. A channel has the number of the match in its name, so
 * the window of one match never follows the form of another.
 */
import type { RecordValues } from './record-fields'
import type { ChangedRow } from './record-preview'

/** The window to the forms: whoever has this match open, send what you hold. */
export type ToForm = { type: 'hello' }

/** The form to the window: what it holds now, or that it goes, with what the server has. */
export type ToWindow =
  { changed: ChangedRow | undefined; type: 'values'; values: RecordValues } | { saved: RecordValues; type: 'closed' }

export const recordChannelName = (matchId: number) => `fansite-voorbeeld-${matchId}`

/** A channel for the preview of a match, or nothing in a browser that has no such channel. */
export const openRecordChannel = (matchId: number) =>
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(recordChannelName(matchId))
