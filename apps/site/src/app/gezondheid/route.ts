import { getDatabase } from '#src/database'
import { siteEnvironment } from '#src/env'
import { healthyText, isHealthy } from '#src/health'
import { migrationsFolder } from '#src/instrumentation-node'

export const dynamic = 'force-dynamic'

// What the check after a deploy of acceptance reads, outside its gate (#302): it says only
// whether the app answers and its database is migrated and holds the real sources. It is for
// acceptance only; elsewhere there is no such page.
export async function GET() {
  if (siteEnvironment() !== 'acceptance') {
    return new Response(null, { status: 404 })
  }

  let healthy = false

  try {
    healthy = await isHealthy(getDatabase().db, migrationsFolder())
  } catch (error) {
    // The name only: the message of a failed query can quote its values.
    console.error(`Could not check the health (${error instanceof Error ? error.name : 'unknown error'}).`)
  }

  return new Response(healthy ? healthyText : 'Niet in orde.', {
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
    status: healthy ? 200 : 503,
  })
}
