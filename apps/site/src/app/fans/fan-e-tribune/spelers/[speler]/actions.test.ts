import { beforeEach, describe, expect, it, vi } from 'vitest'

import { requireSupporter } from '#src/fans/require-supporter'
import { deleteStory, findOwnPlayerStory, saveStory } from '#src/fans/stories'
import { readPlayerPage } from '#src/player-page'

import { deletePlayerStoryAction, savePlayerStoryAction } from './actions'

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter: vi.fn() }))
vi.mock('#src/fans/stories', () => ({ deleteStory: vi.fn(), findOwnPlayerStory: vi.fn(), saveStory: vi.fn() }))
vi.mock('#src/player-page', () => ({ readPlayerPage: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

const path = '/fans/fan-e-tribune/spelers/jan-de-vries'
const found = { kind: 'found', page: { personId: 7, slug: 'jan-de-vries' } } as never

const send = (text: string, slug = 'jan-de-vries') => {
  const data = new FormData()

  data.set('verhaal', text)

  return savePlayerStoryAction(slug, 'create', {}, data)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(requireSupporter).mockResolvedValue({ supporterId: 3 } as never)
  vi.mocked(readPlayerPage).mockReset().mockResolvedValue(found)
  vi.mocked(saveStory).mockResolvedValue('saved')
})

describe('savePlayerStoryAction', () => {
  it('checks the session and stores the story for the person', async () => {
    await expect(send('Mooi.')).rejects.toThrow(`redirect ${path}?melding=ingestuurd`)
    expect(requireSupporter).toHaveBeenCalledWith({ from: path })
    expect(saveStory).toHaveBeenCalledWith({}, { mode: 'create', personId: 7, supporterId: 3, text: 'Mooi.' })
  })

  it('goes on under the name of now when the player was renamed meanwhile', async () => {
    vi.mocked(readPlayerPage).mockResolvedValueOnce({ kind: 'moved', slug: 'jan-de-vries' })

    await expect(send('Mooi.', 'j-de-vries')).rejects.toThrow(`redirect ${path}?melding=ingestuurd`)
  })

  it('writes nothing for a name of no player with a page', async () => {
    vi.mocked(readPlayerPage).mockResolvedValue({ kind: 'unknown' })

    await expect(send('Mooi.')).rejects.toThrow('NEXT_NOT_FOUND')
    expect(saveStory).not.toHaveBeenCalled()
  })
})

describe('deletePlayerStoryAction', () => {
  it('deletes the own story, also for a blocked account', async () => {
    await expect(deletePlayerStoryAction('jan-de-vries')).rejects.toThrow(`redirect ${path}?melding=verwijderd`)
    expect(requireSupporter).toHaveBeenCalledWith({ blocked: 'allow', from: path })
    expect(deleteStory).toHaveBeenCalledWith({}, 3, { personId: 7 })
  })

  it('goes to Mijn account with a notice when the player has no page any more', async () => {
    vi.mocked(readPlayerPage).mockResolvedValue({ kind: 'unknown' })
    vi.mocked(findOwnPlayerStory).mockResolvedValue({ subject: { kind: 'player', personId: 7 } } as never)

    await expect(deletePlayerStoryAction('jan-de-vries')).rejects.toThrow(
      'redirect /fans/mijn-account?melding=verhaal-verwijderd',
    )
    expect(deleteStory).toHaveBeenCalledWith({}, 3, { personId: 7 })
  })
})
