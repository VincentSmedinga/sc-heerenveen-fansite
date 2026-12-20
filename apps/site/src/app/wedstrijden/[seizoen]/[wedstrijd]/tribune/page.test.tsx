import type { Match } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { findStoryMatch } from '#src/fans/stories'
import { readMatchStories } from '#src/match-stories-read'
import { withoutIcons } from '#src/without-icons'

import MatchStoriesPage, { generateMetadata } from './page'

// The page with every story of fans at a match (#2232), in each of its states.

vi.mock('#src/fans/stories', () => ({ findStoryMatch: vi.fn() }))
vi.mock('#src/match-stories-read', () => ({ readMatchStories: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

const match = {
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id: 7,
  matchDate: '2026-12-19',
  opponent: 'FC Twente',
  status: 'played',
} as Match

const stories = [1, 2, 3, 4].map((number) => ({
  id: number,
  screenName: `Testfan ${number}`,
  submittedAt: new Date('2026-12-20T10:00:00Z'),
  text: `Verhaal ${number}.`,
}))

const params = () => Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-12-19-fc-twente' })
const show = async () => withoutIcons(renderToStaticMarkup(await MatchStoriesPage({ params: params() })))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.mocked(findStoryMatch).mockReset().mockResolvedValue(match)
  vi.mocked(readMatchStories).mockReset().mockResolvedValue(stories)
})

describe('the page with all stories at a match', () => {
  it('has every story as a quote in the order given, with the way back, to write and to remove', async () => {
    const html = await show()

    expect(html.match(/<blockquote/g)).toHaveLength(4)
    expect(html.indexOf('Verhaal 1.')).toBeLessThan(html.indexOf('Verhaal 4.'))
    expect(html).toContain('Testfan 1 · 20 december 2026')
    expect(html).toContain('sc Heerenveen – FC Twente 2–1, zaterdag 19 december 2026')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-12-19-fc-twente"')
    expect(html).toContain('href="/fans/tribune/wedstrijden/2026-27/2026-12-19-fc-twente"')
    expect(html).toContain('Schrijf zelf een')
    expect(html).toContain('href="/contact?onderwerp=verwijderen"')
  })

  it('stands the cards in two columns across the page, in the order given', async () => {
    const html = await show()

    expect(html).toContain('hf-page-main-grid')
    expect(html.match(/class="hf-card-columns"/g)).toHaveLength(1)
    expect(html.indexOf('hf-card-columns-grid')).toBeLessThan(html.indexOf('Verhaal 1.'))
  })

  it('names the home club first in an away match, and no result when there is none', async () => {
    vi.mocked(findStoryMatch).mockResolvedValue({ ...match, home: false })
    expect(await show()).toContain('FC Twente – sc Heerenveen 1–2, zaterdag 19 december 2026')

    vi.mocked(findStoryMatch).mockResolvedValue({ ...match, goalsAgainst: null, goalsFor: null })
    expect(await show()).toContain('sc Heerenveen – FC Twente, zaterdag 19 december 2026')
  })

  it('is not indexed, and has no story in its title or description', async () => {
    const metadata = await generateMetadata({ params: params() })

    expect(metadata).toEqual({
      robots: { index: false },
      title: 'Van de tribune: sc Heerenveen – FC Twente, 19 december 2026',
    })
  })

  it('keeps the weekday in the title while the match is being played', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-19T19:00:00Z'))
    vi.mocked(findStoryMatch).mockResolvedValue({ ...match, status: 'scheduled' })

    const { title } = await generateMetadata({ params: params() })

    vi.useRealTimers()
    expect(title).toBe('Van de tribune: sc Heerenveen – FC Twente, zaterdag 19 december')
  })

  it('invites to write the first story without any, and says nothing about removing', async () => {
    vi.mocked(readMatchStories).mockResolvedValue([])
    const html = await show()

    expect(html).toContain('Nog geen verhalen bij deze wedstrijd.')
    expect(html).toContain('Schrijf het')
    expect(html).toContain('href="/fans/tribune/wedstrijden/2026-27/2026-12-19-fc-twente"')
    expect(html).not.toContain('weghalen')
    expect(html).not.toContain('<blockquote')
  })

  it('says it when the stories can not be read', async () => {
    vi.mocked(readMatchStories).mockResolvedValue(undefined)

    expect(await show()).toContain('De verhalen kunnen we nu niet laten zien. Probeer het later nog eens.')
  })

  it('says the same when the match can not be read', async () => {
    vi.mocked(findStoryMatch).mockRejectedValue(new Error('down'))
    const html = await show()

    expect(html).toContain('De verhalen kunnen we nu niet laten zien.')
    expect(html).not.toContain('Terug naar de wedstrijd')
    expect(readMatchStories).not.toHaveBeenCalled()
  })

  it('is not there for a match a fan can not write at', async () => {
    vi.mocked(findStoryMatch).mockResolvedValue(undefined)

    await expect(show()).rejects.toThrow('NEXT_NOT_FOUND')
  })
})
