import type { Match } from '@fansite/db/schema'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { Button, Card, Form, Heading, Link, Notice, Page, Strong, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { getDatabase } from '#src/database'
import { rulesPath } from '#src/fans-paths'
import { currentSupporter } from '#src/fans/require-supporter'
import { findOwnStory, findStoryMatch, isAtLimit, type OwnStory } from '#src/fans/stories'
import { changeStep, deleteStep, stepParameter, storyNoticeOf, storyNotices, storyPath } from '#src/fans/stories-form'
import { storyMatchMoment, storyMatchResult } from '#src/fans/story-match'
import { Story, StoryState } from '#src/fans/StoryBits'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { reportAddress } from '#src/report-data'
import { seasonFromSlug } from '#src/seasons'

import { deleteStoryAction, saveStoryAction } from './actions'
import { LogInCard } from './LogInCard'
import { StoryForm } from './StoryForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Jouw verhaal' }

const noticeId = 'melding'

// The page of a fan's own story at one match (#2230), under /fans, where the cookie goes. It
// reads first: a fan who wrote one sees it with the way it stands, and chooses to change or to
// delete it. Those steps are in the address, so they work without JavaScript. Somebody who is
// not logged in can ask for a link that comes back here.
export default async function StoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ seizoen: string; wedstrijd: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { seizoen, wedstrijd } = await params
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    notFound()
  }

  const supporter = await currentSupporter()
  const { db } = getDatabase()
  const story = supporter === undefined ? undefined : await findOwnStory(db, supporter.id, season, wedstrijd)
  const open = await findStoryMatch(season, wedstrijd)
  // A story that is there is shown, also when the match has no page any more.
  const match = open ?? story?.match

  if (match === undefined) {
    notFound()
  }

  const path = storyPath(seizoen, wedstrijd)
  const { melding, [stepParameter]: step } = await searchParams
  const notice = storyNoticeOf(melding)
  const intro = <MatchIntro match={match} />
  const rules = (
    <Text>
      <Link href={`${rulesPath}#tribune`}>Wat mag? Spelregels</Link>
    </Text>
  )
  // The way back goes to the page of the match, which is there for a match with a page.
  const clubSlug = wedstrijd.slice('yyyy-mm-dd-'.length)
  const back = open === undefined ? undefined : reportAddress(season, match.matchDate, clubSlug)

  const content = async (): Promise<ReactNode> => {
    if (supporter === undefined) {
      return <LogInCard returnTo={path}>{intro}</LogInCard>
    }

    const blocked = supporter.disabledAt !== null

    if (story !== undefined && step === deleteStep) {
      return (
        <ConfirmDelete
          action={deleteStoryAction.bind(null, seizoen, wedstrijd)}
          intro={intro}
          path={path}
          screenName={supporter.screenName}
          story={story}
        />
      )
    }

    const mayWrite = !blocked && open !== undefined

    if (mayWrite && (story === undefined || step === changeStep)) {
      const mode = story === undefined ? 'create' : 'change'

      return (
        <StoryForm
          action={saveStoryAction.bind(null, seizoen, wedstrijd, mode)}
          key={mode}
          limitReached={await isAtLimit(db, supporter.id)}
          screenName={supporter.screenName}
          {...(story === undefined ? {} : { cancelHref: path, stored: story.text })}
        >
          {{ after: rules, before: intro }}
        </StoryForm>
      )
    }

    return (
      <Card>
        {intro}
        {blocked ? <Text>Je account is geblokkeerd. Je kunt niets insturen of wijzigen.</Text> : null}
        {story === undefined ? null : (
          <>
            {blocked ? null : <StoryState status={story.status} />}
            {!blocked && story.status === 'rejected' ? (
              <Text appearance="meta">Pas je verhaal aan, dan gaat het opnieuw naar de redactie.</Text>
            ) : null}
            <Story screenName={supporter.screenName} submittedAt={story.submittedAt} text={story.text} />
            {/* A form that only goes to the next step: the design system has no link as a
                button. */}
            <Form action={path}>
              <Form.Actions>
                {mayWrite ? (
                  <Button appearance="soft" name={stepParameter} type="submit" value={changeStep}>
                    Wijzigen
                  </Button>
                ) : null}
                <Button appearance="soft" name={stepParameter} type="submit" value={deleteStep}>
                  Verwijderen
                </Button>
              </Form.Actions>
            </Form>
          </>
        )}
        {blocked ? null : rules}
      </Card>
    )
  }

  return (
    <Page.Main>
      <Page.Cell>
        {back === undefined ? null : (
          <Text>
            <Link href={back} icon="arrow-left">
              Terug naar de wedstrijd
            </Link>
          </Text>
        )}
        <Heading level={1}>Jouw verhaal</Heading>
        {/* Always in the page, so a screen reader reads a message that changes. */}
        <Notice id={noticeId} tabIndex={-1}>
          {notice === undefined ? null : storyNotices[notice]}
        </Notice>
        {notice === undefined ? null : <FocusOnLoad id={noticeId} key={notice} />}
        {await content()}
      </Page.Cell>
    </Page.Main>
  )
}

/** The step between: deleting is for good, so it asks once, without JavaScript too. */
function ConfirmDelete({
  action,
  intro,
  path,
  screenName,
  story,
}: {
  action: () => Promise<void>
  intro: ReactNode
  path: string
  screenName: string
  story: OwnStory
}) {
  return (
    <Card aria-labelledby="verwijderen-kop">
      {intro}
      <Heading id="verwijderen-kop" level={2}>
        Verhaal verwijderen?
      </Heading>
      <Story screenName={screenName} submittedAt={story.submittedAt} text={story.text} />
      <Text>Je verhaal gaat meteen van de site. Daarna kun je een nieuw verhaal schrijven.</Text>
      <Form action={action}>
        <Form.Actions>
          <Button appearance="danger" type="submit">
            Verwijderen
          </Button>
          <Text>
            <Link href={path}>Annuleren</Link>
          </Text>
        </Form.Actions>
      </Form>
    </Card>
  )
}

/** The match at the top of the card: the date and the competition, and the result. */
function MatchIntro({ match }: { match: Match }) {
  return (
    <>
      <Text appearance="meta">{storyMatchMoment(match)}</Text>
      <Text>
        <Strong>{storyMatchResult(match)}</Strong>
      </Text>
    </>
  )
}
