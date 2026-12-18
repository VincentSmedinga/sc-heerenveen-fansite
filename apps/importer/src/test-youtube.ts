import type { Handler } from './test-server.ts'

import { reply } from './test-server.ts'

/**
 * A made-up YouTube Data API, in the shape of the answers that Google documents for
 * `playlistItems.list` and `videos.list`. The ids, titles and times are invented: no real
 * video, channel or key is in here.
 */

export type MadeUpApi = {
  /** The status the API answers every request with, or undefined for the normal answers. */
  failWith?: number
  /** How many videos a page of the playlist has. The real API gives 50 at most. */
  pageSize: number
  /** The playlist, first the video that comes first in the answer. */
  videos: MadeUpVideo[]
}

export type MadeUpVideo = {
  /** As ISO 8601, such as `PT59M3S`. Left out of the answer when null. */
  duration?: null | string
  id: string
  privacy?: 'deleted' | 'private' | 'public' | 'unlisted'
  publishedAt?: string
  title?: string
}

/** The playlist of the made-up programme: its path and query, as the seed has them. */
export const playlistPath =
  '/youtube/v3/playlistItems?part=snippet,contentDetails,status&playlistId=PLmadeup&maxResults=50'

/** A made-up key that tests give to the importer and look for in everything it writes. */
export const madeUpKey = 'MADE-UP-KEY-for-tests-only_0123456789'

/**
 * A handler that answers like the API for the requests of the importer, from `api`, which a
 * test may change between runs. It echoes the key it gets in a header into the body of an
 * error, as a careless server could, so a test can check that nothing of it is kept.
 */
export function madeUpApi(api: MadeUpApi): Handler {
  return (request, response) => {
    const url = new URL(request.url ?? '/', 'http://made-up.test')
    const key = request.headers['x-goog-api-key']

    if (url.pathname === '/robots.txt') {
      return reply(404)(request, response)
    }
    if (api.failWith !== undefined) {
      return reply(api.failWith, JSON.stringify({ error: { code: api.failWith, message: `key ${String(key)}` } }))(
        request,
        response,
      )
    }
    if (url.pathname === '/youtube/v3/playlistItems') {
      const offset = Number(url.searchParams.get('pageToken') ?? 0)
      const page = api.videos.slice(offset, offset + api.pageSize)
      const next = offset + api.pageSize < api.videos.length ? String(offset + api.pageSize) : undefined

      return reply(
        200,
        JSON.stringify({
          items: page.map(playlistItem),
          kind: 'youtube#playlistItemListResponse',
          ...(next === undefined ? {} : { nextPageToken: next }),
          pageInfo: { resultsPerPage: api.pageSize, totalResults: api.videos.length },
        }),
        { 'Content-Type': 'application/json; charset=UTF-8' },
      )(request, response)
    }
    if (url.pathname === '/youtube/v3/videos') {
      const ids = (url.searchParams.get('id') ?? '').split(',')
      const known = api.videos.filter(
        (video) => ids.includes(video.id) && video.privacy !== 'private' && video.privacy !== 'deleted',
      )

      return reply(
        200,
        JSON.stringify({
          items: known.map((video) => ({
            contentDetails: video.duration === null ? {} : { duration: video.duration ?? 'PT59M3S' },
            id: video.id,
            kind: 'youtube#video',
            status: { privacyStatus: video.privacy ?? 'public' },
          })),
          kind: 'youtube#videoListResponse',
        }),
        { 'Content-Type': 'application/json; charset=UTF-8' },
      )(request, response)
    }

    return reply(404, 'Not found')(request, response)
  }
}

/** `count` videos with the newest first, one a week, the first published on 19 October 2026. */
export function madeUpVideos(count: number): MadeUpVideo[] {
  return Array.from({ length: count }, (_, index) => ({
    duration: 'PT59M3S',
    id: videoId(index + 1),
    publishedAt: new Date(Date.UTC(2026, 9, 19) - index * 7 * 24 * 60 * 60 * 1000).toISOString(),
    title: `Sportcast aflevering ${count - index}`,
  }))
}

/** The id of the nth made-up video: eleven characters, as a real one. */
export function videoId(number: number): string {
  return `vid${String(number).padStart(8, '0')}`
}

/** A video in the playlist: a private or deleted one has no time and a title that says so. */
function playlistItem(video: MadeUpVideo) {
  const gone = video.privacy === 'private' || video.privacy === 'deleted'

  return {
    contentDetails: { videoId: video.id, ...(gone ? {} : { videoPublishedAt: video.publishedAt }) },
    kind: 'youtube#playlistItem',
    snippet: {
      publishedAt: '2026-01-01T00:00:00Z',
      resourceId: { kind: 'youtube#video', videoId: video.id },
      title: gone ? (video.privacy === 'private' ? 'Private video' : 'Deleted video') : video.title,
    },
    status: { privacyStatus: video.privacy === 'deleted' ? 'privacyStatusUnspecified' : (video.privacy ?? 'public') },
  }
}
