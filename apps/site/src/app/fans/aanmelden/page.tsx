import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { fansPath } from '#src/fans-paths'
import { logInPaths } from '#src/fans/log-in'
import { currentSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up'
import { emptySignUpState, takenMeanwhileMessage } from '#src/fans/sign-up-form'
import { pageAreas } from '#src/page-areas'

import { SignUpForm } from './SignUpForm'

const areas = pageAreas({ after: ['side'] })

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
      <Page.Cell area="head">
        <Heading level={1}>Account maken</Heading>
        <Text appearance="intro">
          Met een account doe je mee aan de Prognose, de Uitblinker en Fjouwer. Je hebt geen wachtwoord nodig.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        <SignUpForm initial={initial} />
        <Text>
          We bewaren je schermnaam, je e-mailadres, wat je speelt en wat je schrijft.{' '}
          <Link href="/privacy#account">Wat we bewaren</Link>
        </Text>
        <Text>
          Heb je al een account? <Link href={logInPaths.form}>Inloggen</Link>
        </Text>
      </Page.Cell>
      <Page.Cell area="side">
        <Card aria-labelledby="je-account" surface="soft">
          <Heading id="je-account" level={2}>
            Je account
          </Heading>
          <Text>Een account is een schermnaam en een e-mailadres.</Text>
          <List role="list">
            <List.Item>Je hebt geen wachtwoord. Je logt in met een link en een code die we je mailen.</List.Item>
            <List.Item>
              Anderen zien je schermnaam en je punten in de standen. Dat kun je uitzetten op{' '}
              <Link href={`${fansPath}/mijn-account`}>Mijn account</Link>.
            </List.Item>
          </List>
          <Text>
            Wat we bewaren, lees je bij <Link href="/privacy#account">Privacy</Link>.
          </Text>
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
