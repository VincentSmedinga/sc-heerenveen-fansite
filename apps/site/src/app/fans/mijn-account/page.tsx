import type { Metadata } from 'next'

import {
  Button,
  Card,
  CardLink,
  DescriptionList,
  Form,
  Heading,
  Link,
  Notice,
  Page,
  Text,
} from '@fansite/design-system'
import { eq } from 'drizzle-orm'
import { cache } from 'react'

import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { accountMessageOf } from '#src/fans/account-form'
import { BackLink } from '#src/fans/BackLink'
import { changeEmailPaths } from '#src/fans/change-email'
import { changeNamePath } from '#src/fans/change-name'
import { closePaths } from '#src/fans/close-account'
import { myDataPath, playedGames } from '#src/fans/my-data'
import { requireSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up'
import { supporterKind } from '#src/fans/supporter-login'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { pageAreas } from '#src/page-areas'
import { contentPage, contentShortcuts, type PageContent } from '#src/page-cards'

import { logOut, logOutEverywhere } from './actions'
import { RankingsSwitch } from './RankingsSwitch'
import { ReminderSwitch } from './ReminderSwitch'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Mijn account' }

const noticeId = 'melding'

type SearchParams = Record<string, string | string[] | undefined>

// The white cards stand in the wide column, the soft cards to log out and to close the account
// in the narrow one; on a phone the narrow column comes after the wide one.
// A blocked supporter changes nothing, so it has no card with settings and no empty row.
const areas = (blocked: boolean) =>
  pageAreas({ after: ['side'], back: true, main: blocked ? ['main', 'played'] : ['main', 'settings', 'played'] })

// The account of the supporter who is logged in: a card with the screen name and the address,
// each with the way to change it, and the way to all the data; a card with the settings (the
// rankings and the reminder); what the supporter played; and the cards to log out and to close
// the account. A blocked supporter sees it too, but changes nothing: it
// can only see its data, log out and close the account.
export default async function MyAccountPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readMyAccountPage((await searchParams)['melding']))
}

/** The bar of the page Mijn account (see `cardShortcuts`). */
export const myAccountShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readMyAccountPage((await searchParams)['melding']))

/** The cards and the page of `MyAccountPage`, read once per request. */
const readMyAccountPage = cache(async (melding: string | string[] | undefined): Promise<PageContent> => {
  const supporter = await requireSupporter({ blocked: 'allow', from: signUpPaths.account })
  const { users } = supporterKind.tables
  const [account] = await getDatabase()
    .db.select({
      editedByEditors: users.screenNameEditedByEditors,
      inRankings: users.inRankings,
      remindByEmail: users.remindByEmail,
    })
    .from(users)
    .where(eq(users.id, supporter.supporterId))

  // The editors changed the screen name: the supporter is told once, here, and not again.
  if (account?.editedByEditors === true) {
    await getDatabase()
      .db.update(users)
      .set({ screenNameEditedByEditors: false })
      .where(eq(users.id, supporter.supporterId))
  }

  const games = await playedGames(getDatabase().db, supporter.supporterId)
  const message = accountMessageOf(melding)
  // The switch of the reminder saves as soon as it changes: the focus stays on it, and the
  // notice only says what was saved.
  const moved = typeof melding === 'string' && melding.startsWith('herinnering')
  const change = (href: string, what: string) =>
    supporter.blocked ? null : (
      <Text>
        <Link href={href}>
          Wijzigen<Text as="span" className="hf-visually-hidden">{` ${what}`}</Text>
        </Link>
      </Text>
    )

  return {
    cards: [
      { id: 'gegevens-kop', label: 'Jouw gegevens' },
      ...(supporter.blocked ? [] : [{ id: 'instellingen-kop', label: 'Instellingen' }]),
      { id: 'gespeeld-kop', label: 'Wat je speelde' },
      { id: 'uitloggen-kop', label: 'Uitloggen' },
      { id: 'opheffen-kop', label: 'Account opheffen' },
    ],
    page: (
      <Page.Main areas={areas(supporter.blocked)}>
        <BackLink href={fansPath}>Fans</BackLink>
        <Page.Cell area="head">
          <Heading level={1}>Mijn account</Heading>
          {supporter.blocked ? (
            <Notice>
              Je account is geblokkeerd. Je doet niet meer mee aan de spellen. Denk je dat dit niet klopt? Neem contact
              op met de redactie via <Link href="/contact">Contact</Link>.
            </Notice>
          ) : null}
          {account?.editedByEditors === true ? <Notice>De redactie heeft je schermnaam aangepast.</Notice> : null}
          {/* Always in the page, so a screen reader reads a message that changes.*/}
          <Notice id={noticeId} tabIndex={moved ? undefined : -1}>
            {message}
          </Notice>
          {message === undefined || moved ? null : <FocusOnLoad id={noticeId} key={message} />}
        </Page.Cell>
        <Page.Cell area="main">
          <Card aria-labelledby="gegevens-kop">
            <Heading id="gegevens-kop" level={2}>
              Jouw gegevens
            </Heading>
            <DescriptionList stacked>
              <DescriptionList.Item term="Schermnaam">
                <Text>{supporter.screenName}</Text>
                <Text appearance="meta">Je kunt hem één keer per 30 dagen wijzigen.</Text>
                {change(changeNamePath, 'schermnaam')}
              </DescriptionList.Item>
              <DescriptionList.Item term="E-mailadres">
                <Text>{supporter.email}</Text>
                <Text appearance="meta">Alleen om in te loggen. Niemand anders ziet het.</Text>
                {change(changeEmailPaths.form, 'e-mailadres')}
              </DescriptionList.Item>
            </DescriptionList>
            <CardLink href={myDataPath}>Alles wat we van je bewaren</CardLink>
          </Card>
        </Page.Cell>
        {supporter.blocked ? null : (
          <Page.Cell area="settings">
            <Card aria-labelledby="instellingen-kop">
              <Heading id="instellingen-kop" level={2}>
                Instellingen
              </Heading>
              <RankingsSwitch on={account?.inRankings ?? true} />
              <ReminderSwitch on={account?.remindByEmail ?? false} />
            </Card>
          </Page.Cell>
        )}
        <Page.Cell area="played">
          <Card aria-labelledby="gespeeld-kop">
            <Heading id="gespeeld-kop" level={2}>
              Wat je speelde
            </Heading>
            <DescriptionList stacked>
              {games.map((game) => (
                <DescriptionList.Item key={game.label} term={game.label}>
                  <Text>{game.data?.summary ?? 'Nog niets.'}</Text>
                </DescriptionList.Item>
              ))}
            </DescriptionList>
          </Card>
        </Page.Cell>
        <Page.Section area="side" aria-label="Uitloggen en je account">
          <Card aria-labelledby="uitloggen-kop" surface="soft">
            <Heading id="uitloggen-kop" level={2}>
              Uitloggen
            </Heading>
            <Text>Je blijft 90 dagen ingelogd. Uitloggen gaat met één klik.</Text>
            <Form action={logOut} narrow>
              <Button appearance="soft" type="submit">
                Uitloggen
              </Button>
            </Form>
            <Form action={logOutEverywhere} narrow>
              <Button appearance="soft" type="submit">
                Uitloggen op alle apparaten
              </Button>
            </Form>
          </Card>
          <Card aria-labelledby="opheffen-kop" surface="soft">
            <Heading id="opheffen-kop" level={2}>
              Account opheffen
            </Heading>
            <Text>
              Je naam, je e-mailadres en je verhalen gaan weg. Wat je speelde, blijft zonder naam in de cijfers.
            </Text>
            <Card.Strip tone="red">
              <CardLink href={closePaths.form}>Account opheffen</CardLink>
            </Card.Strip>
          </Card>
        </Page.Section>
      </Page.Main>
    ),
  }
})
