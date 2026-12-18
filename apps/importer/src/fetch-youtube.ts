import type { Fetcher, FetchOutcome } from './fetcher.ts'
import type { FeedItem, SkippedItem } from './read-feed.ts'

import {
  maxPages,
  pageSize,
  playlistItemsOf,
  playlistUrl,
  readPlaylistPage,
  readVideos,
  videosUrl,
} from './read-youtube.ts'

/** What reading the playlist of a YouTube channel with the API came to. */
export type FetchedPlaylist =
  | {
      /** The fetcher didn't fetch: robots.txt, a wait or an error of the request. */
      kind: 'stopped'
      outcome: Exclude<FetchOutcome, { kind: 'fetched' }>
    }
  | {
      items: FeedItem[]
      kind: 'read'
      /** The videos left out, private or deleted ones among them, with the reason. */
      skipped: SkippedItem[]
    }
  | {
      kind: 'error'
      message: string
    }

/**
 * Reads the playlist with `playlistItems.list` and the facts of its videos with `videos.list`.
 * Each costs one point of the quota of the day for a request, and a request holds fifty
 * videos. The newest fifty only, or the whole playlist page after page when `all` is true.
 * Nothing comes of it unless every request worked: half a playlist would look like removed
 * videos.
 *
 * The key goes in a header of the fetcher and is nowhere in a message from here.
 */
export async function fetchPlaylist(
  fetcher: Fetcher,
  feedUrl: string,
  apiKey: string,
  all: boolean,
): Promise<FetchedPlaylist> {
  const videos = []
  let pageToken: null | string = null

  for (let page = 1; page <= (all ? maxPages : 1); page++) {
    const outcome = await fetcher.fetch(playlistUrl(feedUrl, pageToken), { apiKey })

    if (outcome.kind === 'not-modified') {
      return { kind: 'error', message: 'The API said that nothing changed, which we did not ask' }
    }
    if (outcome.kind !== 'fetched') {
      return { kind: 'stopped', outcome }
    }

    const read = readPlaylistPage(outcome.body, videos.length)

    if (read.kind === 'error') {
      return read
    }
    videos.push(...read.videos)
    pageToken = read.nextPageToken

    if (pageToken === null) {
      break
    }
    if (all && page === maxPages) {
      return { kind: 'error', message: `The playlist has more than ${maxPages} pages` }
    }
  }

  const facts = new Map<string, { durationSeconds: null | number; privacy: string }>()
  const ids = videos.map((video) => video.videoId).filter((id) => /^[\w-]{6,64}$/.test(id))

  for (let start = 0; start < ids.length; start += pageSize) {
    const outcome = await fetcher.fetch(videosUrl(feedUrl, ids.slice(start, start + pageSize)), { apiKey })

    if (outcome.kind === 'not-modified') {
      return { kind: 'error', message: 'The API said that nothing changed, which we did not ask' }
    }
    if (outcome.kind !== 'fetched') {
      return { kind: 'stopped', outcome }
    }

    const read = readVideos(outcome.body)

    if (read.kind === 'error') {
      return read
    }
    for (const [id, fact] of read.facts) {
      facts.set(id, fact)
    }
  }

  return { kind: 'read', ...playlistItemsOf(videos, facts) }
}
