import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from '#src/matches'

import { GET } from './route'

vi.mock('#src/matches', () => ({ getMatchSeasons: vi.fn() }))

// The afternoon of Friday 23 October 2026, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')

const ask = (search: string) =>
  GET(new Request(`https://sc.heerenveen.org/spelers/speeltijd/alle-spelers/kies${search}`))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('/spelers/speeltijd/alle-spelers/kies', () => {
  it('sends the visitor on, with a 303, to the page of all players of the season that was picked', async () => {
    const response = await ask('?seizoen=2025-26')

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/spelers/speeltijd/2025-26/alle-spelers')
  })

  it('sends the current season to the address without a season', async () => {
    expect((await ask('?seizoen=2026-27')).headers.get('location')).toBe('/spelers/speeltijd/alle-spelers')
  })

  it('keeps the choice of competition', async () => {
    expect((await ask('?seizoen=2025-26&competitie=eredivisie')).headers.get('location')).toBe(
      '/spelers/speeltijd/2025-26/alle-spelers?competitie=eredivisie',
    )
    expect((await ask('?seizoen=2026-27&competitie=beker')).headers.get('location')).toBe(
      '/spelers/speeltijd/alle-spelers?competitie=beker',
    )
  })

  it('keeps the column and the direction of the table, with the competition', async () => {
    expect(
      (await ask('?seizoen=2025-26&competitie=eredivisie&sorteer=assists&richting=omgekeerd')).headers.get('location'),
    ).toBe('/spelers/speeltijd/2025-26/alle-spelers?competitie=eredivisie&sorteer=assists&richting=omgekeerd')
    expect((await ask('?seizoen=2026-27&sorteer=rood')).headers.get('location')).toBe(
      '/spelers/speeltijd/alle-spelers?sorteer=rood',
    )
  })

  it.each(['&sorteer=//evil.example', '&sorteer=rood&sorteer=geel', '&richting=omgekeerd', '&sorteer='])(
    'leaves %j out of the address it sends the visitor to',
    async (search) => {
      const response = await ask(`?seizoen=2025-26${search}`)

      expect(response.status).toBe(303)
      expect(response.headers.get('location')).toBe('/spelers/speeltijd/2025-26/alle-spelers')
    },
  )

  it.each(['', '?seizoen=alle', '?seizoen=onzin', '?seizoen=2010-11', '?seizoen=//evil.example'])(
    'sends %j to the page of the current season',
    async (search) => {
      const response = await ask(search)

      expect(response.status).toBe(303)
      expect(response.headers.get('location')).toBe('/spelers/speeltijd/alle-spelers')
    },
  )

  it('sends the visitor to the current season, where the page says what is wrong, when the database is down', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getMatchSeasons).mockRejectedValue(new Error('connect ECONNREFUSED'))

    expect((await ask('?seizoen=2025-26')).headers.get('location')).toBe('/spelers/speeltijd/alle-spelers')
    expect(error).toHaveBeenCalledOnce()
  })
})
