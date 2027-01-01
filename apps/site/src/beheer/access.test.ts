import type { TestDatabase } from '@fansite/db/test-database'

import { adminAccessPasses, adminSessions, adminUsers } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { removeEnded, startSession } from '../login/sessions'
import { newToken } from '../login/tokens'
import { hasAccess, isOpenPath } from './access'
import { createAccount, revokeAccount } from './accounts'
import { accessKind } from './admin-login'
import { handleLoginRequest } from './login'

const minute = 60 * 1000
const day = 24 * 60 * minute
const start = new Date('2027-01-01T10:00:00Z')
const after = (milliseconds: number) => new Date(start.getTime() + milliseconds)

let database: TestDatabase
let userId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'jelle@example.org', 'editor', '', start)
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
})

const newPass = () => startSession(database.db, accessKind, userId, start)
const lastSeen = async () => (await database.db.select().from(adminAccessPasses))[0]?.lastSeenAt

describe('the pass of acceptance', () => {
  it('lasts 30 days without a request and 180 days at most, and counts a request once an hour', () => {
    expect(accessKind.idleLifetime).toBe(30 * day)
    expect(accessKind.absoluteLifetime).toBe(180 * day)
    expect(accessKind.renewAfter).toBe(60 * minute)
    expect(accessKind.cookie).toEqual({ maxAge: 180 * 24 * 60 * 60, name: 'toegang', path: '/' })
  })

  it('works for its token, and not for one that was never made or was changed', async () => {
    const token = await newPass()
    const changed = `${token.startsWith('a') ? 'b' : 'a'}${token.slice(1)}`

    expect(await hasAccess(database.db, token, after(minute))).toBe(true)
    expect(await hasAccess(database.db, newToken(), after(minute))).toBe(false)
    expect(await hasAccess(database.db, changed, after(minute))).toBe(false)
    expect(await hasAccess(database.db, '', after(minute))).toBe(false)
  })

  it('is kept as a hash, apart from the sessions of the admin', async () => {
    const token = await newPass()
    const [row] = await database.db.select().from(adminAccessPasses)

    expect(row?.tokenHash).not.toBe(token)
    expect(await database.db.select().from(adminSessions)).toEqual([])
  })

  it('ends after 30 days without a request, and is removed', async () => {
    const token = await newPass()

    expect(await hasAccess(database.db, token, after(30 * day - minute))).toBe(true)

    const again = await newPass()

    expect(await hasAccess(database.db, again, after(30 * day))).toBe(false)
    expect(await database.db.select().from(adminAccessPasses)).toHaveLength(1)
  })

  it('stays as long as it is used, up to 180 days after it began', async () => {
    const token = await newPass()

    for (let days = 25; days < 180; days += 25) {
      expect(await hasAccess(database.db, token, after(days * day)), `day ${days}`).toBe(true)
    }

    expect(await hasAccess(database.db, token, after(180 * day - minute))).toBe(true)
    expect(await hasAccess(database.db, token, after(180 * day))).toBe(false)
  })

  it('writes the time it was last seen at most once an hour', async () => {
    const token = await newPass()

    await hasAccess(database.db, token, after(59 * minute))
    expect(await lastSeen()).toEqual(start)

    await hasAccess(database.db, token, after(60 * minute))
    expect(await lastSeen()).toEqual(after(60 * minute))
  })

  it('stops at the next request once the account is turned off', async () => {
    const token = await newPass()

    await revokeAccount(database.db, 'jelle@example.org', after(minute))

    expect(await hasAccess(database.db, token, after(2 * minute))).toBe(false)
  })

  it('is cleared away once ended when a login link is asked for, as the sessions are', async () => {
    await newPass()
    await handleLoginRequest(database.db, 'niemand@example.org', {
      defer: () => undefined,
      deliver: () => Promise.resolve(),
      now: () => after(31 * day),
      origin: 'https://acc.sc.heerenveen.org',
      wait: () => Promise.resolve(),
    })

    expect(await database.db.select().from(adminAccessPasses)).toEqual([])
  })

  it('stays while it has not ended', async () => {
    await newPass()
    await removeEnded(database.db, accessKind, after(29 * day))

    expect(await database.db.select().from(adminAccessPasses)).toHaveLength(1)
  })
})

describe('isOpenPath', () => {
  it('opens the build and the login, and nothing that only begins like them', () => {
    expect(isOpenPath('/_next/static/media/font.woff2')).toBe(true)
    expect(isOpenPath('/beheer/inloggen')).toBe(true)
    expect(isOpenPath('/beheer/inloggenx')).toBe(false)
    expect(isOpenPath('/beheer')).toBe(false)
    expect(isOpenPath('/')).toBe(false)
  })
})
