import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from '#src/matches'

import { GET } from './route'

vi.mock('#src/matches', () => ({ getMatchSeasons: vi.fn() }))

// The afternoon of Friday 23 October 2026, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const ask = (search: string) => GET(new Request(`https://sc.heerenveen.org/spelers/speeltijd/kies${search}`))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('/spelers/speeltijd/kies', () => {
  it('sends the visitor on, with a 303, to the address of the season that was picked', async () => {
    const response = await ask('?seizoen=2025-26')

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/spelers/speeltijd/2025-26')
  })

  it('sends the current season to /spelers/speeltijd, which is its address', async () => {
    expect((await ask('?seizoen=2026-27')).headers.get('location')).toBe('/spelers/speeltijd')
  })

  it('sends the value alle back to /spelers/speeltijd, because the page has no all seasons', async () => {
    const response = await ask('?seizoen=alle')

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/spelers/speeltijd')
  })

  it('keeps the choice of competition', async () => {
    expect((await ask('?seizoen=2025-26&competitie=eredivisie')).headers.get('location')).toBe(
      '/spelers/speeltijd/2025-26?competitie=eredivisie',
    )
  })

  it.each(['', '?seizoen=onzin', '?seizoen=2010-11', '?seizoen=//evil.example'])(
    'sends %j back to /spelers/speeltijd',
    async (search) => {
      const response = await ask(search)

      expect(response.status).toBe(303)
      expect(response.headers.get('location')).toBe('/spelers/speeltijd')
    },
  )

  it('sends the visitor to /spelers/speeltijd, where the page says what is wrong, when the database is down', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    const response = await ask('?seizoen=2025-26')

    expect(response.headers.get('location')).toBe('/spelers/speeltijd')
    expect(error).toHaveBeenCalledOnce()
  })
})
