import type { Metadata } from 'next'

import { Button, Card, ErrorSummary, Field, Form, Heading, Input, Link, Page, Text } from '@fansite/design-system'
import { siteOrigins } from '@fansite/shared/site-env'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'

import { gateFormPath, gateHeader } from '#src/beheer/access'
import { isLoginMessage, loginMessages } from '#src/beheer/login-messages'
import { parsePage } from '#src/beheer/login-return'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { forumUrl } from '#src/forum'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Testomgeving' }

// The page of the gate of acceptance (#302), which the proxy shows in the place of a closed
// page (src/proxy.ts). Nobody asks for it by its own name elsewhere: without the proxy's header
// it is not found. Most who see it came here by accident, so the ways out come first and the
// form for the editors after them, in a card of its own. The layout shows it with the logo
// alone.
export default async function GatePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if ((await headers()).get(gateHeader) === null) {
    notFound()
  }

  const { fout, terug } = await searchParams
  const message = isLoginMessage(fout) ? loginMessages[fout] : undefined
  const error = fout === 'ongeldig' ? message : undefined

  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>Dit is de testomgeving</Heading>
        <Text appearance="intro">
          Hier probeert de redactie van de sc Heerenveen Fansite nieuwe dingen uit. Daarom is ze niet voor iedereen
          open.
        </Text>
        <Text>Zocht je de Fansite zelf, of wil je meepraten? Dan kun je hier verder.</Text>
        <Text>
          <Link href={siteOrigins.production} icon="external-link">
            Naar de Fansite
          </Link>
        </Text>
        <Text>
          <Link href={forumUrl} icon="external-link">
            Naar het forum
          </Link>
        </Text>
        <Card aria-labelledby="redactie">
          <Heading appearance={3} id="redactie" level={2}>
            Voor de redactie
          </Heading>
          {message === undefined || error !== undefined ? null : <Text>{message}</Text>}
          <ErrorSummary
            errors={error === undefined ? [] : [{ id: 'e-mail', message: error }]}
            id="fouten"
            level={3}
            tabIndex={-1}
          />
          {error === undefined ? null : <FocusOnLoad id="fouten" />}
          <Form action={gateFormPath} method="post">
            <Input name="terug" type="hidden" value={parsePage(terug) ?? '/'} />
            <Field
              error={error}
              hint="We mailen je een link en een code om in te loggen. Ze werken 15 minuten en één keer."
              id="e-mail"
              label="E-mailadres van je account"
            >
              <Input
                autoCapitalize="off"
                autoComplete="email"
                autoCorrect="off"
                name="email"
                spellCheck={false}
                type="email"
              />
            </Field>
            <Button type="submit">Stuur me een link</Button>
          </Form>
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
