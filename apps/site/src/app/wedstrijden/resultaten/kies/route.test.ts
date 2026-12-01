import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from '#src/matches'

import { GET } from './route'

vi.mock('#src/matches', () => ({ getMatchSeasons: vi.fn() }))

const ask = (search: string) => GET(new Request(`https://sc.heerenveen.org/wedstrijden/resultaten/kies${search}`))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  // The afternoon of Friday 23 October 2026, in the season 2026/27.
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2024/25'])
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('/wedstrijden/resultaten/kies', () => {
  it.each([
    ['?seizoen=2025-26', '/wedstrijden/resultaten/2025-26'],
    ['?seizoen=2026-27', '/wedstrijden/resultaten'],
    ['?seizoen=alle', '/wedstrijden/resultaten/alle'],
    ['?seizoen=alle&competitie=europa', '/wedstrijden/resultaten/alle?competitie=europa'],
    ['?seizoen=2025-26&competitie=beker', '/wedstrijden/resultaten/2025-26?competitie=beker'],
    ['?seizoen=2025-26&competitie=onzin', '/wedstrijden/resultaten/2025-26'],
    ['?seizoen=2010-11', '/wedstrijden/resultaten'],
    ['?seizoen=https://evil.example', '/wedstrijden/resultaten'],
  ])('sends %s on to %s with a 303', async (search, address) => {
    const response = await ask(search)

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe(address)
  })
})
