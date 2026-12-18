import { describe, expect, it } from 'vitest'

import { readYoutubeEnv } from './youtube-env.ts'

describe('the key of the YouTube Data API', () => {
  it('is undefined when it is not set or empty, because the importer then skips the source', () => {
    expect(readYoutubeEnv({})).toBeUndefined()
    expect(readYoutubeEnv({ YOUTUBE_API_KEY: '' })).toBeUndefined()
  })

  it('is read as it is when it has only letters, digits, hyphens and underscores', () => {
    expect(readYoutubeEnv({ YOUTUBE_API_KEY: 'made-up_KEY-0123456789' })).toBe('made-up_KEY-0123456789')
  })

  it.each(['a key with spaces', 'short', 'key\nwith-a-new-line-0123', 'key:with:colons-0123'])(
    'is refused when it can not be a key, without quoting it: %j',
    (value) => {
      expect(() => readYoutubeEnv({ YOUTUBE_API_KEY: value })).toThrowError(/YOUTUBE_API_KEY/)

      try {
        readYoutubeEnv({ YOUTUBE_API_KEY: value })
      } catch (error) {
        expect(String(error)).not.toContain(value)
      }
    },
  )
})
