import type { Metadata } from 'next'

import { Card, DataTable, DescriptionList, Heading, Link, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { BackLink } from '#src/fans/BackLink'
import { accountData, myDataPath, playedGames, slugOf } from '#src/fans/my-data'
import { requireSupporter } from '#src/fans/require-supporter'
import { signUpPaths } from '#src/fans/sign-up'
import { listStories } from '#src/fans/stories'
import { StoriesCard } from '#src/fans/StoryBits'
import { pageAreas } from '#src/page-areas'
import { contentPage, contentShortcuts, type PageContent } from '#src/page-cards'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Alles wat we van je bewaren',
}

// The link back above one cell, as wide as the page.
const backAreas = pageAreas({ back: true, head: false })

const timeZone = 'Europe/Amsterdam'
const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone, year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', year: 'numeric' })

// Everything the site keeps of the supporter who is logged in: the account, and per game what
// the supporter filled in there. A blocked supporter sees it too.
export default async function MyDataPage() {
  return contentPage(await readMyDataPage())
}

/** The bar of the page "Alles wat we van je bewaren" (see `cardShortcuts`). */
export const myDataShortcuts = () => contentShortcuts(readMyDataPage)

/** The cards and the page of `MyDataPage`, read once per request. */
const readMyDataPage = cache(async (): Promise<PageContent> => {
  const { supporterId } = await requireSupporter({ blocked: 'allow', from: myDataPath })
  const { db } = getDatabase()
  const account = await accountData(db, supporterId)

  if (account === undefined) {
    return undefined
  }

  const games = await playedGames(db, supporterId)
  const stories = await listStories(db, supporterId)
  const first = games[0]
  const played = games.filter((game) => game.data !== undefined)
  // The tables name the matches of the games, and a story can be about any match.
  const storySeasons = stories.flatMap(({ subject }) => (subject.kind === 'match' ? [subject.match.season] : []))
  const credit =
    played.length === 0 && storySeasons.length === 0
      ? null
      : await seasonsCredit({ also: storySeasons, seasons: played.length > 0 ? 'games' : [], squadSeasons: [] })

  return {
    cards: [
      { id: 'account-kop', label: 'Je account' },
      ...(stories.length === 0 ? [] : [{ id: 'verhalen', label: 'Je verhalen' }]),
      ...(played.length === 0
        ? [{ id: 'gespeeld-kop', label: 'Wat je speelde' }]
        : games.map(({ label }) => ({ id: slugOf(label), label }))),
    ],
    page: (
      <Page.Main areas={backAreas}>
        <BackLink href={signUpPaths.account}>Mijn account</BackLink>
        <Page.Cell area="main">
          <Heading level={1}>Alles wat we van je bewaren</Heading>
          <Text appearance="intro">
            Andere fans zien alleen je schermnaam en je punten in de standen.{' '}
            <Link href="/privacy#account">Privacy</Link>
          </Text>
          <Card aria-labelledby="account-kop">
            <Heading id="account-kop" level={2}>
              Je account
            </Heading>
            <DescriptionList aligned stacked>
              <DescriptionList.Item term="Schermnaam">{account.screenName}</DescriptionList.Item>
              <DescriptionList.Item term="E-mailadres">{account.email}</DescriptionList.Item>
              <DescriptionList.Item term="Gemaakt op">{dateFormat.format(account.createdAt)}</DescriptionList.Item>
              <DescriptionList.Item term="Laatste bezoek">
                {account.lastVisitOn === null ? 'Nog niet' : dayFormat.format(new Date(account.lastVisitOn))}
              </DescriptionList.Item>
              <DescriptionList.Item term="In de standen">{account.inRankings ? 'Ja' : 'Nee'}</DescriptionList.Item>
              <DescriptionList.Item term="Herinnering per e-mail">
                {account.remindByEmail ? 'Ja' : 'Nee'}
              </DescriptionList.Item>
              <DescriptionList.Item term="Herinneringen verstuurd">
                {account.remindersSent === 0
                  ? 'Nog geen'
                  : `Voor ${account.remindersSent} ${account.remindersSent === 1 ? 'wedstrijd' : 'wedstrijden'}`}
              </DescriptionList.Item>
              <DescriptionList.Item term="Naam gewijzigd">
                {account.screenNameChangedAt === null ? 'Nooit' : dateFormat.format(account.screenNameChangedAt)}
              </DescriptionList.Item>
              {account.storySendsOn === null ? null : (
                <DescriptionList.Item term="Verhalen ingestuurd of gewijzigd">
                  {`${account.storySends} keer op ${dayFormat.format(new Date(account.storySendsOn))}`}
                </DescriptionList.Item>
              )}
              {account.blockedAt === null ? null : (
                <DescriptionList.Item term="Geblokkeerd">
                  {`Sinds ${dateFormat.format(account.blockedAt)}`}
                  {account.blockedReason === null ? '' : `: ${account.blockedReason}`}
                </DescriptionList.Item>
              )}
            </DescriptionList>
          </Card>
          {stories.length === 0 ? null : <StoriesCard stories={stories} />}
          {played.length === 0 ? (
            <Card aria-labelledby="gespeeld-kop">
              <Heading id="gespeeld-kop" level={2}>
                Wat je speelde
              </Heading>
              <Text>
                Nog niets.
                {first === undefined ? null : (
                  <>
                    {' '}
                    <Link href={first.href}>Doe mee aan de {first.label}</Link>
                  </>
                )}
              </Text>
            </Card>
          ) : (
            games.map((game) => (
              <Card aria-labelledby={slugOf(game.label)} key={game.label}>
                <Heading id={slugOf(game.label)} level={2}>
                  {game.label}
                </Heading>
                {game.data === undefined ? (
                  <Text>Hier heb je nog niets ingevuld.</Text>
                ) : (
                  <DataTable
                    appearance="text"
                    caption={`Wat je invulde bij de ${game.label}`}
                    columns={game.data.columns}
                    rows={game.data.rows}
                    sortable={false}
                  />
                )}
              </Card>
            ))
          )}
          {credit}
          <Text appearance="meta">
            Geen IP-adres, geen browser, geen echte naam: die bewaren we niet.{' '}
            <Link href="/privacy#account">Privacy</Link>
          </Text>
        </Page.Cell>
      </Page.Main>
    ),
  }
})
