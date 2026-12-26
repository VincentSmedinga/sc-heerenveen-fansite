import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonSeasonSources,
  getSquadPeople,
} from '#src/matches'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
import { matchSeasons, sourcePages } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import Route, { generateMetadata } from './page'

// Only the queries are replaced: the page is the real one.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
  getMatchSource: vi.fn(),
  getPersonSeasons: vi.fn(),
  getPersonSeasonSources: vi.fn(),
  getSquadPeople: vi.fn(),
}))
vi.mock('#src/opponents', () => ({ getSourcePages: vi.fn(), getSquadSourcePages: vi.fn() }))

// Eight players: one with two seasons and seven with one, a group the card puts in a sentence.
const ids = [1, 2, 3, 4, 5, 6, 7, 8]
const people = new Map(
  ids.map((id) => [
    id,
    { familyName: `Proef${id}`, familyNamePrefix: null, givenName: 'Jan', personId: id, slug: null },
  ]),
)

const render = async () => withoutIcons(renderToStaticMarkup(await Route()))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getPersonSeasons).mockResolvedValue(
    new Map(ids.map((id) => [id, id === 1 ? ['2000/01', '2001/02'] : ['2000/01']])),
  )
  vi.mocked(getPersonSeasonSources).mockResolvedValue([])
  vi.mocked(getSquadPeople).mockResolvedValue(people)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue('wikipedia')
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
  vi.mocked(getSquadSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/historie/seizoenen', () => {
  it('has a row for every player with their years, the note of the card and the way back', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Meeste seizoenen in de selectie sinds 1990/91</h1>')
    expect(html).toContain('8 spelers, wie de meeste seizoenen had bovenaan.')
    // A header row and a row each: nobody is left to a sentence.
    expect(html.match(/<tr[ >]/g)).toHaveLength(9)
    expect(html).toContain('2000–2002')
    expect(html).not.toContain('en 7 spelers')
    expect(html).toContain('niet zijn wedstrijden')
    expect(html).toContain('href="/spelers/historie#meeste-seizoenen-in-de-selectie"')
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('has a title of its own and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Meeste seizoenen in de selectie sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/historie/seizoenen')
  })
})
