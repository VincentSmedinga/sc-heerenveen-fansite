import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { themeMatches } from '#src/test-theme-matches'
import { withoutIcons } from '#src/without-icons'

import EuropeanRefereesPage, { generateMetadata } from './page'

// Only the queries are replaced: the counting is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn() }))
vi.mock('#src/player-goal-data', () => ({ readReportHrefs: vi.fn().mockResolvedValue(new Map()) }))

const european: AllMatch = {
  ...themeMatches[0]!,
  competition: 'UEFA Cup',
  matchDate: '2004-09-16',
  referee: 'Test Fluiter',
  refereeCountry: 'AT',
  refereeFamilyName: 'Fluiter',
  refereeGivenName: 'Test',
  season: '2004/05',
}

const render = async () => withoutIcons(renderToStaticMarkup(await EuropeanRefereesPage()))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue([...themeMatches, european])
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2025/26', '2004/05'])
  vi.mocked(getSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/rondom/scheidsrechters/europa', () => {
  it('has its heading, the way back to the card, and no choice of competition', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Scheidsrechters in Europa sinds 1990/91</h1>')
    expect(html).toContain('href="/wedstrijden/rondom/alle#scheidsrechters-in-europa"')
    expect(html).not.toContain('?competitie=')
    expect(html).not.toContain('<h2')
    expect(html).toContain('Oostenrijk, ')
    expect(html).toContain('Test')
  })

  it('says so when no European match has a referee', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(themeMatches)

    expect(await render()).toContain('We kennen nog geen scheidsrechter van een Europese wedstrijd.')
  })

  it('has its own address in the metadata', async () => {
    const metadata = await generateMetadata()

    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/rondom/scheidsrechters/europa')
  })
})
