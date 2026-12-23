import { Card, CardLink, Heading, Link, List, Text } from '@fansite/design-system'

import type { PublicStory } from './fans/stories'

import { allPlayerStoriesPath, allStoriesPath, playerStoryPath, storyPath } from './fans/stories-form'
import { Story } from './fans/StoryBits'
import { removeQuoteHref } from './MatchQuotesCard'

// The card "Fan ’e tribune" on the page of a match (#2232) and of a player (#2233): the three
// newest stories of fans that the editors approved, the way to the page with all of them and to
// the form, and the way to have a story taken away.

/** How many stories the card shows at most. */
export const storiesOnCard = 3

/** What the card is at: a match, by the season and the slug of its address, or a player. */
export type TribunePlace = { player: string } | { season: string; slug: string }

/** The way to have a story taken away: the contact form with that subject chosen. */
export function RemoveStoryLine() {
  return (
    <Text appearance="meta">
      Wil je een verhaal laten weghalen? <Link href={removeQuoteHref}>Laat het ons weten</Link>.
    </Text>
  )
}

/**
 * The card for a match or a player. `stories` holds every story that may show, the newest
 * first: the card takes the first three and counts them all.
 */
export function TribuneCard({
  across = false,
  place,
  stories,
}: {
  /** The stories side by side, where the card is as wide as the page. */
  across?: boolean
  place: TribunePlace
  stories: readonly PublicStory[]
}) {
  const player = 'player' in place
  const write = player ? playerStoryPath(place.player) : storyPath(place.season, place.slug)
  const all = player ? allPlayerStoriesPath(place.player) : allStoriesPath(place.season, place.slug)

  return (
    <Card aria-labelledby="tribune" surface="soft">
      <Heading anchor id="tribune" level={2}>
        Fan ’e tribune
      </Heading>
      {stories.length === 0 ? (
        <>
          <Text>{`Nog geen verhalen bij deze ${player ? 'speler' : 'wedstrijd'}.`}</Text>
          <CardLink href={write}>Schrijf het eerste</CardLink>
        </>
      ) : (
        <>
          <List across={across} loose plain role="list">
            {stories.slice(0, storiesOnCard).map((story) => (
              <List.Item key={story.id}>
                <Story screenName={story.screenName} submittedAt={story.submittedAt} text={story.text} />
              </List.Item>
            ))}
          </List>
          {stories.length > storiesOnCard ? <CardLink href={all}>{`Alle ${stories.length} verhalen`}</CardLink> : null}
          <CardLink href={write}>Schrijf zelf een verhaal</CardLink>
          <RemoveStoryLine />
        </>
      )}
    </Card>
  )
}
