import { afterEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from '#src/matches'

import { GET } from './route'

vi.mock('#src/matches', () => ({ getMatchSeasons: vi.fn() }))

afterEach(() => {
  vi.useRealTimers()
})

const locationOf = async (query: string) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26'])

  const response = await GET(new Request(`http://localhost/wedstrijden/europa/kies${query}`))

  expect(response.status).toBe(303)

  return response.headers.get('Location')
}

describe('the route behind the season picker of Europa', () => {
  it('sends every season to an address of its own, the current one too', async () => {
    expect(await locationOf('?seizoen=2025-26')).toBe('/wedstrijden/europa/2025-26')
    expect(await locationOf('?seizoen=2026-27')).toBe('/wedstrijden/europa/2026-27')
  })

  it.each(['?seizoen=alle', '?seizoen=onzin', '?seizoen=2001-02', ''])('sends %s to all seasons', async (query) => {
    expect(await locationOf(query)).toBe('/wedstrijden/europa')
  })
})
