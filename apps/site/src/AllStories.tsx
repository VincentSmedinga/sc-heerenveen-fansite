import type { ReactNode } from 'react'

import { Card, CardColumns, CardLink, Heading, Link, Page, Text } from '@fansite/design-system'

import type { PublicStory } from './fans/stories'

import { FailedPartNotice } from './FailedPartNotice'
import { Story } from './fans/StoryBits'
import { pageAreas } from './page-areas'
import { RemoveStoryLine } from './TribuneCard'

// The page with every story of fans at one match (#2232) or player (#2233), newest first,
// without pages.

export function AllStoriesPage({
  back,
  credit,
  line,
  nothing,
  stories,
  write,
}: {
  /** The way back to the page of the match or the player, when there is one. */
  back: undefined | { href: string; label: string }
  /** The fold "Bronnen", for a line with data of Wikipedia, at the end of the page. */
  credit?: ReactNode
  /** The match or the name of the player, under the heading. */
  line: ReactNode
  /** What the page says without stories. */
  nothing: string
  /** The stories, or undefined when they could not be read. */
  stories: readonly PublicStory[] | undefined
  /** The address of the form. */
  write: string
}) {
  const main = stories === undefined ? ['stories'] : ['stories', 'write']

  return (
    <Page.Main areas={pageAreas({ main: credit ? [...main, 'source'] : main })}>
      <Page.Cell area="head">
        {back === undefined ? null : (
          <Text>
            <Link href={back.href} icon="arrow-left">
              {back.label}
            </Link>
          </Text>
        )}
        <Heading level={1}>Fan ’e tribune</Heading>
        {line === undefined ? null : <Text>{line}</Text>}
        <FailedPartNotice />
      </Page.Cell>
      {stories === undefined ? (
        <Page.Cell area="stories">
          <Card as="div">
            <Text>De stukjes kunnen we nu niet laten zien. Probeer het later nog eens.</Text>
          </Card>
        </Page.Cell>
      ) : (
        <>
          <Page.Cell area="stories">
            {stories.length === 0 ? (
              <Card as="div">
                <Text>{nothing}</Text>
              </Card>
            ) : (
              // Two columns of cards where there is room, with grid lanes where the browser
              // knows them. The order in the code, the newest first, is the order of reading.
              <CardColumns>
                {stories.map((story) => (
                  <Card as="div" key={story.id}>
                    <Story screenName={story.screenName} submittedAt={story.submittedAt} text={story.text} />
                  </Card>
                ))}
              </CardColumns>
            )}
          </Page.Cell>
          <Page.Cell area="write">
            <CardLink href={write}>{stories.length === 0 ? 'Schrijf het eerste' : 'Schrijf zelf een stukje'}</CardLink>
            {stories.length === 0 ? null : <RemoveStoryLine />}
          </Page.Cell>
        </>
      )}
      {credit ? <Page.Cell area="source">{credit}</Page.Cell> : null}
    </Page.Main>
  )
}
