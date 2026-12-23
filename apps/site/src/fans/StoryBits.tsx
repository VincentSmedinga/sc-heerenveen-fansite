import { Card, Heading, Link, List, StoryQuote, Tag, Text } from '@fansite/design-system'

import type { OwnStory } from './stories'

import { noPlayerPageText, storyDay, storyStates } from './stories-form'
import { storyMatchMoment } from './story-match'
import { isAboutPlayerWithoutPage, storySubjectName } from './story-name'

// The parts of a story of a fan that the form, Mijn account and the page with the data share.

/**
 * The card "Je verhalen" on Mijn account and on the page with the data: each story with the way
 * it stands, the match or the player as a link to its form, where the fan changes or deletes
 * it, and the quote. A player without a page is plain text, with a link "Bekijken" beside it,
 * since the fan can only delete that story (issue 2420).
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
          {stories.map((story) => {
            const withoutPage = isAboutPlayerWithoutPage(story.subject)
            const name = storySubjectName(story.subject)

            return (
              <List.Item key={story.path}>
                <StoryState status={story.status} withoutPage={withoutPage} />
                <Text>
                  {withoutPage ? (
                    `${name} (speler)`
                  ) : (
                    <Link href={story.path}>
                      {name}
                      {story.subject.kind === 'player' ? (
                        ' (speler)'
                      ) : (
                        // The same clubs meet more often: the name says which match.
                        <Text
                          as="span"
                          className="hf-visually-hidden"
                        >{`, ${storyMatchMoment(story.subject.match)}`}</Text>
                      )}
                    </Link>
                  )}
                </Text>
                <Story submittedAt={story.submittedAt} text={story.text} />
                {withoutPage ? (
                  <>
                    <Text>{noPlayerPageText}</Text>
                    <Text>
                      <Link href={story.path}>
                        Bekijken
                        <Text as="span" className="hf-visually-hidden">{`: het verhaal over ${name}`}</Text>
                      </Link>
                    </Text>
                  </>
                ) : null}
              </List.Item>
            )
          })}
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

/**
 * How the story stands, as a label with words. An approved story about a player without a page
 * is not on the site, so it has no label (issue 2420).
 */
export function StoryState({ status, withoutPage }: { status: keyof typeof storyStates; withoutPage: boolean }) {
  if (withoutPage && status === 'approved') {
    return null
  }

  const { label, tone } = storyStates[status]

  return (
    <Text>
      <Tag tone={tone}>{label}</Tag>
    </Text>
  )
}
