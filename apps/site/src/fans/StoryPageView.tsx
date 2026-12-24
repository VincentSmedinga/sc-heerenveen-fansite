import type { ReactNode } from 'react'

import { Button, Card, Form, Heading, Link, Notice, Page, Text } from '@fansite/design-system'

import type { currentSupporter } from './require-supporter'

import { getDatabase } from '../database'
import { storyRulesPath } from '../fans-paths'
import { FocusOnLoad } from '../FocusOnLoad'
import { pageAreas } from '../page-areas'
import { BackLink } from './BackLink'
import { LogInCard } from './LogInCard'
import { isAtLimit, type OwnStory } from './stories'
import {
  changeStep,
  deleteStep,
  noPlayerPageText,
  stepParameter,
  type StoryFormState,
  storyNoticeOf,
  storyNoticeText,
} from './stories-form'
import { isAboutPlayerWithoutPage } from './story-name'
import { Story, StoryState } from './StoryBits'
import { StoryForm } from './StoryForm'

// The page of a fan's own story at one match (#2230) or player (#2233), under /fans, where the
// cookie goes. It reads first: a fan who wrote one sees it with the way it stands, and chooses
// to change or to delete it. Those steps are in the address, so they work without JavaScript.
// Somebody who is not logged in can ask for a link that comes back here.

const noticeId = 'melding'

type Supporter = Awaited<ReturnType<typeof currentSupporter>>

export async function StoryPageView({
  back,
  credit,
  deleteAction,
  intro,
  kind,
  melding,
  open,
  path,
  saveAction,
  step,
  story,
  supporter,
}: {
  /** The way back to the page of the match or the player, when there is one. */
  back: undefined | { href: string; label: string }
  /** The fold "Bronnen", for a match or player with data of Wikipedia. */
  credit?: ReactNode
  deleteAction: () => Promise<void>
  /** The match or the player, at the top of the card. */
  intro: ReactNode
  kind: 'match' | 'player'
  melding: unknown
  /**
   * Whether a fan can write here: the match has begun and has a page, the player has a page.
   */
  open: boolean
  path: string
  saveAction: (mode: 'change' | 'create') => (state: StoryFormState, formData: FormData) => Promise<StoryFormState>
  step: unknown
  story: OwnStory | undefined
  supporter: Supporter
}) {
  const notice = storyNoticeOf(melding)
  const rules = (
    <Text>
      <Link href={storyRulesPath}>Alle spelregels</Link>
    </Text>
  )

  const content = async (): Promise<ReactNode> => {
    if (supporter === undefined) {
      return <LogInCard returnTo={path}>{intro}</LogInCard>
    }

    const blocked = supporter.disabledAt !== null
    const mayWrite = !blocked && open
    const withoutPage = story !== undefined && isAboutPlayerWithoutPage(story.subject)

    if (story !== undefined && step === deleteStep) {
      return (
        <ConfirmDelete
          action={deleteAction}
          intro={intro}
          mayWrite={mayWrite}
          path={path}
          screenName={supporter.screenName}
          story={story}
        />
      )
    }

    if (mayWrite && (story === undefined || step === changeStep)) {
      const mode = story === undefined ? 'create' : 'change'

      return (
        <StoryForm
          action={saveAction(mode)}
          key={mode}
          limitReached={await isAtLimit(getDatabase().db, supporter.id)}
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
            {blocked ? null : <StoryState status={story.status} withoutPage={withoutPage} />}
            {mayWrite && story.status === 'rejected' ? (
              <Text appearance="meta">Pas je verhaal aan, dan gaat het opnieuw naar de redactie.</Text>
            ) : null}
            <Story screenName={supporter.screenName} submittedAt={story.submittedAt} text={story.text} />
            {withoutPage ? <Text>{noPlayerPageText}</Text> : null}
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
    <Page.Main
      areas={pageAreas({
        back: back !== undefined,
        head: false,
        main: credit ? ['main', 'source'] : ['main'],
      })}
    >
      {back === undefined ? null : <BackLink href={back.href}>{back.label}</BackLink>}
      <Page.Cell area="main">
        <Heading level={1}>Jouw verhaal</Heading>
        {/* Always in the page, so a screen reader reads a message that changes. */}
        <Notice id={noticeId} tabIndex={-1}>
          {notice === undefined ? null : storyNoticeText(notice, kind)}
        </Notice>
        {notice === undefined ? null : <FocusOnLoad id={noticeId} key={notice} />}
        {await content()}
      </Page.Cell>
      {credit ? <Page.Cell area="source">{credit}</Page.Cell> : null}
    </Page.Main>
  )
}

/** The step between: deleting is for good, so it asks once, without JavaScript too. */
function ConfirmDelete({
  action,
  intro,
  mayWrite,
  path,
  screenName,
  story,
}: {
  action: () => Promise<void>
  intro: ReactNode
  /** Whether the fan can write a new story after this one. */
  mayWrite: boolean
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
      {isAboutPlayerWithoutPage(story.subject) ? (
        <>
          <Text>{noPlayerPageText}</Text>
          <Text>Je verhaal gaat meteen weg.</Text>
        </>
      ) : (
        <Text>
          {`Je verhaal gaat meteen van de site.${mayWrite ? ' Daarna kun je een nieuw verhaal schrijven.' : ''}`}
        </Text>
      )}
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
