import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { poolSettingsFor, readDatabaseEnv, readPoolEnv } from './env.ts'

const example = readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8')

describe('readDatabaseEnv', () => {
  it('accepts the DATABASE_URL in .env.example', () => {
    const url = /^DATABASE_URL=(.+)$/m.exec(example)?.[1]

    expect(url).toBeDefined()
    expect(readDatabaseEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url })
  })

  it('stops when DATABASE_URL is missing', () => {
    expect(() => readDatabaseEnv({})).toThrow('- DATABASE_URL is missing')
  })

  it('stops when DATABASE_URL is not a mysql URL', () => {
    expect(() => readDatabaseEnv({ DATABASE_URL: 'postgres://user:secret@localhost:5432/fansite' })).toThrow(
      /- DATABASE_URL: /,
    )
  })

  it('never repeats the value in the message', () => {
    expect(() => readDatabaseEnv({ DATABASE_URL: 'postgres://user:secret@localhost:5432/fansite' })).not.toThrow(
      /secret/,
    )
  })
})

describe('readPoolEnv', () => {
  const defaults = {
    DATABASE_ACQUIRE_TIMEOUT_MS: 10_000,
    DATABASE_CONNECT_TIMEOUT_MS: 3000,
    DATABASE_IDLE_TIMEOUT_MS: 30_000,
    DATABASE_IMPORTER_POOL_SIZE: 3,
    DATABASE_POOL_SIZE: 2,
    DATABASE_QUEUE_LIMIT: 1000,
  }

  it('has defaults that fit the 20 connections of the host', () => {
    expect(readPoolEnv({})).toEqual(defaults)
  })

  it('has in .env.example the values that are the defaults', () => {
    const fromExample = Object.fromEntries(
      [...example.matchAll(/^(DATABASE_(?:ACQUIRE|CONNECT|IDLE|IMPORTER|POOL|QUEUE)\w*)=(.+)$/gm)].map(
        ([, name, value]) => [name, value],
      ),
    )

    expect(Object.keys(fromExample).toSorted()).toEqual(Object.keys(defaults).toSorted())
    expect(readPoolEnv(fromExample)).toEqual(defaults)
  })

  it('reads a value that is set', () => {
    expect(readPoolEnv({ DATABASE_POOL_SIZE: '4', DATABASE_QUEUE_LIMIT: '0' })).toMatchObject({
      DATABASE_POOL_SIZE: 4,
      DATABASE_QUEUE_LIMIT: 0,
    })
  })

  it.each([
    ['DATABASE_POOL_SIZE', '0'],
    ['DATABASE_POOL_SIZE', 'veel'],
    ['DATABASE_POOL_SIZE', '2.5'],
    ['DATABASE_IMPORTER_POOL_SIZE', '1'],
    ['DATABASE_QUEUE_LIMIT', '-1'],
    ['DATABASE_ACQUIRE_TIMEOUT_MS', '-5'],
    ['DATABASE_CONNECT_TIMEOUT_MS', '0'],
    ['DATABASE_IDLE_TIMEOUT_MS', '10'],
  ])('stops on %s=%s, with one message that names it', (name, value) => {
    expect(() => readPoolEnv({ [name]: value })).toThrow(new RegExp(`- ${name}: `))
    expect(() => readPoolEnv({ [name]: value })).not.toThrow(`${name}=${value}`)
  })
})

describe('poolSettingsFor', () => {
  const env = readPoolEnv({})

  it('gives the site a small pool that fails fast', () => {
    expect(poolSettingsFor('site', env)).toEqual({
      acquireTimeoutMs: 10_000,
      connectionLimit: 2,
      connectTimeoutMs: 3000,
      idleTimeoutMs: 30_000,
      queueLimit: 1000,
    })
  })

  it.each([0, 500])('keeps a wait of %i ms that is set, for the site', (milliseconds) => {
    const set = readPoolEnv({ DATABASE_ACQUIRE_TIMEOUT_MS: String(milliseconds) })

    expect(poolSettingsFor('site', set).acquireTimeoutMs).toBe(milliseconds)
  })

  it('gives a command of the importer 3 connections, and lets it wait as long as it takes', () => {
    expect(poolSettingsFor('importer', env)).toEqual({
      acquireTimeoutMs: 0,
      connectionLimit: 3,
      connectTimeoutMs: 3000,
      idleTimeoutMs: 30_000,
      queueLimit: 0,
    })
  })

  it('gives the migrations at the start two connections, whatever the site has', () => {
    expect(poolSettingsFor('migration', readPoolEnv({ DATABASE_POOL_SIZE: '1' })).connectionLimit).toBe(2)
    expect(poolSettingsFor('migration', readPoolEnv({ DATABASE_POOL_SIZE: '6' })).connectionLimit).toBe(2)
  })
})
