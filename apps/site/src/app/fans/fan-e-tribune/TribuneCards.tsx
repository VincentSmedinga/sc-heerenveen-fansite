import { Card, CardLink, DotLine, Heading, Link, List, StatisticsCard, StoryQuote, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { LatestStory, OwnStory } from '#src/fans/stories'
import type { StorySubject } from '#src/fans/story-subject'

import { tribunePath } from '#src/fans-paths'
import { noPlayerPageText, storyDay } from '#src/fans/stories-form'
import { storyMatchMoment } from '#src/fans/story-match'
import { isAboutPlayerWithoutPage, storySubjectName } from '#src/fans/story-name'
import { StoryState } from '#src/fans/StoryBits'

import { PageLogIn } from '../inloggen/PageLogIn'

// The cards of the page Fan ’e tribune (#2275). The page is the start of the stories of fans:
// what they are, the way in or the way to write, the stories of the fan and the newest ones.

/**
 * The card for a visitor without a login: what Fan ’e tribune is, and in it the way to log in.
 */
export function IntroCard() {
  return (
    <Card aria-labelledby="wat-is-tribune" game="tribune">
      <Heading id="wat-is-tribune" level={2}>
        Fan ’e tribune
      </Heading>
      <Text>
        Fans schrijven een kort verhaal bij een wedstrijd of een speler. Staat het op de site, dan lees je het daar.
      </Text>
      <PageLogIn level={3} message="Log in om te schrijven." returnTo={tribunePath} />
    </Card>
  )
}

/** "Nieuwste verhalen": the newest stories the editors approved, one card for each. */
export function LatestStories({ stories }: { stories: readonly LatestStory[] }) {
  return (
    <>
      <Heading id="nieuwste-verhalen" level={2}>
        Nieuwste verhalen
      </Heading>
      {stories.length === 0 ? (
        <Card as="div">
          <Text>Nog geen verhalen op de site.</Text>
        </Card>
      ) : (
        <List loose plain role="list">
          {stories.map((story) => (
            <List.Item key={story.id}>
              <Card as="div">
                <StoryQuote
                  source={<Source name={story.screenName} subject={story.subject} submittedAt={story.submittedAt} />}
                >
                  {story.text}
                </StoryQuote>
              </Card>
            </List.Item>
          ))}
        </List>
      )}
    </>
  )
}

/** "Je verhalen": a card for each story of the fan, with how it stands and how to change it. */
export function OwnStories({ stories }: { stories: readonly OwnStory[] }) {
  return (
    <>
      <Heading id="je-verhalen" level={2}>
        Je verhalen
      </Heading>
      {stories.length === 0 ? (
        <Card as="div">
          <Text>Je hebt nog geen verhaal geschreven. Dat kan bij een wedstrijd of een speler.</Text>
        </Card>
      ) : (
        <List loose plain role="list">
          {stories.map((story) => {
            const withoutPage = isAboutPlayerWithoutPage(story.subject)
            // Without a page the fan can only read and delete the story (issue 2420).
            const action = withoutPage ? 'Bekijken' : 'Wijzigen'

            return (
              <List.Item key={story.path}>
                <Card as="div">
                  <StoryQuote source={<Source name="Jij" subject={story.subject} submittedAt={story.submittedAt} />}>
                    {story.text}
                  </StoryQuote>
                  <StoryState status={story.status} withoutPage={withoutPage} />
                  {withoutPage ? <Text>{noPlayerPageText}</Text> : null}
                  <CardLink
                    aria-label={`${action}: het verhaal over ${storySubjectName(story.subject)}`}
                    href={story.path}
                  >
                    {action}
                  </CardLink>
                </Card>
              </List.Item>
            )
          })}
        </List>
      )}
    </>
  )
}

/** The card "In cijfers" beside the page, for a visitor without a login. */
export function StoryStatisticsCard({ figures }: { figures: { matches: number; players: number; stories: number } }) {
  const { matches, players, stories } = figures

  return (
    <StatisticsCard
      figures={[
        { figure: formatNumber(stories), label: stories === 1 ? 'verhaal van fans' : 'verhalen van fans' },
        {
          figure: formatNumber(matches),
          label: `${matches === 1 ? 'wedstrijd' : 'wedstrijden'} en ${formatNumber(players)} ${players === 1 ? 'speler' : 'spelers'} waar fans over schreven`,
        },
      ]}
      game="tribune"
    />
  )
}

/**
 * The card to start a story: about the newest match a fan can write about, or about a player.
 * A player has a page of his own with the way to write, so that is where the second link
 * goes: to the players. Both are links in the strip of the card. Without a match to write
 * about, only the second link shows.
 */
export function WriteCard({ matchPath, playersPath }: { matchPath: string | undefined; playersPath: string }) {
  return (
    <Card aria-labelledby="schrijf-verhaal" game="tribune">
      <Heading id="schrijf-verhaal" level={2}>
        Schrijf een verhaal
      </Heading>
      <Text>Waarover wil je schrijven?</Text>
      <Card.Strip>
        {matchPath === undefined ? null : <CardLink href={matchPath}>Over de laatste wedstrijd</CardLink>}
        <CardLink href={playersPath}>Over een speler</CardLink>
      </Card.Strip>
    </Card>
  )
}

/** The line under a story: who wrote it, what it is about and the day. */
function Source({ name, subject, submittedAt }: { name: string; subject: StorySubject; submittedAt: Date }) {
  return <DotLine parts={[name, <SubjectLink key="subject" subject={subject} />, storyDay(submittedAt)]} />
}

/** The subject of a story as a link to the page of the match or the player, when it has one. */
function SubjectLink({ subject }: { subject: StorySubject }) {
  if (subject.publicPath === undefined) {
    return storySubjectName(subject)
  }

  return (
    <Link href={subject.publicPath}>
      {storySubjectName(subject)}
      {subject.kind === 'match' ? (
        // The same clubs meet more often: the name says which match.
        <Text as="span" className="hf-visually-hidden">{`, ${storyMatchMoment(subject.match)}`}</Text>
      ) : null}
    </Link>
  )
}
