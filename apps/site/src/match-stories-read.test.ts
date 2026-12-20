import { describe, expect, it, vi } from 'vitest'

import { listPublicStories } from '#src/fans/stories'

import { readMatchStories } from './match-stories-read'

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/stories', () => ({ listPublicStories: vi.fn() }))

describe('the reading of the stories for a page of a match (#2232)', () => {
  it('passes the stories on, and gives nothing with a line in the log when it fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(listPublicStories).mockResolvedValueOnce([])
    expect(await readMatchStories(7)).toEqual([])

    vi.mocked(listPublicStories).mockRejectedValueOnce(new Error('down'))
    expect(await readMatchStories(7)).toBeUndefined()
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Could not read the stories of match 7'))
  })
})
