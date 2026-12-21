import type { Metadata } from 'next'

import { editorRoles } from '@fansite/db/schema'
import { Button, Card, Form, Heading, List, Notice, Page, StoryQuote, Strong, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { countFanStories, type FanStory, listFanStories, type StoryView, storyViewOf } from '#src/beheer/fan-stories'
import { parseItemId } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import { AboutPersonLine, StorySubjectLink } from '#src/beheer/StorySubjectLink'
import { getDatabase } from '#src/database'
import { storyDay } from '#src/fans/stories-form'
import { storyMatchMoment } from '#src/fans/story-match'
import { storySubjectName } from '#src/fans/story-name'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { SwitchLinks } from '#src/SwitchLinks'

import { approveStory, rejectStory, removeStory } from './actions'
import { changedNotice, decisionNotices, tribuneViewPath } from './paths'

// Render on each request: who is logged in and which stories wait are not known when the site
// is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Fan ’e tribune' }

type SearchParams = Record<string, string | string[] | undefined>

const viewLabels: Readonly<Record<StoryView, string>> = {
  'niet-geplaatst': 'Niet geplaatst',
  'op-de-site': 'Op de site',
  wachtend: 'Wachtend',
}

const emptyTexts: Readonly<Record<StoryView, string>> = {
  'niet-geplaatst': 'Er zijn geen verhalen die niet geplaatst zijn.',
  'op-de-site': 'Er staan geen verhalen op de site.',
  wachtend: 'Er wachten geen verhalen.',
}

const noticeId = 'melding'

/** The order of the views on the screen. */
const views: readonly StoryView[] = ['wachtend', 'op-de-site', 'niet-geplaatst']

/** Space between the lines, the story and the buttons of a row. */
const rowSpace = { display: 'grid', gap: 'var(--hf-space-s)' } as const

// The stories of fans for the editors (issue 2231): three views with their number, and a row
// for each story. The text is the fan's and is shown as text, never as HTML, and there is no
// way to change it.
export default async function TribunePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(...editorRoles)

  const { gewijzigd, melding, toon, verhaal } = await searchParams
  const view = storyViewOf(toon)
  const { db } = getDatabase()
  const [totals, stories] = await Promise.all([countFanStories(db), listFanStories(db, view)])
  const notice =
    typeof melding === 'string' && Object.hasOwn(decisionNotices, melding)
      ? decisionNotices[melding as keyof typeof decisionNotices]
      : undefined
  const changed = typeof gewijzigd === 'string' ? parseItemId(Number(gewijzigd)) : undefined
  // The number of the story makes the notice a new one, so it gets the focus again after the
  // next decision.
  const id = `${noticeId}-${typeof verhaal === 'string' ? verhaal : ''}`
  const options = views.map((value) => ({
    href: tribuneViewPath(value),
    label: `${viewLabels[value]} (${formatNumber(totals[value])})`,
    value,
  }))

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Fan ’e tribune</Heading>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <>
            <Notice id={id} key={id} tabIndex={-1}>
              {notice}
            </Notice>
            <FocusOnLoad id={id} />
          </>
        )}
        <SwitchLinks label="Fan ’e tribune" options={options} value={view} />
        <Card aria-label={viewLabels[view]}>
          {stories.length === 0 ? (
            <Text>{emptyTexts[view]}</Text>
          ) : (
            <List lines loose role="list">
              {stories.map((story) => (
                <List.Item key={story.id} style={rowSpace}>
                  <StoryRow changed={story.id === changed} story={story} view={view} />
                </List.Item>
              ))}
            </List>
          )}
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}

/** One story: who and at which match or player, the text, who judged it, and the buttons. */
function StoryRow({ changed, story, view }: { changed: boolean; story: FanStory; view: StoryView }) {
  const { decided, id, screenName, status, subject, version } = story
  // The same clubs meet more often: a screen reader hears which match.
  const moment = subject.kind === 'match' ? `, ${storyMatchMoment(subject.match)}` : ''
  const named = (
    <Text as="span" className="hf-visually-hidden">{`, ${screenName} bij ${storySubjectName(subject)}${moment}`}</Text>
  )

  return (
    <>
      {changed ? (
        <>
          <Notice id={`gewijzigd-${id}`} tabIndex={-1}>
            {changedNotice}
          </Notice>
          <FocusOnLoad id={`gewijzigd-${id}`} />
        </>
      ) : null}
      <Text appearance="meta">
        <Strong>{screenName}</Strong>
        {' · '}
        <StorySubjectLink subject={subject} />
        {` · ${storyDay(story.submittedAt)}`}
      </Text>
      <StoryQuote>{story.text}</StoryQuote>
      <AboutPersonLine subject={subject} />
      {decided === null ? null : (
        <Text appearance="meta">
          {`${status === 'approved' ? 'Goedgekeurd' : 'Afgewezen'} op ${storyDay(decided.at)} door ${decided.by}.`}
        </Text>
      )}
      {/* One form for both buttons of a waiting story: each button has its own action. */}
      <Form action={(status === 'approved' ? removeStory : approveStory).bind(null, view, id, version)}>
        <Form.Actions>
          {status === 'approved' ? (
            <Button appearance="soft" type="submit">
              Van de site halen{named}
            </Button>
          ) : (
            <Button appearance={status === 'waiting' ? 'default' : 'soft'} type="submit">
              Goedkeuren{named}
            </Button>
          )}
          {status === 'waiting' ? (
            <Button appearance="soft" formAction={rejectStory.bind(null, view, id, version)} type="submit">
              Afwijzen{named}
            </Button>
          ) : null}
        </Form.Actions>
      </Form>
    </>
  )
}
