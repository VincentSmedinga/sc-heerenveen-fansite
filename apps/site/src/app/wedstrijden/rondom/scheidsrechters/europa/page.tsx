import type { Metadata } from 'next'

import { europeanRefereesOf } from '#src/european-referees'
import { EuropeanRefereesList } from '#src/EuropeanRefereesCard'
import { ListPage } from '#src/ListPage'
import { sourceOf } from '#src/match-sources'
import { europeanRefereesCard } from '#src/matchShortcuts'
import { OpponentsCredit } from '#src/OpponentViews'
import { readReportHrefs } from '#src/player-goal-data'
import { aroundPath, europeRefereesPath } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { loadAllSeasons, themeAllSeasonsMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllMatches caches the data
// itself.
export const dynamic = 'force-dynamic'

const title = 'Scheidsrechters in Europa sinds 1990/91'

export const generateMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(europeRefereesPath, title)

/**
 * Scheidsrechters in Europa sinds 1990/91, `/wedstrijden/rondom/scheidsrechters/europa`
 * (#2243): every referee of our European matches, the one who had us last first, as the card
 * on Rondom shows the top of. It has no choice of competition and does not read
 * `?competitie=`. It works without JavaScript; the matches are then all open.
 */
export default async function EuropeanRefereesPage() {
  const loaded = await loadAllSeasons(europeRefereesPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={europeRefereesPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const europe = europeanRefereesOf(matches, 'all')
  const reportHrefs = await readReportHrefs(
    europeRefereesPath,
    {},
    europe.referees.flatMap((referee) => referee.matches.map((match) => ({ match }))),
  )

  return (
    <ListPage
      address={europeRefereesPath}
      back={{ anchor: europeanRefereesCard.id, label: 'Rondom', path: allSeasonsAddress(aroundPath) }}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      title={title}
    >
      <EuropeanRefereesList {...europe} reportHrefs={reportHrefs} />
    </ListPage>
  )
}
