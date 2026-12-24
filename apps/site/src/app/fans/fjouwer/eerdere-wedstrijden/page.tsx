import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Heading, Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { seasonsCredit } from '#src/all-seasons-credit'
import { PageLogIn } from '#src/app/fans/inloggen/PageLogIn'
import { getDatabase } from '#src/database'
import { fansPath, fjouwerEarlierPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { supporterFours } from '#src/fans/fjouwer-points'
import { SeasonPointsCard } from '#src/fans/GameCards'
import { logInPaths } from '#src/fans/log-in'
import { placeText } from '#src/fans/prediction-ranking'
import { currentSupporter } from '#src/fans/require-supporter'
import { pageAreas } from '#src/page-areas'

import { ownStanding } from '../own-points'
import { EarlierMatchesCard, RulesCard } from '../PointsCards'

const areas = pageAreas({ after: ['side'], back: true, main: ['earlier'] })

// Render on each request: the session is not known at build time, and the page is not indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => ({
  robots: { follow: false, index: false },
  title: 'Eerdere wedstrijden Fjouwer',
})

/**
 * The page "Eerdere wedstrijden" of Fjouwer (#2274): the matches before the last one of which
 * the supporter had a four, with what each player brought, and beside it the points and the
 * rules. The page is for a supporter; a visitor gets the way in. A blocked account goes to the
 * page that says so.
 */
export default async function EarlierMatchesPage() {
  const supporter = await currentSupporter()

  if (supporter !== undefined && supporter.disabledAt !== null) {
    redirect(logInPaths.blocked)
  }

  const now = new Date()
  const { db } = getDatabase()
  const [, ...before] = supporter === undefined ? [] : await supporterFours(db, supporter.id, now)
  const own = supporter === undefined ? undefined : (await ownStanding(seasonOf(now), supporter.id)).own

  return (
    <Page.Main areas={areas}>
      <BackLink href={`${fansPath}/fjouwer`}>Fjouwer</BackLink>
      <Page.Cell area="head">
        <Heading level={1}>Eerdere wedstrijden</Heading>
      </Page.Cell>
      <Page.Cell area="earlier">
        {supporter === undefined ? (
          <PageLogIn level={2} message="Log in om je eerdere wedstrijden te zien." returnTo={fjouwerEarlierPath} />
        ) : (
          <EarlierMatchesCard items={before} now={now} />
        )}
        {before.length > 0 ? await seasonsCredit({ seasons: 'games' }) : null}
      </Page.Cell>
      <Page.Section area="side" aria-label={supporter === undefined ? 'De spelregels' : 'Je punten en de spelregels'}>
        {supporter === undefined ? null : (
          <SeasonPointsCard
            game="fjouwer"
            place={own === undefined ? undefined : placeText(own.place)}
            points={own?.total ?? 0}
          />
        )}
        <RulesCard />
      </Page.Section>
    </Page.Main>
  )
}
