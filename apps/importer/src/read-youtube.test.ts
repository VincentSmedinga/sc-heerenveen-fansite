import { describe, expect, it } from 'vitest'

import {
  durationOf,
  playlistItemsOf,
  playlistUrl,
  readPlaylistPage,
  readVideos,
  videosUrl,
  watchUrl,
} from './read-youtube.ts'

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value))

describe('the duration', () => {
  it.each([
    ['PT59M3S', 3543],
    ['PT1H2M3S', 3723],
    ['PT1H', 3600],
    ['PT45S', 45],
    ['P1DT0S', 86_400],
  ])('reads %s as %i seconds', (value, seconds) => {
    expect(durationOf(value)).toBe(seconds)
  })

  it.each([undefined, '', 'P0D', 'PT0S', 'P1DT1S', 'P2D', 'a minute', 'PT-5S'])('is none for %j', (value) => {
    expect(durationOf(value)).toBeNull()
  })
})

describe('the addresses', () => {
  it('asks for the next page of the same playlist', () => {
    const feed = 'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=PLx&maxResults=50'

    expect(playlistUrl(feed, null)).toBe(feed)
    expect(playlistUrl(feed, 'CAUQAA')).toBe(`${feed}&pageToken=CAUQAA`)
  })

  it('asks for the facts of the videos on the same origin, with no key in the address', () => {
    const url = videosUrl('https://www.googleapis.com/youtube/v3/playlistItems?playlistId=PLx', ['aaa', 'bbb'])

    expect(url).toBe(
      'https://www.googleapis.com/youtube/v3/videos?part=contentDetails%2Cstatus&id=aaa%2Cbbb&maxResults=50',
    )
    expect(url).not.toContain('key')
  })

  it('links to the page of the video on YouTube', () => {
    expect(watchUrl('abc_DEF-123')).toBe('https://www.youtube.com/watch?v=abc_DEF-123')
  })
})

describe('a page of the playlist', () => {
  it('gives the videos in order, with the time of the video and not the time it was added', () => {
    const page = readPlaylistPage(
      bytes({
        items: [
          {
            contentDetails: { videoId: 'aaaaaaaaaaa', videoPublishedAt: '2026-10-19T16:00:00Z' },
            snippet: { publishedAt: '2026-10-20T08:00:00Z', title: 'Eerste' },
            status: { privacyStatus: 'public' },
          },
          {
            contentDetails: { videoId: 'bbbbbbbbbbb' },
            snippet: { title: 'Private video' },
            status: { privacyStatus: 'private' },
          },
        ],
        nextPageToken: 'TOKEN',
      }),
      50,
    )

    expect(page).toEqual({
      kind: 'read',
      nextPageToken: 'TOKEN',
      videos: [
        {
          position: 51,
          privacy: 'public',
          publishedAt: new Date('2026-10-19T16:00:00Z'),
          title: 'Eerste',
          videoId: 'aaaaaaaaaaa',
        },
        { position: 52, privacy: 'private', publishedAt: null, title: 'Private video', videoId: 'bbbbbbbbbbb' },
      ],
    })
  })

  it('has no next page at the end of the playlist', () => {
    expect(readPlaylistPage(bytes({ items: [] }), 0)).toEqual({ kind: 'read', nextPageToken: null, videos: [] })
  })

  it('is an error for an answer that is no JSON or has no list', () => {
    expect(readPlaylistPage(new TextEncoder().encode('<html>'), 0)).toEqual({
      kind: 'error',
      message: 'The response is not JSON',
    })
    expect(readPlaylistPage(bytes({ error: { code: 403 } }), 0)).toEqual({
      kind: 'error',
      message: 'The response has no list of items',
    })
  })
})

describe('the facts of the videos', () => {
  it('gives the duration and the privacy, and leaves a video without a duration at none', () => {
    const read = readVideos(
      bytes({
        items: [
          { contentDetails: { duration: 'PT10M' }, id: 'aaaaaaaaaaa', status: { privacyStatus: 'public' } },
          { contentDetails: { duration: 'P0D' }, id: 'bbbbbbbbbbb', status: { privacyStatus: 'unlisted' } },
        ],
      }),
    )

    expect(read.kind === 'read' && [...read.facts]).toEqual([
      ['aaaaaaaaaaa', { durationSeconds: 600, privacy: 'public' }],
      ['bbbbbbbbbbb', { durationSeconds: null, privacy: 'unlisted' }],
    ])
  })
})

describe('the items', () => {
  const facts = new Map([
    ['aaaaaaaaaaa', { durationSeconds: 3543, privacy: 'public' }],
    ['ccccccccccc', { durationSeconds: null, privacy: 'private' }],
  ])
  const time = new Date('2026-10-19T16:00:00Z')
  const video = (videoId: string, position: number, extra = {}) => ({
    position,
    privacy: 'public',
    publishedAt: time,
    title: `Titel ${position}`,
    videoId,
    ...extra,
  })

  it('makes an item of a public video: the id is the key and the address goes to YouTube', () => {
    expect(playlistItemsOf([video('aaaaaaaaaaa', 1)], facts)).toEqual({
      items: [
        {
          durationSeconds: 3543,
          episodeNumber: null,
          key: 'aaaaaaaaaaa',
          paywalled: false,
          publishedAt: time,
          seasonNumber: null,
          threadKey: null,
          title: 'Titel 1',
          url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa',
        },
      ],
      skipped: [],
    })
  })

  it('leaves out an unlisted video, whether the playlist or the video says so', () => {
    const unlisted = new Map([
      ['aaaaaaaaaaa', { durationSeconds: 60, privacy: 'public' }],
      ['eeeeeeeeeee', { durationSeconds: 60, privacy: 'unlisted' }],
    ])

    expect(
      playlistItemsOf([video('aaaaaaaaaaa', 1, { privacy: 'unlisted' }), video('eeeeeeeeeee', 2)], unlisted),
    ).toEqual({
      items: [],
      skipped: [
        { position: 1, reason: 'the video is unlisted' },
        { position: 2, reason: 'the video is unlisted' },
      ],
    })
  })

  it('leaves out a private or deleted video, one the API does not know, one without a time, and a double', () => {
    const { items, skipped } = playlistItemsOf(
      [
        video('aaaaaaaaaaa', 1),
        video('bbbbbbbbbbb', 2, { privacy: 'private' }),
        video('ccccccccccc', 3),
        video('ddddddddddd', 4),
        video('aaaaaaaaaaa', 5),
        video('', 6),
        video('aaaaaaaaaaa', 7, { publishedAt: null }),
      ],
      facts,
    )

    expect(items.map((item) => item.key)).toEqual(['aaaaaaaaaaa'])
    expect(skipped).toEqual([
      { position: 2, reason: 'the video is private or deleted' },
      { position: 3, reason: 'the video is private or deleted' },
      { position: 4, reason: 'the video is private or deleted' },
      { position: 5, reason: 'the video is in the playlist more than once' },
      { position: 6, reason: 'the item has no video id' },
      { position: 7, reason: 'the video has no time of publication' },
    ])
  })
})
