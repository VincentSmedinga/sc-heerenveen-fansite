import type { Metadata } from 'next'

import { Button, Card, Form, Heading, Notice, Page, Text } from '@fansite/design-system'

import { adminAreas } from '#src/beheer/areas'
import { proposedLastDay } from '#src/beheer/black-theme'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import { readBlackThemeLastDay } from '#src/black-theme'
import { getDatabase } from '#src/database'
import { FocusOnLoad } from '#src/FocusOnLoad'

import { submitLastDay, submitOff } from './actions'
import { themeNotices } from './paths'
import { ThemeForm } from './ThemeForm'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Thema' }

const longDay = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
  year: 'numeric',
})

// Site › Thema (issue 3081): the black theme of the site, on or off. For the owner only.
export default async function ThemePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireRole('owner')

  const { melding } = await searchParams
  const lastDay = await readBlackThemeLastDay(getDatabase().db)
  const on = lastDay !== undefined
  // The last day makes the notice a new one, so it gets the focus again after the next save.
  const noticeId = `melding-${lastDay ?? 'uit'}`
  const notice =
    typeof melding === 'string' && Object.hasOwn(themeNotices, melding)
      ? themeNotices[melding as keyof typeof themeNotices]
      : undefined

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Thema</Heading>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <>
            <Notice id={noticeId} key={noticeId} tabIndex={-1}>
              {notice}
            </Notice>
            <FocusOnLoad id={noticeId} />
          </>
        )}
        <Card aria-labelledby="zwart-kop">
          <Heading id="zwart-kop" level={2}>
            Zwart thema
          </Heading>
          <Text>
            {on
              ? `Het zwarte thema staat aan, tot en met ${longDay.format(new Date(`${lastDay}T00:00:00Z`))}.`
              : 'Het zwarte thema staat uit.'}
          </Text>
          <Text appearance="meta">
            De kop, het menu en de balken van de browser zijn dan zwart, voor elke bezoeker en ook in het beheer.
          </Text>
          <ThemeForm action={submitLastDay} lastDay={lastDay ?? proposedLastDay()} on={on} />
          {on ? (
            <Form action={submitOff}>
              <Form.Buttons>
                <Button appearance="soft" type="submit">
                  Uitzetten
                </Button>
              </Form.Buttons>
            </Form>
          ) : null}
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
