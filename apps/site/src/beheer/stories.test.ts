import type { TestDatabase } from '@fansite/db/test-database'

import { lockHiddenStories } from '@fansite/db/hidden-stories'
import { countArchiveItems, listRecentItems } from '@fansite/db/queries'
import { adminUsers, auditLog, hiddenStories, items, sources } from '@fansite/db/schema'
import { createTestDatabase, untilOneWaits } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createAccount } from './accounts'
import { approveItem, hideItem } from './items'
import {
  approveStory,
  countStories,
  findStoryItems,
  hideStory,
  listLength,
  listStories,
  showStory,
  type StoryFilter,
  unapproveStory,
} from './stories'
import { addItem, addSource } from './test-items'

let database: TestDatabase
let userId: number
let ids: Awaited<ReturnType<typeof addSource>>

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM sources')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'jelle@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  ids = await addSource(database)
})

const now = new Date('2026-11-02T12:00:00Z')

/** A time on 1 November 2026, the day before `now`. */
const at = (time: string) => new Date(`2026-11-01T${time}:00Z`)

/** A paper of a publisher. The address of the source is its name. */
async function addPaper(domain: string, publisher: null | string = 'uitgever') {
  const paper = await addSource(database, domain)

  await database.db.update(sources).set({ publisher }).where(eq(sources.id, paper.sourceId))

  return paper
}

const stories = (filter: StoryFilter = {}, search = '') => listStories(database.db, search, { now, ...filter })

const titles = async (search = '', filter: StoryFilter = {}) =>
  (await stories(filter, search)).map((story) => story.title)

const offSite = (editorsOnly = false): StoryFilter => ({ editorsOnly, group: 'not-on-site' })

/** How many headlines the pages of visitors have. */
const onPages = () => countArchiveItems(database.db, { until: now })

/**
 * One story in the feeds of two papers of one publisher, with a new headline in the first:
 * three items. Returns their numbers, and those of the papers.
 */
async function addLiveBlog() {
  const first = await addPaper('eerste.test')
  const second = await addPaper('tweede.test')

  return {
    early: await addItem(database, first, 'eerste-1', {
      publishedAt: at('10:00'),
      threadKey: 'blog',
      title: 'Live: aftrap',
    }),
    first,
    late: await addItem(database, first, 'eerste-2', {
      publishedAt: at('11:00'),
      threadKey: 'blog',
      title: 'Live: eindstand',
    }),
    other: await addItem(database, second, 'tweede-1', {
      publishedAt: at('09:00'),
      threadKey: 'blog',
      title: 'Live: aftrap',
    }),
    second,
  }
}

describe('which items are one story', () => {
  it('puts the papers of one publisher and every headline under one key on one line', async () => {
    const { early, late, other } = await addLiveBlog()

    const found = await stories()

    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({
      count: 3,
      onSite: true,
      sources: ['tweede.test', 'eerste.test'],
    })
    expect(found[0]?.itemIds.toSorted((one, two) => one - two)).toEqual([early, late, other])
  })

  it('takes the headline, link and time of the item the pages of visitors show', async () => {
    // Of the newest item of each paper, the pages show the one that was published first.
    const { other } = await addLiveBlog()

    const [story] = await stories()
    const [shown] = await listRecentItems(database.db, { limit: 5, until: now })

    expect(story).toMatchObject({
      id: other,
      publishedAt: at('09:00'),
      title: 'Live: aftrap',
      url: 'https://krant.test/tweede-1',
    })
    expect(shown).toMatchObject({ title: story?.title, url: story?.url })
  })

  it('takes the newest item on the site when the pages show none, such as for a source that is off', async () => {
    await addLiveBlog()
    await database.db.update(sources).set({ enabled: false })

    expect(await titles()).toEqual(['Live: eindstand'])
    expect(await onPages()).toBe(0)
  })

  it('takes the newest item of a story that is not on the site', async () => {
    const { first, late } = await addLiveBlog()

    await addItem(database, first, 'eerste-3', {
      publishedAt: at('11:30'),
      relevance: 'irrelevant',
      threadKey: 'blog',
      title: 'Live: nabeschouwing',
    })
    await database.db.update(items).set({ relevance: 'irrelevant' })

    expect(await titles('', offSite())).toEqual(['Live: nabeschouwing'])
    expect((await stories(offSite()))[0]?.id).not.toBe(late)
  })

  it('keeps the same key of another publisher, and of a source without a publisher, apart', async () => {
    const one = await addPaper('een.test', 'uitgever')
    const two = await addPaper('twee.test', 'ander')
    const three = await addPaper('drie.test', null)
    const four = await addPaper('vier.test', null)

    for (const [index, paper] of [one, two, three, four].entries()) {
      await addItem(database, paper, `k${index}`, { threadKey: 'blog' })
    }

    expect(await stories()).toHaveLength(4)
  })

  it('takes two headlines under one key of a source without a publisher as one story', async () => {
    const paper = await addPaper('los.test', null)

    await addItem(database, paper, 'a', { publishedAt: at('08:00'), threadKey: 'blog' })
    await addItem(database, paper, 'b', { publishedAt: at('09:00'), threadKey: 'blog' })

    expect(await titles()).toEqual(['Kop b'])
    expect((await stories())[0]?.count).toBe(2)
  })

  it('takes every item without a key as a story of its own, also with the same headline', async () => {
    const paper = await addPaper('een.test')

    await addItem(database, paper, 'a', { title: 'Zelfde kop' })
    await addItem(database, paper, 'b', { title: 'Zelfde kop' })

    expect(await titles()).toEqual(['Zelfde kop', 'Zelfde kop'])
  })
})

describe('the two groups', () => {
  beforeEach(async () => {
    await addItem(database, ids, 'gewoon', { publishedAt: new Date('2026-10-21T08:00:00Z') })
    await addItem(database, ids, 'verborgen', {
      hiddenAt: new Date('2026-10-22T08:00:00Z'),
      hiddenBy: userId,
      hiddenReason: 'Fout in het bericht',
      publishedAt: new Date('2026-10-20T08:00:00Z'),
    })
    await addItem(database, ids, 'twijfel', { publishedAt: new Date('2026-10-19T08:00:00Z'), relevance: 'doubtful' })
    await addItem(database, ids, 'elders', { publishedAt: new Date('2026-10-18T08:00:00Z'), relevance: 'irrelevant' })
    await addItem(database, ids, 'straks', { publishedAt: new Date('2026-11-02T12:00:01Z') })
    await addItem(database, ids, 'nu', { publishedAt: now })
  })

  it('puts only a story that is shown, relevant and published on the site, newest first', async () => {
    expect(await titles()).toEqual(['Kop nu', 'Kop gewoon'])
  })

  it('puts all the others off the site: hidden, doubtful, not about the club and still to come', async () => {
    expect(await titles('', offSite())).toEqual(['Kop straks', 'Kop verborgen', 'Kop twijfel', 'Kop elders'])
  })

  it('keeps to what editors hid when asked, and asks nothing of the group on the site', async () => {
    expect(await titles('', offSite(true))).toEqual(['Kop verborgen'])
    expect(await titles('', { editorsOnly: true, group: 'on-site' })).toEqual(['Kop nu', 'Kop gewoon'])
  })

  it('moves a story whose time has come to the group on the site', async () => {
    const later = new Date('2026-11-02T12:00:01Z')

    expect(await titles('', { now: later })).toEqual(['Kop straks', 'Kop nu', 'Kop gewoon'])
  })

  it('puts a story with one item on the site in that group alone, whatever its other items are', async () => {
    const paper = await addPaper('een.test')

    await addItem(database, paper, 'goed', { publishedAt: at('08:00'), threadKey: 'k' })
    await addItem(database, paper, 'weg', {
      hiddenAt: at('10:00'),
      publishedAt: at('09:00'),
      threadKey: 'k',
    })
    await addItem(database, paper, 'niet', { publishedAt: at('10:00'), relevance: 'irrelevant', threadKey: 'k' })

    const on = await titles()
    const off = await titles('', offSite())

    // The newest item that no editor hid is the one the pages show.
    expect(on).toContain('Kop niet')
    expect([...off, ...on].filter((title) => ['Kop goed', 'Kop niet', 'Kop weg'].includes(title))).toEqual(['Kop niet'])
  })

  it('counts the stories of a group, not the items', async () => {
    await addLiveBlog()

    expect(await countStories(database.db, '', { now })).toBe(3)
    expect(await countStories(database.db, '', { ...offSite(), now })).toBe(4)
    expect(await countStories(database.db, '', { ...offSite(true), now })).toBe(1)
  })
})

describe('what a line says', () => {
  it('gives the account that hid it, and no name for an account that has none', async () => {
    await addItem(database, ids, 'een', { hiddenAt: at('08:00'), hiddenBy: userId, hiddenReason: 'Fout' })
    await addItem(database, ids, 'twee', {
      hiddenAt: at('08:00'),
      hiddenReason: 'Fout',
      publishedAt: new Date('2026-10-01T07:00:00Z'),
    })

    expect((await stories(offSite())).map((story) => story.hiddenByName)).toEqual(['jelle@example.org', null])
  })

  it('gives the latest hide and the latest approval of the items', async () => {
    const { early, late, other } = await addLiveBlog()

    await database.db.update(items).set({ relevance: 'doubtful' })
    await approveItem(database.db, userId, early, at('10:00'))
    await approveItem(database.db, userId, late, at('11:00'))
    await hideItem(database.db, userId, other, 'Eerder', at('10:00'))
    await hideItem(database.db, userId, early, 'Later', at('11:30'))

    expect((await stories())[0]).toMatchObject({
      approvedAt: at('11:00'),
      approvedByName: 'jelle@example.org',
      hiddenAt: at('11:30'),
      hiddenReason: 'Later',
    })
  })

  it('takes the best judgement of the filter, and offers approval only for what it can change', async () => {
    const paper = await addPaper('een.test')

    await addItem(database, paper, 'a', { relevance: 'irrelevant', threadKey: 'k' })
    await addItem(database, paper, 'b', { relevance: 'doubtful', threadKey: 'k' })

    expect((await stories(offSite()))[0]).toMatchObject({ canApprove: true, relevance: 'doubtful', waiting: false })
  })

  it('waits for a relevant item of the future, and offers no approval that would do nothing', async () => {
    await addItem(database, ids, 'straks', { publishedAt: new Date('2026-11-03T08:00:00Z') })

    expect((await stories(offSite()))[0]).toMatchObject({ canApprove: false, onSite: false, waiting: true })
  })

  it('offers no approval while a story waits for its time, unless a doubtful item of it is published', async () => {
    const later = new Date('2026-11-03T08:00:00Z')

    await addItem(database, ids, 'straks', { publishedAt: later, threadKey: 'blog' })
    await addItem(database, ids, 'straks-twijfel', { publishedAt: later, relevance: 'doubtful', threadKey: 'blog' })

    expect((await stories(offSite()))[0]).toMatchObject({ canApprove: false, waiting: true })

    await addItem(database, ids, 'al-twijfel', { publishedAt: at('10:00'), relevance: 'doubtful', threadKey: 'blog' })

    expect((await stories(offSite()))[0]).toMatchObject({ canApprove: true, waiting: true })
  })

  it('lists each headline once, the newest first, with its sources and what it is', async () => {
    const { early, first } = await addLiveBlog()

    await addItem(database, first, 'eerste-0', {
      publishedAt: at('08:00'),
      relevance: 'irrelevant',
      threadKey: 'blog',
      title: 'Live: vooraf',
    })
    await addItem(database, first, 'eerste-9', {
      publishedAt: at('07:00'),
      relevance: 'doubtful',
      threadKey: 'blog',
      title: 'Live: opstelling',
    })
    await hideItem(database.db, userId, early, 'Fout')

    const [story] = await stories()

    expect(story?.versions).toEqual([
      {
        paywalled: false,
        publishedAt: at('11:00'),
        sources: ['eerste.test'],
        state: 'relevant',
        title: 'Live: eindstand',
        url: 'https://krant.test/eerste-2',
      },
      {
        // One copy of this headline is hidden, so the other gives the link and the time.
        paywalled: false,
        publishedAt: at('09:00'),
        sources: ['eerste.test', 'tweede.test'],
        state: 'relevant',
        title: 'Live: aftrap',
        url: 'https://krant.test/tweede-1',
      },
      expect.objectContaining({ state: 'irrelevant', title: 'Live: vooraf' }),
      expect.objectContaining({ state: 'doubtful', title: 'Live: opstelling' }),
    ])

    await database.db
      .update(items)
      .set({ hiddenAt: at('12:00') })
      .where(eq(items.id, early))

    expect((await stories())[0]?.versions.map((version) => version.state)).toContain('relevant')
  })

  it('says a headline is hidden when every copy of it is', async () => {
    const { early, other } = await addLiveBlog()

    await hideItem(database.db, userId, early, 'Fout')
    await hideItem(database.db, userId, other, 'Fout')

    expect((await stories())[0]?.versions.map((version) => [version.title, version.state])).toEqual([
      ['Live: eindstand', 'relevant'],
      ['Live: aftrap', 'hidden'],
    ])
  })
})

describe('the search', () => {
  beforeEach(async () => {
    await addItem(database, ids, 'a', { title: 'Heerenveen wint van Ajax', url: 'https://krant.test/sport/1' })
    await addItem(database, ids, 'b', { title: 'Bestuur kiest nieuwe voorzitter', url: 'https://krant.test/club/2' })
    await addItem(database, ids, 'c', { title: '100% zeker: uitslag', url: 'https://krant.test/sport/3_x' })
  })

  it('finds a part of the headline, in any case, and of the link', async () => {
    expect(await titles('wint van')).toEqual(['Heerenveen wint van Ajax'])
    expect(await titles('VOORZITTER')).toEqual(['Bestuur kiest nieuwe voorzitter'])
    expect(await titles('/club/')).toEqual(['Bestuur kiest nieuwe voorzitter'])
  })

  it('finds a story by the headline or link of any of its items, and gives it once', async () => {
    await addLiveBlog()

    expect(await titles('eindstand')).toEqual(['Live: aftrap'])
    expect(await titles('tweede-1')).toEqual(['Live: aftrap'])
    expect(await titles('Live')).toEqual(['Live: aftrap'])
    expect(await countStories(database.db, 'Live', { now })).toBe(1)
    // The whole story, not only the items that match.
    expect((await stories({}, 'eindstand'))[0]?.count).toBe(3)
  })

  it('finds a hidden story in the group off the site, so a request to remove it can be answered', async () => {
    await database.db.update(items).set({ hiddenAt: new Date() }).where(eq(items.key, 'b'))

    expect(await titles('voorzitter')).toEqual([])
    expect(await titles('voorzitter', offSite(true))).toEqual(['Bestuur kiest nieuwe voorzitter'])
  })

  it('takes % and _ as themselves and no pattern', async () => {
    expect(await titles('100%')).toEqual(['100% zeker: uitslag'])
    expect(await titles('%')).toEqual(['100% zeker: uitslag'])
    expect(await titles('_')).toEqual(['100% zeker: uitslag'])
    expect(await titles('a_x')).toEqual([])
    expect(await titles('|')).toEqual([])
  })

  it('takes a quote or a backslash as text, and does not break the query', async () => {
    expect(await titles("' OR '1'='1")).toEqual([])
    expect(await titles('\\')).toEqual([])
  })
})

describe('the pages of the list', () => {
  it('gives 50 stories a page, however many items they have, the newest line first', async () => {
    const paper = await addPaper('een.test')

    for (let number = 0; number < listLength + 5; number++) {
      for (const version of [0, 1]) {
        await addItem(database, paper, `v${number}-${version}`, {
          publishedAt: new Date(Date.UTC(2026, 9, 1, 0, number, version)),
          threadKey: `v${number}`,
          title: `Verhaal ${number}`,
        })
      }
    }

    const first = await titles()
    const second = await titles('', { offset: listLength })

    expect(listLength).toBe(50)
    expect(first).toHaveLength(50)
    expect(first[0]).toBe('Verhaal 54')
    expect(first.at(-1)).toBe('Verhaal 5')
    expect(second).toEqual(['Verhaal 4', 'Verhaal 3', 'Verhaal 2', 'Verhaal 1', 'Verhaal 0'])
    expect(await countStories(database.db, '', { now })).toBe(listLength + 5)
  })

  it('sorts a story on the time of the item its line shows, not on its newest item', async () => {
    await addLiveBlog()
    await addItem(database, ids, 'tussendoor', { publishedAt: at('10:30') })

    // The line of the live blog is of 09:00, though it has an item of 11:00.
    expect(await titles()).toEqual(['Kop tussendoor', 'Live: aftrap'])
  })
})

/** What the log has, per item, in the order of writing. */
const logged = async () =>
  (await database.db.select().from(auditLog).orderBy(asc(auditLog.id))).map((row) => [row.action, row.itemId])

const stored = () => database.db.select().from(items).orderBy(asc(items.id))

describe('the actions on a story', () => {
  it('finds the items of a story from the number of any of them', async () => {
    const { early, late, other } = await addLiveBlog()
    const alone = await addItem(database, ids, 'alleen')

    for (const id of [early, late, other]) {
      expect((await findStoryItems(database.db, id)).map((item) => item.id).toSorted((a, b) => a - b)).toEqual([
        early,
        late,
        other,
      ])
    }

    expect((await findStoryItems(database.db, alone)).map((item) => item.id)).toEqual([alone])
    expect(await findStoryItems(database.db, 99_999)).toEqual([])
  })

  it('hides every item, also those off the site, with one reason, account and time', async () => {
    const { early, first, late, other } = await addLiveBlog()
    const irrelevant = await addItem(database, first, 'ergens', { relevance: 'irrelevant', threadKey: 'blog' })
    const alone = await addItem(database, ids, 'alleen')

    expect(await onPages()).toBe(2)
    expect(await hideStory(database.db, userId, early, 'Dubbel bericht', now)).toBe('done')
    expect(await onPages()).toBe(1)
    expect((await stored()).map((item) => [item.id, item.hiddenAt, item.hiddenBy, item.hiddenReason])).toEqual(
      [early, late, other, irrelevant, alone].map((id) =>
        id === alone ? [id, null, null, null] : [id, now, userId, 'Dubbel bericht'],
      ),
    )
    expect(await logged()).toEqual([early, late, other, irrelevant].map((id) => ['item.hide', id]))
    expect(await titles('', offSite(true))).toEqual(['Live: eindstand'])
  })

  it('leaves no headline of the story for any paper, also not under the filter per source', async () => {
    const { early } = await addLiveBlog()

    await database.db.update(sources).set({ slug: 'een' }).where(eq(sources.name, 'eerste.test'))
    await database.db.update(sources).set({ slug: 'twee' }).where(eq(sources.name, 'tweede.test'))
    await hideStory(database.db, userId, early, 'Fout')

    expect(await onPages()).toBe(0)
    expect(await countArchiveItems(database.db, { sources: ['een', 'twee'], until: now })).toBe(0)
  })

  it('keeps the reason of an item that was hidden before', async () => {
    const { early, late, other } = await addLiveBlog()

    await hideItem(database.db, userId, late, 'Eerder', at('08:00'))
    await hideStory(database.db, userId, early, 'Later', now)

    expect((await stored()).map((item) => [item.id, item.hiddenReason])).toEqual([
      [early, 'Later'],
      [late, 'Eerder'],
      [other, 'Later'],
    ])
    expect(await logged()).toEqual([
      ['item.hide', late],
      ['item.hide', early],
      ['item.hide', other],
    ])
    expect(await hideStory(database.db, userId, other, 'Nog eens')).toBe('unchanged')
    expect(await logged()).toHaveLength(3)
  })

  it('shows every hidden item of a story again, and no other story', async () => {
    const { early, late, other } = await addLiveBlog()
    const alone = await addItem(database, ids, 'alleen', { hiddenAt: at('08:00'), hiddenReason: 'Fout' })

    await hideItem(database.db, userId, late, 'Eerder', at('08:00'))
    await hideStory(database.db, userId, early, 'Later', now)

    expect(await showStory(database.db, userId, other, now)).toBe('done')
    expect((await stored()).filter((item) => item.hiddenAt !== null).map((item) => item.id)).toEqual([alone])
    expect((await logged()).filter(([action]) => action === 'item.show')).toEqual([
      ['item.show', early],
      ['item.show', late],
      ['item.show', other],
    ])
    expect(await showStory(database.db, userId, early)).toBe('unchanged')
  })

  it('approves every item of a story that the filter keeps off, and takes every approval back', async () => {
    const { early, late, other } = await addLiveBlog()

    await database.db.update(items).set({ relevance: 'doubtful' })

    expect(await approveStory(database.db, userId, late, now)).toBe('done')
    expect((await stored()).map((item) => [item.approvedAt, item.approvedBy])).toEqual(
      Array.from({ length: 3 }, () => [now, userId]),
    )
    expect(await onPages()).toBe(1)
    expect(await unapproveStory(database.db, userId, other, now)).toBe('done')
    expect((await stored()).map((item) => item.approvedAt)).toEqual([null, null, null])
    expect(await logged()).toEqual(
      ['item.approve', 'item.unapprove'].flatMap((action) => [early, late, other].map((id) => [action, id])),
    )
  })

  it('says missing for a number that is no item, and writes nothing', async () => {
    await addLiveBlog()

    for (const change of [approveStory, showStory, unapproveStory]) {
      expect(await change(database.db, userId, 99_999)).toBe('missing')
    }

    expect(await hideStory(database.db, userId, 99_999, 'Fout')).toBe('missing')
    expect(await logged()).toEqual([])
  })

  it('changes nothing of a story when the log cannot be written', async () => {
    const { early } = await addLiveBlog()

    await expect(hideStory(database.db, 99_999, early, 'Fout')).rejects.toBeDefined()
    expect((await stored()).map((item) => item.hiddenAt)).toEqual([null, null, null])
  })
})

describe('a hidden story (#2147)', () => {
  const remembered = async () =>
    (await database.db.select().from(hiddenStories).orderBy(asc(hiddenStories.threadKey))).map((row) => [
      row.sourceId,
      row.threadKey,
      row.hiddenReason,
      row.hiddenBy,
      row.hiddenAt,
    ])

  const staysHidden = async () => (await stories(offSite())).map((story) => [story.title, story.staysHidden])

  it('is remembered, also with one item, and the list says so', async () => {
    const id = await addItem(database, ids, 'een', { publishedAt: at('10:00'), threadKey: 'een' })
    await addItem(database, ids, 'twee', { publishedAt: at('09:00'), threadKey: 'twee' })

    await hideStory(database.db, userId, id, 'Dubbel bericht', now)

    expect(await remembered()).toEqual([[ids.sourceId, 'een', 'Dubbel bericht', userId, now]])
    expect(await staysHidden()).toEqual([['Kop een', true]])
    expect((await stories()).map((story) => story.staysHidden)).toEqual([false])
  })

  it('remembers nothing for an item without a key, to which no item is added', async () => {
    const id = await addItem(database, ids, 'alleen')

    await hideStory(database.db, userId, id, 'Fout', now)

    expect(await remembered()).toEqual([])
    expect(await staysHidden()).toEqual([['Kop alleen', false]])
  })

  it('says nothing of the sort for a story that was hidden without being remembered', async () => {
    const id = await addItem(database, ids, 'een', { threadKey: 'een' })

    await hideItem(database.db, userId, id, 'Fout', now)

    expect(await staysHidden()).toEqual([['Kop een', false]])
  })

  it('is forgotten on Toon weer, whichever paper of the publisher it was remembered for', async () => {
    const { late, other, second } = await addLiveBlog()
    const alone = await addItem(database, second, 'ander', { threadKey: 'ander' })

    await hideStory(database.db, userId, other, 'Fout', now)
    await hideStory(database.db, userId, alone, 'Ook fout', now)

    // Remembered for the other paper of the story than the number that asks to show it.
    await database.db
      .update(hiddenStories)
      .set({ sourceId: second.sourceId })
      .where(eq(hiddenStories.threadKey, 'blog'))

    expect(await showStory(database.db, userId, late, now)).toBe('done')
    expect((await remembered()).map(([, threadKey]) => threadKey)).toEqual(['ander'])
  })

  it('keeps one row per story, with the latest hide, whichever paper it was hidden from', async () => {
    const { late, other } = await addLiveBlog()

    await hideStory(database.db, userId, late, 'Fout', now)
    await hideStory(database.db, userId, other, 'Toch dubbel', now)

    expect((await remembered()).map(([, threadKey, reason]) => [threadKey, reason])).toEqual([['blog', 'Toch dubbel']])
  })

  it('remembers the story of now when the import moves the item while Verberg waits', async () => {
    const id = await addItem(database, ids, 'een', { threadKey: 'een' })
    let locked: () => void
    const isLocked = new Promise<void>((resolve) => {
      locked = resolve
    })

    // An import that holds the story and then gives the item the key of another one.
    const meanwhile = database.db.transaction(async (transaction) => {
      await lockHiddenStories(transaction, ids.sourceId, ['een'])
      locked()
      await untilOneWaits(database.pool)
      await transaction.update(items).set({ threadKey: 'anders' }).where(eq(items.id, id))
    })

    await isLocked

    await expect(hideStory(database.db, userId, id, 'Fout', now)).resolves.toBe('done')
    await meanwhile

    expect((await remembered()).map(([, threadKey]) => threadKey)).toEqual(['anders'])
    expect(await onPages()).toBe(0)
  })

  it('writes nothing for a number that is no item', async () => {
    expect(await hideStory(database.db, userId, 99_999, 'Fout')).toBe('missing')
    expect(await remembered()).toEqual([])
  })

  it('waits for an import that is busy with the story, and then hides its new item too', async () => {
    const id = await addItem(database, ids, 'een', { threadKey: 'een' })
    const { done } = await startImport(ids)

    await expect(hideStory(database.db, userId, id, 'Fout', now)).resolves.toBe('done')
    await done

    expect(await onPages()).toBe(0)
    expect((await database.db.select().from(items)).map((item) => item.hiddenReason)).toEqual(['Fout', 'Fout'])
  })

  // With a publisher, whose sources must be looked up before the transaction of "Toon weer".
  it('waits for that import on Toon weer too, and then shows its new item', async () => {
    const paper = await addPaper('eerste.test')
    const id = await addItem(database, paper, 'een', { threadKey: 'een' })

    await hideStory(database.db, userId, id, 'Fout', now)

    const { done } = await startImport(paper, { hiddenAt: now, hiddenBy: userId, hiddenReason: 'Fout' })

    await expect(showStory(database.db, userId, id, now)).resolves.toBe('done')
    await done

    expect((await database.db.select().from(items)).map((item) => item.hiddenAt)).toEqual([null, null])
  })

  // Hidden before the database remembered stories, or with "Niet plaatsen": there is no row.
  it('waits for an import on Toon weer of a story without a row, before it locks an item', async () => {
    const paper = await addPaper('eerste.test')
    const version = (key: string) => addItem(database, paper, key, { threadKey: 'een' })
    const oldest = await version('een')

    // More than the import writes, so a deadlock would stop the import and not the editor,
    // whose action is tried again.
    for (let number = 0; number < 5; number += 1) {
      await version(`tussen-${number}`)
    }

    const newest = await version('twee')

    await database.db.update(items).set({ hiddenAt: now, hiddenBy: userId, hiddenReason: 'Fout' })

    let started: () => void
    const isStarted = new Promise<void>((resolve) => {
      started = resolve
    })
    // An import of a feed with the oldest and the newest version: the newest first.
    const seen = (transaction: Pick<TestDatabase['db'], 'update'>, id: number) =>
      transaction.update(items).set({ lastSeenAt: now }).where(eq(items.id, id))
    const done = database.db.transaction(async (transaction) => {
      await lockHiddenStories(transaction, paper.sourceId, ['een'])
      await seen(transaction, newest)
      started()
      await untilOneWaits(database.pool)
      await seen(transaction, oldest)
    })

    await isStarted

    await expect(Promise.all([showStory(database.db, userId, oldest, now), done])).resolves.toEqual(['done', undefined])
    expect((await stored()).map((item) => item.hiddenAt)).toEqual(Array.from({ length: 7 }, () => null))
  })
})

/**
 * An import that is busy with the story `een` of a paper: it locks the story, stores a second
 * item, with the hide it takes over, and holds on until another transaction waits for it.
 * Resolves once the item is stored, and `done` once the import is over.
 */
async function startImport(
  paper: Awaited<ReturnType<typeof addSource>>,
  hide: Partial<typeof items.$inferInsert> = {},
) {
  let stored: () => void
  const isStored = new Promise<void>((resolve) => {
    stored = resolve
  })

  const done = database.db.transaction(async (transaction) => {
    await lockHiddenStories(transaction, paper.sourceId, ['een'])
    await transaction.insert(items).values({
      ...paper,
      ...hide,
      key: 'twee',
      publishedAt: at('11:00'),
      threadKey: 'een',
      title: 'Kop twee',
      url: 'https://krant.test/twee',
    })
    stored()
    await untilOneWaits(database.pool)
  })

  await isStored

  return { done }
}

describe('a deadlock', () => {
  it('runs the whole story again, so every item is hidden', async () => {
    const { early, late, other } = await addLiveBlog()
    const [low, , high] = [early, late, other].toSorted((one, two) => one - two) as [number, number, number]
    const ballast: number[] = []

    for (let number = 0; number < 20; number += 1) {
      ballast.push(await addItem(database, ids, `ballast-${number}`))
    }

    let locked: () => void
    const isLocked = new Promise<void>((resolve) => {
      locked = resolve
    })
    const lock = (transaction: Pick<typeof database.db, 'select'>, id: number) =>
      transaction.select({ id: items.id }).from(items).where(eq(items.id, id)).for('update')

    // Another change holds the last item of the story, then asks for the first. It has changed
    // more rows, so the database ends the change of the story and not this one.
    const meanwhile = database.db.transaction(async (transaction) => {
      // One by one: a single query over them all may lock the whole table.
      for (const id of ballast) {
        await transaction.update(items).set({ paywalled: true }).where(eq(items.id, id))
      }

      await lock(transaction, high)
      locked()
      await untilOneWaits(database.pool)
      await lock(transaction, low)
    })

    await isLocked

    await expect(hideStory(database.db, userId, low, 'Fout', now)).resolves.toBe('done')
    await meanwhile
    expect(await titles('', offSite(true))).toHaveLength(1)
    expect((await findStoryItems(database.db, low)).every((item) => item.hiddenAt !== null)).toBe(true)
    expect(await database.db.select().from(auditLog)).toHaveLength(3)
  })
})
