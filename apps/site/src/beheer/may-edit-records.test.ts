import { beforeEach, describe, expect, it, vi } from 'vitest'

import { mayEditRecords } from './may-edit-records'

const { findSession, sessionToken } = vi.hoisted(() => ({ findSession: vi.fn(), sessionToken: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('./require-role', () => ({ sessionToken }))
vi.mock('./sessions', () => ({ findSession }))

beforeEach(() => {
  sessionToken.mockReset().mockResolvedValue('token')
  findSession.mockReset()
})

describe('who may open the record of a match', () => {
  it.each([
    ['owner', true],
    ['editor', true],
    ['author', false],
  ])('answers for the role %s', async (role, may) => {
    findSession.mockResolvedValue({ role })

    expect(await mayEditRecords()).toBe(may)
  })

  it('is nobody without a token or without a session', async () => {
    expect(await mayEditRecords()).toBe(false)

    sessionToken.mockResolvedValue(undefined)
    findSession.mockResolvedValue({ role: 'owner' })

    expect(await mayEditRecords()).toBe(false)
  })
})
