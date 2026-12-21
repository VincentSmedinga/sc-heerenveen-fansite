import { beforeEach, describe, expect, it, vi } from 'vitest'

import { requireSupporter } from '#src/fans/require-supporter'
import { deleteStory, findOwnStory, findStoryMatch, saveStory } from '#src/fans/stories'

import { deleteStoryAction, saveStoryAction } from './actions'

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter: vi.fn() }))
vi.mock('#src/fans/stories', () => ({
  deleteStory: vi.fn(),
  findOwnStory: vi.fn(),
  findStoryMatch: vi.fn(),
  saveStory: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

const path = '/fans/fan-e-tribune/wedstrijden/2026-27/2026-12-19-fc-twente'

const send = (text: string) => {
  const data = new FormData()

  data.set('verhaal', text)

  return saveStoryAction('2026-27', '2026-12-19-fc-twente', 'create', {}, data)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(requireSupporter).mockResolvedValue({ supporterId: 3 } as never)
  vi.mocked(findStoryMatch).mockResolvedValue({ id: 7 } as never)
  vi.mocked(saveStory).mockResolvedValue('saved')
})

describe('saveStoryAction', () => {
  it('stores the text as one paragraph and comes back with a notice', async () => {
    await expect(send(' Eerste\r\nregel. ')).rejects.toThrow(`redirect ${path}?melding=ingestuurd`)
    expect(saveStory).toHaveBeenCalledWith({}, { matchId: 7, mode: 'create', supporterId: 3, text: 'Eerste regel.' })
    expect(requireSupporter).toHaveBeenCalledWith({ from: path })
  })

  it('keeps what was typed when the text is too long, and stores nothing', async () => {
    const text = 'a'.repeat(332)

    expect(await send(text)).toEqual({ error: 'Je verhaal is 12 tekens te lang.', value: text })
    expect(saveStory).not.toHaveBeenCalled()
  })

  it('keeps what was typed at the limit of the day', async () => {
    vi.mocked(saveStory).mockResolvedValue('limited')

    expect(await send('Elf.')).toEqual({ failure: 'limited', value: 'Elf.' })
  })

  it('writes nothing for a match that has no page or has not begun', async () => {
    vi.mocked(findStoryMatch).mockResolvedValue(undefined)

    await expect(send('Te vroeg.')).rejects.toThrow('NEXT_NOT_FOUND')
    expect(saveStory).not.toHaveBeenCalled()
  })
})

describe('deleteStoryAction', () => {
  it('deletes the own story, also for a blocked account', async () => {
    vi.mocked(findOwnStory).mockResolvedValue({ subject: { kind: 'match', match: { id: 7 } } } as never)

    await expect(deleteStoryAction('2026-27', '2026-12-19-fc-twente')).rejects.toThrow(
      `redirect ${path}?melding=verwijderd`,
    )
    expect(requireSupporter).toHaveBeenCalledWith({ blocked: 'allow', from: path })
    expect(deleteStory).toHaveBeenCalledWith({}, 3, { matchId: 7 })
  })

  it('goes to Mijn account with a notice when the match has no page any more', async () => {
    vi.mocked(findOwnStory).mockResolvedValue({ subject: { kind: 'match', match: { id: 7 } } } as never)
    vi.mocked(findStoryMatch).mockResolvedValue(undefined)

    await expect(deleteStoryAction('2026-27', '2026-12-19-fc-twente')).rejects.toThrow(
      'redirect /fans/mijn-account?melding=verhaal-verwijderd',
    )
    expect(deleteStory).toHaveBeenCalledWith({}, 3, { matchId: 7 })
  })
})
