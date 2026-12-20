import { Card, CardLink, Heading, Link, List, Text } from '@fansite/design-system'

import type { PublicStory } from './fans/stories'

import { allStoriesPath, storyPath } from './fans/stories-form'
import { Story } from './fans/StoryBits'
import { removeQuoteHref } from './MatchQuotesCard'

// The card "Van de tribune" on the page of a match (#2232): the three newest stories of fans
// that the editors approved, the way to the page with all of them and to the form, and the way
// to have a story taken away.

/** How many stories the card shows at most. */
export const storiesOnCard = 3

/**
 * The card for a match, named by the season and the slug of its address. `stories` holds every
 * story that may show, the newest first: the card takes the first three and counts them all.
 */
export function MatchStoriesCard({
  season,
  slug,
  stories,
}: {
  season: string
  slug: string
  stories: readonly PublicStory[]
}) {
  const write = storyPath(season, slug)

  return (
    <Card aria-labelledby="tribune" surface="soft">
      <Heading anchor id="tribune" level={2}>
        Van de tribune
      </Heading>
      {stories.length === 0 ? (
        <>
          <Text>Nog geen verhalen bij deze wedstrijd.</Text>
          <CardLink href={write}>Schrijf het eerste</CardLink>
        </>
      ) : (
        <>
          <List loose plain role="list">
            {stories.slice(0, storiesOnCard).map((story) => (
              <List.Item key={story.id}>
                <Story screenName={story.screenName} submittedAt={story.submittedAt} text={story.text} />
              </List.Item>
            ))}
          </List>
          {stories.length > storiesOnCard ? (
            <CardLink href={allStoriesPath(season, slug)}>{`Alle ${stories.length} verhalen`}</CardLink>
          ) : null}
          <CardLink href={write}>Schrijf zelf een verhaal</CardLink>
          <RemoveStoryLine />
        </>
      )}
    </Card>
  )
}

/** The way to have a story taken away: the contact form with that subject chosen. */
export function RemoveStoryLine() {
  return (
    <Text appearance="meta">
      Wil je een verhaal laten weghalen? <Link href={removeQuoteHref}>Laat het ons weten</Link>.
    </Text>
  )
}
