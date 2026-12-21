import type { Metadata } from 'next'

import { Button, Card, Form, Heading, Link, Notice, Page, Text } from '@fansite/design-system'

import { email as editorsEmail } from '#src/contact'
import { closePaths } from '#src/fans/close-account'
import { requireSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up'
import { FocusOnLoad } from '#src/FocusOnLoad'

import { oneColumnAreas } from '../areas'
import { BackToAccount } from '../BackToAccount'

export const dynamic = 'force-dynamic'

const noticeId = 'melding'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Account opheffen' }

// The first step of closing the account: what goes and what stays. The red button only goes on
// to the confirmation; nothing is removed here. A blocked supporter can close the account too.
// After a confirmation that was too old (`?melding=verlopen`), a notice says so.
export default async function CloseAccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireSupporter({ blocked: 'allow', from: closePaths.form })
  const { melding } = await searchParams

  return (
    <Page.Main areas={oneColumnAreas}>
      <Page.Cell area="main">
        <BackToAccount />
        <Heading level={1}>Account opheffen</Heading>
        {melding === 'verlopen' ? (
          <>
            <Notice id={noticeId} tabIndex={-1}>
              Dat duurde te lang. Je account bestaat nog. Probeer het opnieuw.
            </Notice>
            <FocusOnLoad id={noticeId} />
          </>
        ) : null}
        <Card aria-labelledby="opheffen-kop">
          <Heading id="opheffen-kop" level={2}>
            Account opheffen
          </Heading>
          <Heading level={3}>Dit gaat weg</Heading>
          <Text>
            Je schermnaam en je e-mailadres, je naam in alle standen, je verhalen en je sessies op alle apparaten.
          </Text>
          <Heading level={3}>Dit blijft, zonder naam</Heading>
          <Text>
            Wat je speelde, in de cijfers van alle fans. Wil je dat ook weg?{' '}
            <Link href={`mailto:${editorsEmail}`}>Mail de redactie</Link> voordat je opheft.
          </Text>
          {/* A form that only goes to the next page: the design system has no link as a
              button. */}
          <Form action={closePaths.confirm}>
            <Form.Actions>
              <Button appearance="danger" type="submit">
                Account opheffen
              </Button>
              <Link href={signUpPaths.account}>Toch maar niet</Link>
            </Form.Actions>
          </Form>
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
