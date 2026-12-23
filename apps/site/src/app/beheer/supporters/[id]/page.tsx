import type { Metadata } from 'next'

import {
  Button,
  Card,
  DescriptionList,
  Form,
  Heading,
  Link,
  List,
  Notice,
  Page,
  StoryQuote,
  Tag,
  Text,
} from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { sideHeadedAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { listStoriesOfSupporter } from '#src/beheer/fan-stories'
import { parseItemId } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import { AboutPersonLine, StorySubjectLink } from '#src/beheer/StorySubjectLink'
import { findSupporter } from '#src/beheer/supporter-management'
import { getDatabase } from '#src/database'
import { storyDay, storyStates } from '#src/fans/stories-form'
import { isAboutPlayerWithoutPage } from '#src/fans/story-name'
import { FocusOnLoad } from '#src/FocusOnLoad'

import { blockAccount, renameAccount, unblockAccount } from '../actions'
import { supportersPath } from '../paths'
import { BlockForm, RenameForm } from '../SupporterForms'

// Render on each request: the account changes with every action.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Fan' }

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const timeZone = 'Europe/Amsterdam'
const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone, year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', year: 'numeric' })

const notices: Readonly<Record<string, { text: string; title: string }>> = {
  geblokkeerd: { text: 'De blokkade staat in het logboek.', title: 'Account geblokkeerd' },
  naam: {
    text: 'De fan ziet op Mijn account één keer dat de redactie de naam heeft aangepast.',
    title: 'Naam aangepast',
  },
  ongewijzigd: { text: 'Er is niets veranderd.', title: 'Niets veranderd' },
  vrijgegeven: { text: 'De opheffing staat in het logboek.', title: 'Blokkade opgeheven' },
}

// The page of one account of a supporter for the editors (issue 1458): what the site keeps of
// it that an editor needs, and beside it the forms to change the name and to block or unblock
// it (issue 2423). The e-mail address is only read and shown for the owner, so an editor never
// gets it, not even in the HTML.
export default async function SupporterPage({ params, searchParams }: Props) {
  const { role } = await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const supporter = id === undefined ? undefined : await findSupporter(getDatabase().db, id, role === 'owner')

  if (supporter === undefined) {
    notFound()
  }

  const stories = await listStoriesOfSupporter(getDatabase().db, supporter.id)
  const { gedaan } = await searchParams
  const notice = typeof gedaan === 'string' && Object.hasOwn(notices, gedaan) ? notices[gedaan] : undefined

  return (
    <Page.Main areas={sideHeadedAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>{supporter.screenName}</Heading>
        <Text appearance="intro">
          Een fan, aangemaakt op {dateFormat.format(supporter.createdAt)}.
          {supporter.blocked ? ' Het account is geblokkeerd.' : ''}
        </Text>
        <Text>
          <Link href={supportersPath}>Terug naar de fanaccounts</Link>
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <>
            <Notice id="gedaan" tabIndex={-1}>{`${notice.title}. ${notice.text}`}</Notice>
            <FocusOnLoad id="gedaan" />
          </>
        )}
        <Card aria-labelledby="gegevens-kop">
          <Heading id="gegevens-kop" level={2}>
            Gegevens
          </Heading>
          <DescriptionList aligned stacked>
            <DescriptionList.Item term="Schermnaam">{supporter.screenName}</DescriptionList.Item>
            {supporter.email === undefined ? null : (
              <DescriptionList.Item term="E-mailadres">{supporter.email}</DescriptionList.Item>
            )}
            <DescriptionList.Item term="Aangemaakt op">{dateFormat.format(supporter.createdAt)}</DescriptionList.Item>
            <DescriptionList.Item term="Laatste bezoek">
              {supporter.lastVisitOn === null ? 'Nog niet' : dayFormat.format(new Date(supporter.lastVisitOn))}
            </DescriptionList.Item>
            <DescriptionList.Item term="Status">
              {supporter.blocked ? (
                <>
                  <Tag tone="highlight">Geblokkeerd</Tag>
                  {supporter.blockedAt === null ? '' : ` sinds ${dateFormat.format(supporter.blockedAt)}`}
                  {supporter.blockedReason === null ? '' : `: ${supporter.blockedReason}`}
                </>
              ) : (
                'Actief'
              )}
            </DescriptionList.Item>
          </DescriptionList>
        </Card>
        {stories.length === 0 ? null : (
          <Card aria-labelledby="tribune-kop">
            <Heading id="tribune-kop" level={2}>
              Fan ’e tribune
            </Heading>
            <List lines loose role="list">
              {stories.map((story) => (
                <List.Item key={story.id} style={{ display: 'grid', gap: 'var(--hf-space-s)' }}>
                  {/* An approved story about a player without a page is not on the site. */}
                  {story.status === 'approved' && isAboutPlayerWithoutPage(story.subject) ? null : (
                    <Text>
                      <Tag tone={storyStates[story.status].tone}>{storyStates[story.status].label}</Tag>
                    </Text>
                  )}
                  <Text appearance="meta">
                    <StorySubjectLink subject={story.subject} />
                    {` · ${storyDay(story.submittedAt)}`}
                  </Text>
                  <StoryQuote>{story.text}</StoryQuote>
                  <AboutPersonLine subject={story.subject} />
                </List.Item>
              ))}
            </List>
          </Card>
        )}
      </Page.Cell>
      <Page.Section area="side" aria-label="Naast de gegevens">
        <Card aria-labelledby="naam-kop">
          <Heading id="naam-kop" level={2}>
            Schermnaam aanpassen
          </Heading>
          <Text>
            Voor een naam die kwetst of misleidt. Dit telt niet als de eigen wijziging van de fan, die één keer per 30
            dagen mag.
          </Text>
          <RenameForm
            action={renameAccount.bind(null, supporter.id)}
            key={supporter.screenName}
            screenName={supporter.screenName}
          />
        </Card>
        <Card aria-labelledby="blokkade-kop">
          <Heading id="blokkade-kop" level={2}>
            {supporter.blocked ? 'Blokkade opheffen' : 'Account blokkeren'}
          </Heading>
          {supporter.blocked ? (
            <>
              <Text>De fan kan dan weer meedoen aan de spellen.</Text>
              <Form action={unblockAccount.bind(null, supporter.id)}>
                <Button type="submit">Hef de blokkade van {supporter.screenName} op</Button>
              </Form>
            </>
          ) : (
            <>
              <Text>
                Een geblokkeerd account kan nog inloggen, zijn gegevens zien en zijn account opheffen. Het kan niet
                meedoen aan een spel, zijn naam niet wijzigen en staat in geen enkele stand. De fan krijgt geen mail.
              </Text>
              <BlockForm
                action={blockAccount.bind(null, supporter.id)}
                key={`${supporter.id}-blok`}
                screenName={supporter.screenName}
              />
            </>
          )}
        </Card>
      </Page.Section>
    </Page.Main>
  )
}
