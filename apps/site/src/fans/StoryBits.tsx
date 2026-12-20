import { Card, Heading, Link, List, StoryQuote, Tag, Text } from '@fansite/design-system'

import type { OwnStory } from './stories'

import { storyDay, storyStates } from './stories-form'
import { storyMatchMoment } from './story-match'
import { storySubjectName } from './story-name'

// The parts of a story of a fan that the form, Mijn account and the page with the data share.

/**
 * The card "Je verhalen" on Mijn account and on the page with the data: each story with the way
 * it stands, the match or the player as a link to its form, where the fan changes or deletes
 * it, and the quote.
 */
export function StoriesCard({ stories }: { stories: readonly OwnStory[] }) {
  return (
    <Card aria-labelledby="verhalen">
      <Heading id="verhalen" level={2}>
        Je verhalen
      </Heading>
      {stories.length === 0 ? (
        <Text>Je hebt nog geen verhaal geschreven. Dat kan bij een wedstrijd of een speler.</Text>
      ) : (
        <List loose plain role="list">
          {stories.map((story) => (
            <List.Item key={story.path}>
              <StoryState status={story.status} />
              <Text>
                <Link href={story.path}>
                  {storySubjectName(story.subject)}
                  {story.subject.kind === 'player' ? (
                    ' (speler)'
                  ) : (
                    // The same clubs meet more often: the name says which match.
                    <Text as="span" className="hf-visually-hidden">{`, ${storyMatchMoment(story.subject.match)}`}</Text>
                  )}
                </Link>
              </Text>
              <Story submittedAt={story.submittedAt} text={story.text} />
            </List.Item>
          ))}
        </List>
      )}
    </Card>
  )
}

/** The story as a quote, with the screen name, when it is given, and the day. */
export function Story({ screenName, submittedAt, text }: { screenName?: string; submittedAt: Date; text: string }) {
  const day = storyDay(submittedAt)

  return <StoryQuote source={screenName === undefined ? day : `${screenName} · ${day}`}>{text}</StoryQuote>
}

/** How the story stands, as a label with words. */
export function StoryState({ status }: { status: keyof typeof storyStates }) {
  const { label, tone } = storyStates[status]

  return (
    <Text>
      <Tag tone={tone}>{label}</Tag>
    </Text>
  )
}
