import type { Metadata } from 'next'

import { Card, CardLink, Heading, Page, Text } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { logInPaths } from '#src/fans/log-in'
import { currentSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up'
import { emptySignUpState, takenMeanwhileMessage } from '#src/fans/sign-up-form'
import { pageAreas } from '#src/page-areas'

import { SignUpForm } from './SignUpForm'

const areas = pageAreas({ after: ['side'], back: true })

// Render on each request: it depends on the session.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Account maken' }

// The page to sign up as a supporter: a screen name and an address, no password and no puzzle
// (WCAG 3.3.8). Somebody who is logged in already goes on to the account.
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if ((await currentSupporter()) !== undefined) {
    redirect(signUpPaths.account)
  }

  const { fout } = await searchParams
  const initial =
    fout === 'naam-bezet' ? { ...emptySignUpState, errors: { screenName: takenMeanwhileMessage } } : emptySignUpState

  return (
    <Page.Main areas={areas}>
      <BackLink href={fansPath}>Fans</BackLink>
      <Page.Cell area="head">
        <Heading level={1}>Account maken</Heading>
        <Text appearance="intro">
          Met een account bij de Fansite doe je mee aan de Foarsizzing, de Útblinker, Fjouwer en de Fankwis. Je hebt
          geen wachtwoord nodig.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        <SignUpForm initial={initial} />
      </Page.Cell>
      <Page.Section area="side" aria-label="Wat we bewaren en inloggen">
        <Card aria-labelledby="bewaren-kop" surface="soft">
          <Heading id="bewaren-kop" level={2}>
            Wat we bewaren
          </Heading>
          <Text>We bewaren je schermnaam, je e-mailadres, wat je speelt en wat je schrijft.</Text>
          <CardLink href="/privacy#account">Wat we bewaren</CardLink>
        </Card>
        <Card aria-labelledby="al-account-kop" surface="soft">
          <Heading id="al-account-kop" level={2}>
            Heb je al een account?
          </Heading>
          <CardLink href={logInPaths.form}>Inloggen</CardLink>
        </Card>
      </Page.Section>
    </Page.Main>
  )
}
