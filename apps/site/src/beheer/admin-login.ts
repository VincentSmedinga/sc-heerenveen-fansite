import { adminAccessPasses, adminLoginAttempts, adminLoginLinks, adminSessions, adminUsers } from '@fansite/db/schema'

import type { AccountKind } from '../login/account-kind'

const minute = 60 * 1000

/** A session ends this long after it began, however often it was used. */
const absoluteLifetime = 14 * 24 * 60 * minute

/** The settings of the admin for the shared code of the login (`src/login`). */
export const adminKind = {
  absoluteLifetime,
  codeAttempts: 5,
  codeFailuresEndLink: false,
  // It lasts as long as a session can, but the server decides: a session that has ended or been
  // revoked doesn't work, whatever the browser still holds. The browser sends it only under
  // /beheer, never to a page of the site. The only other cookie is that of supporters, under
  // /fans.
  cookie: { maxAge: absoluteLifetime / 1000, name: 'beheer-sessie', path: '/beheer' },
  idleLifetime: 9 * 24 * 60 * minute,
  limits: { perAddress: 5, perSite: 30, windowMilliseconds: 15 * minute },
  linkLifetime: 15 * minute,
  minimumAnswerMilliseconds: 400,
  renewAfter: 0,
  tables: { attempts: adminLoginAttempts, links: adminLoginLinks, sessions: adminSessions, users: adminUsers },
  turnedOffLogsIn: false,
} as const satisfies AccountKind

const day = 24 * 60 * minute
const accessLifetime = 180 * day

/**
 * The pass for the whole site on acceptance (#302). It is a session of an account of the admin
 * that only lets its holder read, so it lasts much longer than a session of the admin: 30 days
 * without a request, and 180 days at most. It counts a request at most once an hour. The limits
 * and the links are those of the admin; only the sessions are kept apart.
 */
export const accessKind = {
  ...adminKind,
  absoluteLifetime: accessLifetime,
  cookie: { maxAge: accessLifetime / 1000, name: 'toegang', path: '/' },
  idleLifetime: 30 * day,
  renewAfter: 60 * minute,
  tables: { ...adminKind.tables, sessions: adminAccessPasses },
} as const satisfies AccountKind
