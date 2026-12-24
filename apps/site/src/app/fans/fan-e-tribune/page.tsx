import type { Metadata } from 'next'

import { Page, Text } from '@fansite/design-system'

import type { StorySubject } from '#src/fans/story-subject'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { fansPath, storyRulesPath, tribunePath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { RulesCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide } from '#src/fans/GameLayout'
import { currentSupporter } from '#src/fans/require-supporter'
import { latestStoryMatchPath, listLatestStories, listStories, storyFigures } from '#src/fans/stories'
import { pageMetadata } from '#src/metadata'
import { playersPath } from '#src/season-page'

import { IntroCard, LatestStories, OwnStories, StoryStatisticsCard, WriteCard } from './TribuneCards'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know,
// and the page shows the stories of the fan who is logged in.
export const dynamic = 'force-dynamic'

export const generateMetadata = async (): Promise<Metadata> => {
  const metadata = pageMetadata(tribunePath, 'Fan ’e tribune')

  // A visitor, such as a search engine, gets the page that is the same for everyone. What a
  // fan sees, with the stories of the fan, is personal.
  return (await currentSupporter()) === undefined ? metadata : { ...metadata, robots: { follow: false, index: false } }
}

/** How many of the newest stories the page shows. */
const latestCount = 3

const loggedOutAreas = gameAreas(['intro', 'latest'])
const loggedInAreas = gameAreas(['write', 'own', 'latest'])
// A blocked account may read and delete what it wrote, but writes nothing new.
const blockedAreas = gameAreas(['own', 'latest'])

const rules = (
  <RulesCard game="tribune" href={storyRulesPath}>
    <Text>
      Schrijf kort over een wedstrijd of een speler. De redactie leest je verhaal eerst. Je schermnaam staat erbij.
      Schrijf niets over het privéleven van iemand.
    </Text>
  </RulesCard>
)

/**
 * The page of Fan ’e tribune (#2275): the stories of fans at a match or a player. A visitor
 * reads what it is, can log in and reads the newest stories. A fan who is logged in can start a
 * story and finds "Je verhalen" here, one card for each story, and then the newest stories of
 * everybody. The stories that are shown are the same for everybody and name only the screen
 * name.
 */
export default async function TribunePage() {
  const supporter = await currentSupporter()
  const { db } = getDatabase()
  const latest = await listLatestStories(db, latestCount)

  if (supporter === undefined) {
    const figures = await storyFigures(db)

    return (
      <Page.Main areas={loggedOutAreas}>
        <BackLink href={fansPath}>Fans</BackLink>
        <GameHead intro="Wat fans zien en vinden bij een wedstrijd of een speler." title="Fan ’e tribune" />
        <Page.Cell area="intro">
          <IntroCard />
        </Page.Cell>
        <Page.Cell area="latest">
          <LatestStories stories={latest} />
          {await matchCredit(latest)}
        </Page.Cell>
        <GameSide
          cards={{ rules, statistics: <StoryStatisticsCard figures={figures} /> }}
          label="De cijfers en de spelregels"
          loggedIn={false}
        />
      </Page.Main>
    )
  }

  const blocked = supporter.disabledAt !== null
  const own = await listStories(db, supporter.id)
  const matchPath = blocked ? undefined : await latestStoryMatchPath(db)

  return (
    <Page.Main areas={blocked ? blockedAreas : loggedInAreas}>
      <BackLink href={fansPath}>Fans</BackLink>
      <GameHead intro="Wat fans zien en vinden bij een wedstrijd of een speler." title="Fan ’e tribune" />
      {blocked ? null : (
        <Page.Cell area="write">
          <WriteCard matchPath={matchPath} playersPath={playersPath} />
        </Page.Cell>
      )}
      <Page.Cell area="own">
        <OwnStories stories={own} />
      </Page.Cell>
      <Page.Cell area="latest">
        <LatestStories stories={latest} />
        {await matchCredit([...own, ...latest])}
      </Page.Cell>
      <GameSide cards={{ rules }} label="De spelregels" loggedIn />
    </Page.Main>
  )
}

/** The fold "Bronnen" for the matches of the stories, or nothing when none is about a match. */
async function matchCredit(stories: readonly { subject: StorySubject }[]) {
  const seasons = stories.flatMap(({ subject }) => (subject.kind === 'match' ? [subject.match.season] : []))

  return seasons.length === 0 ? null : seasonsCredit({ seasons, squadSeasons: [] })
}
