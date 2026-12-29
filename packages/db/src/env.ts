import { parseEnv } from '@fansite/shared/env'
import * as z from 'zod'

/**
 * The variables the database needs. An app that connects adds these to its own schema for
 * `parseEnv`.
 */
export const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^mysql$/ }),
})

/**
 * The settings of the connection pool (#2365). The host allows a limited number of connections
 * per database user, so the defaults are small; `docs/acceptatieomgeving.md` has the sum.
 */
export const poolEnvSchema = z.object({
  /** How long a query waits for a free connection before it fails; 0 waits for ever. */
  DATABASE_ACQUIRE_TIMEOUT_MS: z.coerce.number().int().min(0).max(600_000).default(10_000),
  /** How long a new connection may take to open. */
  DATABASE_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(100).max(600_000).default(3000),
  /** How long a connection may do nothing before it is closed. */
  DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(3_600_000).default(30_000),
  /** How many connections an importer command may open. */
  DATABASE_IMPORTER_POOL_SIZE: z.coerce.number().int().min(2).max(20).default(3),
  /** How many connections the site opens in each app process. */
  DATABASE_POOL_SIZE: z.coerce.number().int().min(1).max(20).default(2),
  /** How many queries may wait for a free connection; the next fails at once. 0 is no limit. */
  DATABASE_QUEUE_LIMIT: z.coerce.number().int().min(0).max(1000).default(1000),
})

export type PoolEnv = z.output<typeof poolEnvSchema>

/** What `connect` needs to size and guard a pool; see `connect` for what each one does. */
export type PoolSettings = {
  acquireTimeoutMs: number
  connectionLimit: number
  connectTimeoutMs: number
  idleTimeoutMs: number
  queueLimit: number
}

/** The migrations at start-up hold the lock on one connection and run on another. */
export const migrationPoolSize = 2

/**
 * The pool settings for the site (`site`), for one importer command (`importer`) and for the
 * migrations when the site starts (`migration`, two connections at most). The importer is in
 * the background, so it waits for a connection for as long as it takes and has no limit on the
 * queue: only a page needs to fail fast.
 */
export function poolSettingsFor(role: 'importer' | 'migration' | 'site', env: PoolEnv): PoolSettings {
  const shared = { connectTimeoutMs: env.DATABASE_CONNECT_TIMEOUT_MS, idleTimeoutMs: env.DATABASE_IDLE_TIMEOUT_MS }

  if (role === 'importer') {
    return { ...shared, acquireTimeoutMs: 0, connectionLimit: env.DATABASE_IMPORTER_POOL_SIZE, queueLimit: 0 }
  }

  return {
    ...shared,
    acquireTimeoutMs: env.DATABASE_ACQUIRE_TIMEOUT_MS,
    connectionLimit: role === 'migration' ? migrationPoolSize : env.DATABASE_POOL_SIZE,
    queueLimit: env.DATABASE_QUEUE_LIMIT,
  }
}

/**
 * Reads the variables for the database and checks them, so a missing or invalid `DATABASE_URL`
 * stops with one message.
 */
export function readDatabaseEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(databaseEnvSchema, source)
}

/** Reads the pool settings and checks them, so an invalid value stops with one message. */
export function readPoolEnv(source: Record<string, string | undefined> = process.env) {
  return parseEnv(poolEnvSchema, source)
}
