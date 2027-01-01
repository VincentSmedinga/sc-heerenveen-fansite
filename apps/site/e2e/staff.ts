import { connect } from '@fansite/db/client'
import { seasonStaff, staffFunctions } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { and, eq } from 'drizzle-orm'

import { databaseEnv, loopback } from './articles'

/**
 * The number of a made-up member of the staff of this season, which it adds when it is not
 * there yet. Several workers may ask at once, so both inserts leave an existing row alone.
 */
export async function staffMemberId() {
  const { DATABASE_URL } = databaseEnv()

  if (!loopback.has(new URL(DATABASE_URL).hostname)) {
    throw new Error('The checks of the staff only write a database on this computer.')
  }

  const { close, db } = connect(DATABASE_URL)
  const singular = 'Proeftrainer'
  const season = seasonOf(new Date())

  try {
    await db
      .insert(staffFunctions)
      .values({ plural: 'Proeftrainers', position: 1, singular, source: 'redactie' })
      .onDuplicateKeyUpdate({ set: { singular } })
    const [role] = await db
      .select({ id: staffFunctions.id })
      .from(staffFunctions)
      .where(eq(staffFunctions.singular, singular))
    const member = { functionId: role!.id, name: 'Piet Proef', season, source: 'redactie' as const }

    await db
      .insert(seasonStaff)
      .values(member)
      .onDuplicateKeyUpdate({ set: { removed: false } })
    const [row] = await db
      .select({ id: seasonStaff.id })
      .from(seasonStaff)
      .where(and(eq(seasonStaff.season, season), eq(seasonStaff.functionId, member.functionId)))

    return row!.id
  } finally {
    await close()
  }
}
