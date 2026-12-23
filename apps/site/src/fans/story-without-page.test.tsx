import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matches, persons, personSlugs, players, supporters, supporterStories } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import { deletePlayerStoryAction, savePlayerStoryAction } from '../app/fans/fan-e-tribune/spelers/[speler]/actions'
import PlayerStoryPage from '../app/fans/fan-e-tribune/spelers/[speler]/page'
import { OwnStories } from '../app/fans/fan-e-tribune/TribuneCards'
import { storyLines } from '../app/fans/tribune-card'
import { AboutPersonLine, StorySubjectLink } from '../beheer/StorySubjectLink'
import { currentSupporter, requireSupporter } from './require-supporter'
import { listLatestStories, listStories, storyFigures } from './stories'
import { StoriesCard } from './StoryBits'
import { StoryPageView } from './StoryPageView'

// Stories about a player whose page does not exist (issue 2420): he did not take part, or no
// player of a squad belongs to the person any more. Everything runs on a real database.

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: vi.fn(), requireSupporter: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
  useRouter: () => ({ push: () => undefined }),
}))

let database: TestDatabase
let fan = 0
let other = 0
/** Out of the squad and never played. His profile has no name. */
let away = 0
/** A person to whom no player of a squad belongs any more, without any name. */
let loose = 0
let present = 0

const formPath = (slug: string) => `/fans/fan-e-tribune/spelers/${slug}`
const noPage = 'Deze speler heeft nu geen pagina op de site. Je verhaal is daarom niet te zien.'

const person = async (slug: string, name: string, inSquad?: boolean) => {
  const [{ insertId }] = await database.db.insert(persons).values({ familyName: name, name, slug })

  await database.db.insert(personSlugs).values({ personId: insertId, slug })

  if (inSquad !== undefined) {
    await database.db.insert(players).values({
      inSquad,
      personId: insertId,
      searchTerm: slug,
      season: '2004/05',
      sourceName: name || 'Bram Bank',
    })
  }

  return insertId
}

const account = async (screenName: string) =>
  (
    await database.db
      .insert(supporters)
      .values({ email: `${screenName}@example.test`, screenName, screenNameKey: screenName.toLowerCase() })
  )[0].insertId

const story = (
  supporterId: number,
  about: { matchId: number } | { personId: number },
  status: 'approved' | 'rejected',
  submittedAt: string,
) =>
  database.db
    .insert(supporterStories)
    .values({ ...about, status, submittedAt: new Date(submittedAt), supporterId, text: 'Een verzonnen verhaal.' })

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(supporters)
  await database.db.delete(matches)
  await database.db.delete(clubs)
  await database.db.delete(players)
  await database.db.delete(personSlugs)
  await database.db.delete(persons)

  fan = await account('Testfan')
  other = await account('Ander')
  away = await person('bram-bank', '', false)
  loose = await person('kees-kuil-2', '')
  present = await person('lars-leen', 'Lars Leen', true)
  await story(fan, { personId: away }, 'approved', '2026-12-20T10:00:00Z')
  await story(fan, { personId: loose }, 'rejected', '2026-12-19T10:00:00Z')
  await story(other, { personId: present }, 'approved', '2026-12-01T10:00:00Z')

  logIn(fan)
})

const logIn = (id: number) => {
  vi.mocked(currentSupporter).mockResolvedValue({ disabledAt: null, id, screenName: 'Testfan' } as never)
  vi.mocked(requireSupporter).mockResolvedValue({ supporterId: id } as never)
}

const show = async (slug: string, query: Record<string, string> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await PlayerStoryPage({ params: Promise.resolve({ speler: slug }), searchParams: Promise.resolve(query) }),
    ),
  )

const storiesOf = (supporterId: number) =>
  database.db.select().from(supporterStories).where(eq(supporterStories.supporterId, supporterId))

describe('the addresses and names', () => {
  it('has an address of its own for each story, no page, and a name also without one on the profile', async () => {
    const subjects = (await listStories(database.db, fan)).map(({ path, subject }) => ({ path, subject }))

    expect(subjects).toMatchObject([
      { path: formPath('bram-bank'), subject: { name: 'Bram Bank', publicPath: undefined } },
      { path: formPath('kees-kuil-2'), subject: { name: 'Kees Kuil', publicPath: undefined } },
    ])
  })
})

describe('the form page', () => {
  it.each(['bram-bank', 'kees-kuil-2'])('lets the fan read and delete the story at %s, not change it', async (slug) => {
    const html = await show(slug)

    expect(html).toContain('Een verzonnen verhaal.')
    expect(html).toContain(noPage)
    expect(html).toContain('>Verwijderen</button>')
    expect(html).not.toContain('>Wijzigen</button>')
    expect(html).not.toContain('Staat op de site')
    expect(html).not.toContain('Pas je verhaal aan')
    expect(html).not.toContain('href="/spelers/')
    expect(await show(slug, { stap: 'wijzigen' })).not.toContain('<textarea')

    const confirm = await show(slug, { stap: 'verwijderen' })

    expect(confirm).toContain(noPage)
    expect(confirm).not.toContain('nieuw verhaal')
  })

  it('is "niet gevonden" for a fan without a story, who can not delete that of another', async () => {
    logIn(other)

    await expect(show('bram-bank')).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(deletePlayerStoryAction('bram-bank')).rejects.toThrow('redirect /fans/mijn-account')
    expect(await storiesOf(fan)).toHaveLength(2)
  })

  it('refuses to save', async () => {
    const data = new FormData()

    data.set('verhaal', 'Een nieuwe tekst.')

    await expect(savePlayerStoryAction('bram-bank', 'change', {}, data)).rejects.toThrow('NEXT_NOT_FOUND')
    expect((await storiesOf(fan)).map((row) => row.text)).toEqual(['Een verzonnen verhaal.', 'Een verzonnen verhaal.'])
  })

  it.each(['bram-bank', 'kees-kuil-2'])('deletes the story at %s', async (slug) => {
    await expect(deletePlayerStoryAction(slug)).rejects.toThrow(
      'redirect /fans/mijn-account?melding=verhaal-verwijderd',
    )
    expect(await storiesOf(fan)).toHaveLength(1)
  })

  it('promises no new text for a rejected or deleted story at a match that is closed', async () => {
    const [club] = await database.db.insert(clubs).values({ name: 'Testclub', slug: 'testclub' })
    const [match] = await database.db.insert(matches).values({
      clubId: club.insertId,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date('2026-11-01T14:30:00Z'),
      matchDate: '2026-11-01',
      opponent: 'Testclub',
      round: 'Speelronde 12',
      season: '2026/27',
      status: 'played',
    })

    await story(fan, { matchId: match.insertId }, 'rejected', '2026-11-02T10:00:00Z')

    const [own] = (await listStories(database.db, fan)).filter(({ subject }) => subject.kind === 'match')
    const view = async (step?: string) =>
      renderToStaticMarkup(
        await StoryPageView({
          back: undefined,
          deleteAction: vi.fn(),
          intro: null,
          kind: 'match',
          melding: undefined,
          open: false,
          path: own!.path,
          saveAction: () => vi.fn(),
          step,
          story: own,
          supporter: { disabledAt: null, id: fan, screenName: 'Testfan' } as never,
        }),
      )

    expect(await view()).toContain('Niet geplaatst')
    expect(await view()).not.toContain('Pas je verhaal aan')
    expect(await view('verwijderen')).toContain('Je verhaal gaat meteen van de site.')
    expect(await view('verwijderen')).not.toContain('nieuw verhaal')
  })
})

describe('the lists of the fan', () => {
  it('has the name as text and "Bekijken" in "Je verhalen"', async () => {
    const html = withoutIcons(renderToStaticMarkup(<OwnStories stories={await listStories(database.db, fan)} />))

    expect(html).toContain('aria-label="Bekijken: het verhaal over Bram Bank"')
    expect(html).toContain(`href="${formPath('bram-bank')}"`)
    expect(html).toContain(noPage)
    expect(html).not.toContain('Wijzigen')
    expect(html).not.toContain('Staat op de site')
    expect(html).not.toContain('href="/spelers/')
  })

  it('has the name as text and a link "Bekijken" with the data we keep', async () => {
    const html = renderToStaticMarkup(<StoriesCard stories={await listStories(database.db, fan)} />)

    expect(html).toContain('Bram Bank (speler)')
    expect(html).toMatch(
      new RegExp(`<a[^>]*href="${formPath('bram-bank')}"[^>]*>Bekijken<span[^>]*>: het verhaal over Bram Bank</span>`),
    )
    expect(html).not.toContain('Staat op de site')
    expect(html).not.toContain('href="/spelers/')
  })

  it('does not count the story as on the site, on the page Fans', async () => {
    expect(storyLines(await listStories(database.db, fan))).toEqual(['Je hebt nog geen verhaal op de site.'])
    expect(storyLines(await listStories(database.db, other))).toEqual(['Je hebt 1 verhaal op de site.'])
  })
})

describe('what visitors and editors see', () => {
  it('leaves the story out of "Nieuwste verhalen" and "In cijfers" until the player is back', async () => {
    expect((await listLatestStories(database.db, 1)).map((row) => row.subject)).toMatchObject([
      { publicPath: '/spelers/lars-leen' },
    ])
    expect(await storyFigures(database.db)).toEqual({ matches: 0, players: 1, stories: 1 })

    await database.db.update(players).set({ inSquad: true }).where(eq(players.personId, away))

    expect((await listLatestStories(database.db, 1)).map((row) => row.subject)).toMatchObject([
      { publicPath: '/spelers/bram-bank' },
    ])
    expect(await storyFigures(database.db)).toEqual({ matches: 0, players: 2, stories: 2 })
  })

  it('tells the editors, with the name as text', async () => {
    const [own] = await listStories(database.db, fan)
    const html = renderToStaticMarkup(
      <>
        <StorySubjectLink subject={own!.subject} />
        <AboutPersonLine subject={own!.subject} />
      </>,
    )

    expect(html).toContain('Bram Bank')
    expect(html).not.toContain('<a ')
    expect(html).toContain('Over een persoon.')
    expect(html).toContain('Deze speler heeft geen pagina op de site. Het verhaal is daarom niet te zien.')
  })
})
