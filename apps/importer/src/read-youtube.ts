import { itemLimits } from '@fansite/db/schema'

import type { FeedItem, SkippedItem } from './read-feed.ts'

import { cleanHeadline, rfc3339Time } from './read-feed.ts'

/**
 * The domain of the source whose feed is read with the YouTube Data API (issue 18). The feed
 * itself is the address of `playlistItems.list` for one playlist, without a key: the key goes
 * in a header (see `PreviousVersion.apiKey`).
 */
export const youtubeDomain = 'www.youtube.com'

/** The most items the API gives for one request, for `playlistItems.list` and `videos.list`. */
export const pageSize = 50

/** The most pages of the playlist one run reads, so a playlist without an end can't keep us. */
export const maxPages = 40

/** What `readPlaylistPage` found in one page of the playlist. */
export type PlaylistPage =
  | {
      kind: 'error'
      message: string
    }
  | {
      kind: 'read'
      /** The token for the next page, or null at the end of the playlist. */
      nextPageToken: null | string
      /** The videos of the page, in the order of the playlist, public or not yet judged. */
      videos: PlaylistVideo[]
    }

/** What the playlist says about one video. */
export type PlaylistVideo = {
  /** The place in the playlist counting from 1, over all pages read so far. */
  position: number
  privacy: string
  /** The time the video was published, which is not the time it was added to the playlist. */
  publishedAt: Date | null
  title: string
  videoId: string
}

/** What `readVideos` found: the duration and the privacy of each video the API still knows. */
export type VideoFacts =
  | {
      facts: Map<string, { durationSeconds: null | number; privacy: string }>
      kind: 'read'
    }
  | {
      kind: 'error'
      message: string
    }

/**
 * Makes the items of the videos of the playlist. A video that is private, unlisted or deleted,
 * that the API knows no more, that has no title or no time, or whose id isn't one, is left out
 * with the reason, so it is not an item and a run removes the one we had.
 */
export function playlistItemsOf(
  videos: readonly PlaylistVideo[],
  facts: ReadonlyMap<string, { durationSeconds: null | number; privacy: string }>,
): { items: FeedItem[]; skipped: SkippedItem[] } {
  const items: FeedItem[] = []
  const skipped: SkippedItem[] = []
  const keys = new Set<string>()

  for (const video of videos) {
    const reason = skipReason(video, facts.get(video.videoId))

    if (reason !== undefined) {
      skipped.push({ position: video.position, reason })
      continue
    }

    const title = cleanHeadline(video.title)

    if (title === '' || title.length > itemLimits.title) {
      skipped.push({ position: video.position, reason: title === '' ? 'there is no title' : 'the title is too long' })
      continue
    }
    // A video can be in a playlist twice.
    if (keys.has(video.videoId)) {
      skipped.push({ position: video.position, reason: 'the video is in the playlist more than once' })
      continue
    }
    keys.add(video.videoId)

    items.push({
      durationSeconds: facts.get(video.videoId)?.durationSeconds ?? null,
      episodeNumber: null,
      key: video.videoId,
      paywalled: false,
      publishedAt: video.publishedAt,
      seasonNumber: null,
      threadKey: null,
      title,
      url: watchUrl(video.videoId),
    })
  }

  return { items, skipped }
}

/**
 * The address of the request for one page of the playlist: the feed, and the token of the page
 * when it is not the first.
 */
export function playlistUrl(feedUrl: string, pageToken: null | string): string {
  const url = new URL(feedUrl)

  if (pageToken !== null) {
    url.searchParams.set('pageToken', pageToken)
  }

  return url.href
}

/**
 * Reads one answer of `playlistItems.list`, asked for with
 * `part=snippet,contentDetails,status`.
 * `offset` is the number of videos of the pages before, for the positions.
 *
 * It gives an error when the answer is not what we expect. A quota that is used up or a key
 * that is refused is an HTTP status the fetcher reports, before this runs.
 */
export function readPlaylistPage(body: Uint8Array, offset: number): PlaylistPage {
  const root = parseJson(body)

  if (root === undefined) {
    return { kind: 'error', message: 'The response is not JSON' }
  }

  const items = root['items']

  if (!Array.isArray(items)) {
    return { kind: 'error', message: 'The response has no list of items' }
  }

  const videos: PlaylistVideo[] = []

  items.forEach((raw: unknown, index) => {
    const item = asRecord(raw)
    const snippet = asRecord(item?.['snippet'])
    const details = asRecord(item?.['contentDetails'])
    const videoId = text(details?.['videoId']) ?? text(asRecord(snippet?.['resourceId'])?.['videoId'])

    videos.push({
      position: offset + index + 1,
      privacy: text(asRecord(item?.['status'])?.['privacyStatus']) ?? 'unknown',
      publishedAt: time(details?.['videoPublishedAt']),
      title: text(snippet?.['title']) ?? '',
      videoId: videoId ?? '',
    })
  })

  const next = text(root['nextPageToken'])

  return { kind: 'read', nextPageToken: next ?? null, videos }
}

/**
 * Reads one answer of `videos.list`, asked for with `part=contentDetails,status`. A video that
 * is private or deleted is not in the answer at all.
 */
export function readVideos(body: Uint8Array): VideoFacts {
  const root = parseJson(body)

  if (root === undefined) {
    return { kind: 'error', message: 'The response is not JSON' }
  }

  const items = root['items']

  if (!Array.isArray(items)) {
    return { kind: 'error', message: 'The response has no list of videos' }
  }

  const facts = new Map<string, { durationSeconds: null | number; privacy: string }>()

  for (const raw of items as unknown[]) {
    const item = asRecord(raw)
    const id = text(item?.['id'])

    if (id !== undefined) {
      facts.set(id, {
        durationSeconds: durationOf(text(asRecord(item?.['contentDetails'])?.['duration'])),
        privacy: text(asRecord(item?.['status'])?.['privacyStatus']) ?? 'unknown',
      })
    }
  }

  return { facts, kind: 'read' }
}

/** The address of the request for the facts of these videos, on the same origin as the feed. */
export function videosUrl(feedUrl: string, videoIds: readonly string[]): string {
  const url = new URL('/youtube/v3/videos', feedUrl)

  url.searchParams.set('part', 'contentDetails,status')
  url.searchParams.set('id', videoIds.join(','))
  url.searchParams.set('maxResults', String(pageSize))

  return url.href
}

/** The address of a video on YouTube. The key of an item is the id of the video. */
export function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`
}

/** Why a video is no item, or undefined when it is one. */
function skipReason(
  video: PlaylistVideo,
  facts: undefined | { durationSeconds: null | number; privacy: string },
): string | undefined {
  if (!/^[\w-]{6,64}$/.test(video.videoId)) {
    return 'the item has no video id'
  }
  if (facts === undefined) {
    return 'the video is private or deleted'
  }
  if (video.privacy === 'unlisted' || facts.privacy === 'unlisted') {
    return 'the video is unlisted'
  }
  if (video.privacy !== 'public' || facts.privacy !== 'public') {
    return 'the video is private or deleted'
  }
  if (video.publishedAt === null) {
    return 'the video has no time of publication'
  }

  return undefined
}

const dayInSeconds = 24 * 60 * 60

/**
 * The length of a video in whole seconds, from the duration in ISO 8601 that the API gives
 * (`PT59M3S`, `PT1H2M`). Null when there is none, when it is zero (`P0D`: a live broadcast that
 * has not ended), or when it is longer than 24 hours, as for an episode of a feed.
 */
export function durationOf(value: string | undefined): null | number {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/u.exec(value ?? '')

  if (match === null) {
    return null
  }

  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0))
  const total = (days ?? 0) * dayInSeconds + (hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0)

  return total >= 1 && total <= dayInSeconds ? total : null
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function parseJson(body: Uint8Array): Record<string, unknown> | undefined {
  try {
    return asRecord(JSON.parse(new TextDecoder().decode(body)))
  } catch {
    return undefined
  }
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

function time(value: unknown): Date | null {
  const raw = text(value)

  if (raw === undefined || !rfc3339Time.test(raw)) {
    return null
  }

  const date = new Date(raw)

  return Number.isNaN(date.getTime()) ? null : date
}
