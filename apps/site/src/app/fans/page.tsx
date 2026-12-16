import type { Metadata } from 'next'

import { Heading, Link, Notice, Page, Text } from '@fansite/design-system'

import { fansPath, rulesPath } from '#src/fans-paths'
import { logInPaths } from '#src/fans/log-in'
import { currentSupporter } from '#src/fans/require-supporter'
import { pageMetadata } from '#src/metadata'

import { GameCard } from './GameCard'
import { PageLogIn } from './inloggen/PageLogIn'
import { readFantestCard, readFjouwerCard, readPrognoseCard } from './read-game-cards'
import { readUitblinkerCard } from './uitblinker-card'

// Render on each request: the canonical URL comes from SITE_ENV, which the build doesn't know,
// and the page shows who is logged in.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/fans', 'Fans')

// The games in the order of their cards, each with the words of the intro and the reader.
const games = [
  { invitation: 'voorspel de uitslag', read: readPrognoseCard },
  { invitation: 'geef de spelers een cijfer', read: readUitblinkerCard },
  { invitation: 'kies de vier die jij opstelt', read: readFjouwerCard },
  { invitation: 'doe de Fantest', read: readFantestCard },
] as const

/**
 * The areas of the page (issue 1948): the heading on top, then a cell for each card, and the
 * links under them. From 52rem the cards stand in rows of two equal columns, in their order,
 * so the order of reading is the order on the screen; an odd last card stands on the left, with
 * the other half of its row empty. The card to log in has a row of its own, on the left, so the
 * games stand in the same place before and after logging in. On a phone and at 200% text one
 * column, in the same order. The space between the cards is the gap of the grid, across and
 * down.
 */
function areasOf(count: number, firstAlone: boolean) {
  const names = Array.from({ length: count }, (_, index) => `card-${index}`)
  const paired = firstAlone ? names.slice(1) : names
  const rows = Array.from(
    { length: Math.ceil(paired.length / 2) },
    (_, row) => `${paired[row * 2]} ${paired[row * 2 + 1] ?? '.'}`,
  )
  const alone = firstAlone ? [`${names[0]} .`] : []

  return { narrow: ['head', ...names, 'links'], wide: ['head head', ...alone, ...rows, 'links links'] }
}

/** "Voorspel de uitslag, geef de spelers een cijfer en doe de Fantest." */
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
 * The page Fans, the start of the chapter (issue 1646). It shows a card for each game, with
 * what is going on and, for a supporter who is logged in, what is theirs. A visitor without a
 * session first gets the way in: the card with the form to log in (#1660). A supporter who is
 * logged in gets one line of small text with the screen name of the session and a link to Mijn
 * account. After logging out (`?uitgelogd=1`) a Notice says so. After confirming a new account
 * (`?welkom=1`) another welcomes the supporter by the screen name of the session, and only in
 * the minutes after the account was made, so the address of the page doesn't show it again
 * later. The page never comes in a cache. On a wide screen the cards stand in rows of two
 * equal columns (issue 1948).
 */
export default async function FansPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // A visit of a supporter who is logged in counts: the session stays open another 90 days, and
  // the account keeps the day of the visit. The session also decides what the page shows: the
  // way in for a visitor, the line with the screen name for a supporter, and what is theirs on
  // the cards.
  const supporter = await currentSupporter()

  const { uitgelogd, welkom } = await searchParams
  const cards = (await Promise.all(games.map(({ read }) => read(supporter)))).filter((card) => card !== undefined)

  // The way in comes first, then the games in their order: one list, each card in a cell of its
  // own. The card to log in has a row of its own.
  const wayIn =
    supporter !== undefined ? null : (
      <PageLogIn card={2} key="inloggen" message="Log in om mee te doen." returnTo={logInPaths.home} />
    )
  const all = [wayIn, ...cards.map((card) => <GameCard key={card.game} {...card} />)].filter((card) => card !== null)

  return (
    <Page.Main areas={areasOf(all.length, wayIn !== null)} columns="equal">
      <Page.Cell area="head">
        <Heading level={1}>Fans</Heading>
        <Text appearance="intro">{introOf(games.map(({ invitation }) => invitation))}</Text>
        {uitgelogd === '1' ? <Notice>Je bent uitgelogd.</Notice> : null}
        {welkom === '1' && supporter !== undefined && justCreated(supporter.createdAt) ? (
          <Notice>Welkom, {supporter.screenName}. Je account is klaar en je blijft op dit apparaat ingelogd.</Notice>
        ) : null}
        {supporter === undefined ? null : (
          <Text appearance="meta">
            Je bent ingelogd als {supporter.screenName}. <Link href={`${fansPath}/mijn-account`}>Mijn account</Link>
          </Text>
        )}
      </Page.Cell>
      {all.map((card, index) => (
        <Page.Cell area={`card-${index}`} key={card.key}>
          {card}
        </Page.Cell>
      ))}
      <Page.Cell area="links">
        <Text appearance="meta">
          <Link href={rulesPath}>Spelregels van alle spellen</Link> ·{' '}
          <Link href="/privacy#account">Wat we bewaren als je een account hebt</Link>
        </Text>
      </Page.Cell>
    </Page.Main>
  )
}
