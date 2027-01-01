// Temporary, never committed: made-up data and screenshots of the start of the admin.
import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'
import { adminSessions, adminUsers, importAlerts, siteStatus } from '@fansite/db/schema'
import { saveMeasurement } from '@fansite/db/site-status'
import { chromium } from '@playwright/test'
import { eq } from 'drizzle-orm'

import { hashOf, newToken } from '../src/login/tokens.ts'

const base = process.argv[2]!
const out = process.argv[3]!
const { db, pool } = connect(readDatabaseEnv().DATABASE_URL)
const now = new Date()
const token = newToken()

await db.delete(adminUsers).where(eq(adminUsers.email, 'shots@example.test'))
const [user] = await db.insert(adminUsers).values({ email: 'shots@example.test', firstName: 'Eigenaar', role: 'owner' })
await db.insert(adminSessions).values({
  createdAt: now,
  lastSeenAt: now,
  tokenHash: hashOf(token),
  userId: user.insertId,
})
await db.delete(siteStatus)
await db.delete(importAlerts)
await db.insert(importAlerts).values({
  failingSince: new Date(now.getTime() - 86_400_000),
  failuresInARow: 3,
  lastError: 'HTTP 503',
  subject: 'squad:2026/27',
})
const gb = 1024 ** 3
await saveMeasurement(db, 'memory', { limit: 3 * gb, used: 0.4 * gb }, now)
await saveMeasurement(db, 'storage', { limit: 50 * gb, used: 43 * gb }, now)
await saveMeasurement(db, 'backup', { dumps: [{ bytes: 12_000_000, takenAt: now.toISOString() }] }, now)

const browser = await chromium.launch()

for (const [width, height, zoom, name] of [
  [390, 1200, 1, 'beheer-390'],
  [900, 900, 1, 'beheer-900'],
  [320, 1400, 1, 'check-320'],
  [320, 2400, 2, 'check-320-200'],
] as const) {
  const context = await browser.newContext({ viewport: { height, width } })

  await context.addCookies([{ name: 'beheer-sessie', url: base, value: token }])

  const page = await context.newPage()

  await page.goto(`${base}/beheer`, { waitUntil: 'networkidle' })

  if (zoom === 2) await page.addStyleTag({ content: 'html { font-size: 200% }' })

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  console.log(name, page.url(), 'overflow', overflow)
  if (zoom === 2)
    await page.locator('section[aria-labelledby=site-kop]').screenshot({ path: `${out}/check-site-200.png` })
  await page.screenshot({ path: `${out}/${name}.png` })
  await context.close()
}

await browser.close()
await db.delete(adminSessions).where(eq(adminSessions.userId, user.insertId))
await db.delete(adminUsers).where(eq(adminUsers.id, user.insertId))
await db.delete(siteStatus)
await db.delete(importAlerts)
await pool.end()
