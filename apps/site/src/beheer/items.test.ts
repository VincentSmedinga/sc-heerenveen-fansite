import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, auditLog, items } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createAccount } from './accounts'
import {
  approveItem,
  hideItem,
  parseEditorsOnly,
  parseGroup,
  parseItemId,
  parseReason,
  parseSearch,
  showItem,
  unapproveItem,
} from './items'
import { listStories, type StoryFilter } from './stories'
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
  await createAccount(database.db, 'jelle@example.org', 'author', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  ids = await addSource(database)
})

const titles = async (filter: StoryFilter = {}) =>
  (await listStories(database.db, '', filter)).map((story) => story.title)

const offSite: StoryFilter = { group: 'not-on-site' }

describe('hideItem', () => {
  it('hides the item with the time, the account and the reason, and writes one row in the log', async () => {
    const id = await addItem(database, ids, 'een')
    const now = new Date('2026-10-26T10:00:00Z')

    expect(await hideItem(database.db, userId, id, 'Fout in het bericht', now)).toBe('done')

    const [item] = await database.db.select().from(items).where(eq(items.id, id))

    expect(item).toMatchObject({ hiddenAt: now, hiddenBy: userId, hiddenReason: 'Fout in het bericht' })
    expect(await database.db.select().from(auditLog)).toEqual([
      {
        action: 'item.hide',
        createdAt: now,
        detail: null,
        id: expect.any(Number),
        itemId: id,
        reason: 'Fout in het bericht',
        userId,
      },
    ])
  })

  it('changes no other item', async () => {
    const id = await addItem(database, ids, 'een')

    await addItem(database, ids, 'twee')
    await hideItem(database.db, userId, id, 'Fout in het bericht')

    expect((await database.db.select().from(items).where(eq(items.key, 'twee')))[0]?.hiddenAt).toBeNull()
  })

  it('leaves an item that is hidden already as it is, with its first reason, and writes nothing', async () => {
    const id = await addItem(database, ids, 'een')

    await hideItem(database.db, userId, id, 'Eerste reden', new Date('2026-10-26T10:00:00Z'))

    expect(await hideItem(database.db, userId, id, 'Tweede reden', new Date('2026-10-26T11:00:00Z'))).toBe('unchanged')
    expect(await database.db.select().from(auditLog)).toHaveLength(1)
    expect((await database.db.select().from(items))[0]).toMatchObject({
      hiddenAt: new Date('2026-10-26T10:00:00Z'),
      hiddenReason: 'Eerste reden',
    })
  })

  it('says so for an item that does not exist, and writes nothing', async () => {
    expect(await hideItem(database.db, userId, 99_999, 'Fout in het bericht')).toBe('missing')
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('writes nothing and hides nothing when the account does not exist', async () => {
    const id = await addItem(database, ids, 'een')

    await expect(hideItem(database.db, 99_999, id, 'Fout in het bericht')).rejects.toBeDefined()
    expect((await database.db.select().from(items))[0]?.hiddenAt).toBeNull()
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('does not hide the item when the log refuses its row, so there is no change without a row', async () => {
    const id = await addItem(database, ids, 'een')

    // A reason of 301 characters passes the column of items only if it fits; both columns are
    // 300, so make the log refuse the row.
    await database.pool.query('ALTER TABLE audit_log MODIFY reason varchar(5)')

    try {
      await expect(hideItem(database.db, userId, id, 'Fout in het bericht')).rejects.toBeDefined()
      expect((await database.db.select().from(items))[0]?.hiddenAt).toBeNull()
    } finally {
      await database.pool.query('ALTER TABLE audit_log MODIFY reason varchar(300)')
    }
  })

  it('holds a reason of 300 characters', async () => {
    const id = await addItem(database, ids, 'een')

    expect(await hideItem(database.db, userId, id, 'x'.repeat(300))).toBe('done')
  })
})

describe('showItem', () => {
  it('shows the item again, clears who, when and why, and writes one row in the log without a reason', async () => {
    const id = await addItem(database, ids, 'een')

    await hideItem(database.db, userId, id, 'Fout in het bericht', new Date('2026-10-26T10:00:00Z'))

    const now = new Date('2026-10-26T12:00:00Z')

    expect(await showItem(database.db, userId, id, now)).toBe('done')
    expect((await database.db.select().from(items))[0]).toMatchObject({
      hiddenAt: null,
      hiddenBy: null,
      hiddenReason: null,
    })
    expect(await database.db.select().from(auditLog).orderBy(auditLog.id)).toMatchObject([
      { action: 'item.hide', reason: 'Fout in het bericht' },
      { action: 'item.show', createdAt: now, itemId: id, reason: null, userId },
    ])
  })

  it('writes nothing for an item that is shown already or does not exist', async () => {
    const id = await addItem(database, ids, 'een')

    expect(await showItem(database.db, userId, id)).toBe('unchanged')
    expect(await showItem(database.db, userId, 99_999)).toBe('missing')
    expect(await database.db.select().from(auditLog)).toEqual([])
  })
})

describe('parseItemId', () => {
  it.each([
    [1, 1],
    [42, 42],
    ['42', 42],
    [4_294_967_295, 4_294_967_295],
    ['4294967295', 4_294_967_295],
  ])('gives %j as %j', (value, expected) => {
    expect(parseItemId(value)).toBe(expected)
  })

  it.each([
    0,
    -1,
    1.5,
    4_294_967_296,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    '',
    '0',
    '-1',
    '1.5',
    '1e3',
    '0x10',
    '010',
    ' 1',
    '1 ',
    'abc',
    '99999999999',
    undefined,
    null,
    {},
    [1],
    ['1', '2'],
  ])('gives nothing for %j', (value) => {
    expect(parseItemId(value)).toBeUndefined()
  })
})

describe('parseReason', () => {
  it('gives the reason as one line, trimmed', () => {
    expect(parseReason('  Fout in het bericht ')).toEqual({ reason: 'Fout in het bericht' })
    expect(parseReason('Op verzoek\n van\tde   bron\u0000')).toEqual({ reason: 'Op verzoek van de bron' })
  })

  it.each([undefined, null, '', '   ', '\n\t', '\u0000', 42, {}, new File([], 'x')])(
    'says %j is no reason, and that is allowed',
    (value) => {
      expect(parseReason(value)).toEqual({ reason: undefined })
    },
  )

  it('allows 300 characters and refuses 301, counted as the column counts them', () => {
    expect(parseReason('x'.repeat(300))).toEqual({ reason: 'x'.repeat(300) })
    expect(parseReason('x'.repeat(301))).toEqual({ error: 'lang' })
    expect(parseReason('😀'.repeat(300))).toEqual({ reason: '😀'.repeat(300) })
    expect(parseReason('😀'.repeat(301))).toEqual({ error: 'lang' })
  })

  it('keeps markup as text: the page shows it escaped', () => {
    expect(parseReason('<script>alert(1)</script>')).toEqual({ reason: '<script>alert(1)</script>' })
  })
})

describe('parseSearch', () => {
  it('gives the text of one `q`, cleaned like a reason', () => {
    expect(parseSearch(' wint   van\n')).toBe('wint van')
  })

  it('cuts a text off at 100 characters', () => {
    expect(parseSearch('x'.repeat(150))).toBe('x'.repeat(100))
    expect([...parseSearch('😀'.repeat(150))]).toHaveLength(100)
  })

  it.each([undefined, '', '   ', ['a', 'b'], ['a']])('gives nothing for %j', (value) => {
    expect(parseSearch(value)).toBe('')
  })
})

describe('parseGroup', () => {
  it('gives the group off the site for niet-op-de-site only', () => {
    expect(parseGroup('niet-op-de-site')).toBe('not-on-site')
  })

  it.each([undefined, '', 'op-de-site', 'Niet-op-de-site', 'alles', ['niet-op-de-site'], ['x', 'niet-op-de-site']])(
    'falls back to the group on the site for %j',
    (value) => {
      expect(parseGroup(value)).toBe('on-site')
    },
  )
})

describe('parseEditorsOnly', () => {
  it('is on for 1 under the group off the site', () => {
    expect(parseEditorsOnly('1', 'not-on-site')).toBe(true)
  })

  it.each([undefined, '', '0', 'true', 'on', ['1']])('is off for %j', (value) => {
    expect(parseEditorsOnly(value, 'not-on-site')).toBe(false)
  })

  it('is off under the group on the site, where no hidden item can be', () => {
    expect(parseEditorsOnly('1', 'on-site')).toBe(false)
  })
})

describe('approveItem', () => {
  it('puts a doubtful item on the site with the time and the account, and writes one row in the log', async () => {
    const id = await addItem(database, ids, 'twijfel', { relevance: 'doubtful' })
    const approvedAt = new Date('2026-11-02T10:00:00Z')

    expect(await titles()).toEqual([])
    expect(await approveItem(database.db, userId, id, approvedAt)).toBe('done')
    expect(await titles()).toEqual(['Kop twijfel'])
    expect((await database.db.select().from(items).where(eq(items.id, id)))[0]).toMatchObject({
      approvedAt,
      approvedBy: userId,
      relevance: 'doubtful',
    })
    expect(await database.db.select().from(auditLog)).toEqual([
      {
        action: 'item.approve',
        createdAt: approvedAt,
        detail: null,
        id: expect.any(Number),
        itemId: id,
        reason: null,
        userId,
      },
    ])
  })

  it('does nothing for an item that is approved already, and keeps the first approval', async () => {
    const id = await addItem(database, ids, 'weg', { relevance: 'irrelevant' })

    await approveItem(database.db, userId, id, new Date('2026-11-02T10:00:00Z'))

    expect(await approveItem(database.db, userId, id, new Date('2026-11-02T11:00:00Z'))).toBe('unchanged')
    expect((await database.db.select().from(items))[0]?.approvedAt).toEqual(new Date('2026-11-02T10:00:00Z'))
    expect(await database.db.select().from(auditLog)).toHaveLength(1)
  })

  it('does nothing for an item the importer found relevant', async () => {
    const id = await addItem(database, ids, 'goed')

    expect(await approveItem(database.db, userId, id)).toBe('unchanged')
    expect((await database.db.select().from(items))[0]?.approvedAt).toBeNull()
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('says missing for an item that does not exist, and writes nothing', async () => {
    expect(await approveItem(database.db, userId, 99_999)).toBe('missing')
    expect(await database.db.select().from(auditLog)).toEqual([])
  })

  it('changes nothing when the log cannot be written', async () => {
    const id = await addItem(database, ids, 'twijfel', { relevance: 'doubtful' })

    await expect(approveItem(database.db, 99_999, id)).rejects.toBeDefined()
    expect((await database.db.select().from(items))[0]?.approvedAt).toBeNull()
  })

  it('keeps an approved item that is hidden off the site, and approved items out of the other group', async () => {
    const id = await addItem(database, ids, 'twijfel', { relevance: 'doubtful' })

    await approveItem(database.db, userId, id)
    await hideItem(database.db, userId, id, 'Fout in het bericht')

    expect(await titles()).toEqual([])
    expect(await titles(offSite)).toEqual(['Kop twijfel'])
  })
})

describe('unapproveItem', () => {
  it('takes the approval back, writes the log, and the item is what the filter said again', async () => {
    const id = await addItem(database, ids, 'twijfel', { relevance: 'doubtful' })

    await approveItem(database.db, userId, id, new Date('2026-11-02T10:00:00Z'))

    const withdrawn = new Date('2026-11-02T11:00:00Z')

    expect(await unapproveItem(database.db, userId, id, withdrawn)).toBe('done')
    expect(await titles()).toEqual([])
    expect((await database.db.select().from(items))[0]).toMatchObject({ approvedAt: null, approvedBy: null })
    expect(await database.db.select().from(auditLog).orderBy(auditLog.id)).toMatchObject([
      { action: 'item.approve' },
      { action: 'item.unapprove', createdAt: withdrawn, itemId: id, userId },
    ])
  })

  it('does nothing for an item that is not approved, or does not exist', async () => {
    const id = await addItem(database, ids, 'twijfel', { relevance: 'doubtful' })

    expect(await unapproveItem(database.db, userId, id)).toBe('unchanged')
    expect(await unapproveItem(database.db, userId, 99_999)).toBe('missing')
    expect(await database.db.select().from(auditLog)).toEqual([])
  })
})
