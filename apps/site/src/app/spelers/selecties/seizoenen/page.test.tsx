import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { wikipediaSource } from '#src/match-sources'
import {
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonSeasonSources,
  getSquadCompleteness,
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
  getSquadCompleteness: vi.fn(),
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
  vi.mocked(getSquadCompleteness).mockResolvedValue(new Map())
  vi.mocked(getSquadPeople).mockResolvedValue(people)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getMatchSource).mockResolvedValue(wikipediaSource)
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
  vi.mocked(getSquadSourcePages).mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /spelers/selecties/seizoenen', () => {
  it('has a row for every player with their years, the note of the card and the way back', async () => {
    const html = await render()

    expect(html).toContain('<h1 class="hf-heading-1">Meeste seizoenen in de selectie sinds 1990/91</h1>')
    expect(html).toContain('8 spelers, met de meeste seizoenen bovenaan.')
    // A header row and a row each: nobody is left to a sentence.
    expect(html.match(/<tr[ >]/g)).toHaveLength(9)
    expect(html).toContain('2000–2002')
    expect(html).not.toContain('en 7 spelers')
    expect(html).toContain('niet zijn wedstrijden')
    expect(html).toContain('href="/spelers/selecties#meeste-seizoenen-in-de-selectie"')
    expect(html).not.toContain('hf-page-toolbar')
  })

  it('says how many squads are probably not complete, and nothing when every one is', async () => {
    vi.mocked(getPersonSeasonSources).mockResolvedValue([
      { personId: 1, season: '2000/01', source: 'redactie' },
      { personId: 1, season: '2001/02', source: 'redactie' },
    ])

    expect(await render()).toContain('Van 2 van de 2 seizoenen is de selectie waarschijnlijk niet compleet.')

    const complete = { bestSource: 'redactie', level: 'compleet', markedComplete: true } as const

    vi.mocked(getSquadCompleteness).mockResolvedValue(
      new Map([
        ['2000/01', complete],
        ['2001/02', complete],
      ]) as never,
    )

    expect(await render()).not.toContain('waarschijnlijk niet compleet')
  })

  it('has a title of its own and the canonical link', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('Meeste seizoenen in de selectie sinds 1990/91')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/spelers/selecties/seizoenen')
  })
})
