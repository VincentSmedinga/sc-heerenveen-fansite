import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { Heading, Link, Notice, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { logInPaths } from '#src/fans/log-in'
import { currentSupporter } from '#src/fans/require-supporter'
import { pageMetadata } from '#src/metadata'
import { contentPage, contentShortcuts, type PageCardLink, type PageContent } from '#src/page-cards'

import { GameCard, GameIntroCard } from './GameCard'
import { PageLogIn } from './inloggen/PageLogIn'
import { invitations, readRatingInvitation, readStatisticsCard } from './logged-out-games'
import { readFantestCard, readFjouwerCard, readPrognoseCard } from './read-game-cards'
import { readTribuneCard } from './tribune-card'
import { readUitblinkerCard } from './uitblinker-card'

type SearchParams = Record<string, SearchValue>
type SearchValue = string | string[] | undefined

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know,
// and the page shows who is logged in.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/fans', 'Fans')

// The games in the order of their cards, each with the words of the intro and the reader.
const games = [
  { invitation: 'voorspel de uitslag', read: readPrognoseCard },
  { invitation: 'geef de spelers een cijfer', read: readUitblinkerCard },
  { invitation: 'kies de vier die jij opstelt', read: readFjouwerCard },
  { invitation: 'doe de Fankwis', read: readFantestCard },
] as const

/** A row of the grid: its cells in order, and whether a lone cell takes the whole width. */
type Row = { full?: boolean; names: string[] }

/**
 * The areas of the page (issues 1948 and 2271): the heading on top, then the rows of cells, and
 * the links under them. From 52rem a row has two equal columns, and the order of reading is the
 * order on the screen; a lone cell stands on the left with the other half empty, except where
 * the row is `full`, such as the card to log in. On a phone and at 200% text one column, in the
 * same order. The space between the cards is the gap of the grid, across and down.
 */
function areasOf(rows: readonly Row[]) {
  const wide = rows.map(({ full, names }) =>
    names.length > 1 ? names.join(' ') : full === true ? `${names[0]} ${names[0]}` : `${names[0]} .`,
  )

  return {
    narrow: ['head', ...rows.flatMap(({ names }) => names), 'links'],
    wide: ['head head', ...wide, 'links links'],
  }
}

/** "Voorspel de uitslag, geef de spelers een cijfer en doe de Fankwis." */
function introOf(invitations: readonly string[]) {
  const last = invitations.at(-1) ?? ''
  const first = invitations.slice(0, -1)
  const text = first.length === 0 ? last : `${first.join(', ')} en ${last}`

  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
}

/** How long after making the account the welcome can still show. */
const welcomeMinutes = 10

/** Whether the account was made a moment ago: the welcome is for the first visit after it. */
const justCreated = (createdAt: Date) => Date.now() - createdAt.getTime() < welcomeMinutes * 60 * 1000

/**
 * The page Fans, the start of the chapter (issues 1646 and 2271). A visitor without a session
 * first gets the way in: the card with the form to log in (#1660), and then for each game a row
 * with the card of the game and the card "In cijfers". A supporter who is logged in gets a grid
 * of equal cards, one for each game, that say what there is to do or what they did, with the
 * points of the last round. There are no rankings on this page. After logging out
 * (`?uitgelogd=1`) a Notice says so. After confirming a new account (`?welkom=1`) another
 * welcomes the supporter by the screen name of the session, and only in the minutes after the
 * account was made, so the address of the page doesn't show it again later. The page never
 * comes in a cache.
 */
export default async function FansPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { uitgelogd, welkom } = await searchParams

  return contentPage(await readFansPage(uitgelogd, welkom))
}

/** The bar of the page Fans (see `cardShortcuts`). */
export const fansShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => {
    const { uitgelogd, welkom } = await searchParams

    return readFansPage(uitgelogd, welkom)
  })

/** The cards and the page of `FansPage`, read once per request. */
const readFansPage = cache(async (uitgelogd: SearchValue, welkom: SearchValue): Promise<PageContent> => {
  // A visit of a supporter who is logged in counts: the session stays open another 90 days, and
  // the account keeps the day of the visit. The session also decides what the page shows: the
  // way in and the figures for a visitor, and what is theirs on the cards for a supporter.
  const supporter = await currentSupporter()

  // A visitor gets the way in and then a row for each game: the card of the game and, beside
  // it, the card "In cijfers". A supporter gets one grid of cards that say where they stand.
  const rows: Row[] = []
  const cells = new Map<string, ReactNode>()
  // The links of the bar, one for each card in the order of the cells.
  const links: PageCardLink[] = []

  if (supporter === undefined) {
    rows.push({ full: true, names: ['login'] })
    cells.set('login', <PageLogIn level={2} message="Log in om mee te doen." returnTo={logInPaths.home} />)
    links.push({ id: 'inloggen-kop', label: 'Inloggen' })

    const [figures, texts] = await Promise.all([
      Promise.all(invitations.map(({ game, heading }) => readStatisticsCard(game, heading))),
      Promise.all(
        invitations.map(({ game, invitation }) =>
          game === 'uitblinker' ? readRatingInvitation(invitation) : invitation,
        ),
      ),
    ])

    for (const [index, { invitation, ...game }] of invitations.entries()) {
      const statistics = figures[index]

      rows.push({
        names: statistics === null || statistics === undefined ? [game.game] : [game.game, `${game.game}-cijfers`],
      })
      cells.set(game.game, <GameIntroCard {...game} invitation={texts[index] ?? invitation} />)

      links.push({ id: `spel-${game.game}`, label: game.heading })

      if (statistics !== null && statistics !== undefined) {
        links.push({ id: `in-cijfers-${game.game}`, label: `${game.heading} in cijfers` })
        cells.set(`${game.game}-cijfers`, statistics)
      }
    }
  } else {
    // Fan ’e tribune is no game: its card comes last in the grid, and it is not in the intro.
    const cards = (await Promise.all([...games.map(({ read }) => read(supporter)), readTribuneCard(supporter)])).filter(
      (card) => card !== undefined,
    )

    for (let index = 0; index < cards.length; index += 2) {
      const pair = cards.slice(index, index + 2)

      rows.push({ names: pair.map(({ game }) => game) })

      for (const card of pair) {
        cells.set(card.game, <GameCard {...card} />)
        links.push({ id: `spel-${card.game}`, label: card.heading })
      }
    }
  }

  return {
    cards: links,
    page: (
      <Page.Main areas={areasOf(rows)} columns="equal">
        <Page.Cell area="head">
          <Heading level={1}>Fans</Heading>
          <Text appearance="intro">{introOf(games.map(({ invitation }) => invitation))}</Text>
          {uitgelogd === '1' ? <Notice>Je bent uitgelogd.</Notice> : null}
          {welkom === '1' && supporter !== undefined && justCreated(supporter.createdAt) ? (
            <Notice>Welkom, {supporter.screenName}. Je account is klaar en je blijft op dit apparaat ingelogd.</Notice>
          ) : null}
        </Page.Cell>
        {[...cells].map(([name, card]) => (
          <Page.Cell area={name} key={name} stretch>
            {card}
          </Page.Cell>
        ))}
        <Page.Cell area="links">
          {await seasonsCredit({ seasons: 'games' })}
          <Text appearance="meta">
            <Link href="/privacy#account">Wat we bewaren als je een account hebt</Link>
          </Text>
        </Page.Cell>
      </Page.Main>
    ),
  }
})
