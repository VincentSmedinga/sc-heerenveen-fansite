import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import {
  BarList,
  Card,
  CardColumns,
  Heading,
  Link,
  Page,
  PlayerList,
  SegmentedLinks,
  Text,
} from '@fansite/design-system'
import { countByContinent } from '@fansite/shared/continents'
import { Fragment } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { DataLine } from '#src/DataLine'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { pageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import {
  byCountry,
  byLetter,
  countryAnchor,
  type CountryGroup,
  factsOf,
  getPlayersOverview,
  northernCountries,
  overviewCountryPath,
  overviewPath,
  type OverviewPlayer,
  type PlayersOverview,
} from '#src/players-overview'
import { playersPath } from '#src/season-page'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { withBranch } from '#src/title'

/** The two views of the overview. */
export type OverviewView = 'land' | 'naam'

const addressOf = (view: OverviewView) => (view === 'naam' ? overviewPath : overviewCountryPath)

/** The title, description and canonical address of a view. */
export async function overviewMetadata(view: OverviewView): Promise<Metadata> {
  const loaded = await load()

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  return pageMetadata(addressOf(view), view === 'naam' ? 'Alle spelers op naam' : 'Alle spelers op land')
}

/** What the overview reads, or that it went wrong: the page shows the error page itself. */
async function load(): Promise<{ kind: 'error' } | { kind: 'found'; overview: PlayersOverview }> {
  try {
    return { kind: 'found', overview: await getPlayersOverview() }
  } catch (error) {
    console.error(`Could not read the players for ${overviewPath}: ${reasonOf(error)}`)

    return { kind: 'error' }
  }
}

const letterAnchor = (letter: string) => `letter-${letter === '#' ? 'overig' : letter.toLowerCase()}`

const countText = (count: number) => `${count} ${count === 1 ? 'speler' : 'spelers'}`

/** The code of a country in the bar: two letters, and for the countries of the UK three. */
const codeOf = (country: string) => country.replace(/^GB-/u, '')

/**
 * The links of the bar under the header: a letter or a country for each section. The bar
 * shows at every width (the page is long on a desktop too). A country is its code, and a screen
 * reader hears the name after it.
 */
export async function overviewShortcuts(view: OverviewView) {
  const loaded = await load()

  if (loaded.kind === 'error') {
    return null
  }

  const { players } = loaded.overview
  const items =
    view === 'naam'
      ? byLetter(players).map(({ letter }) => ({ href: `#${letterAnchor(letter)}`, label: letter }))
      : byCountry(players).map((group) => ({
          href: `#${countryAnchor(group)}`,
          ...(group.country === undefined ? { label: 'Onbekend' } : { label: codeOf(group.country), name: group.name }),
        }))

  return items.length < 2 ? null : <Page.Shortcuts everyWidth items={items} label="Op deze pagina:" />
}

function Rows({ current, players }: { current: string; players: readonly OverviewPlayer[] }) {
  return (
    <PlayerList
      players={players.map((player) => ({
        facts: factsOf(player, current),
        href: player.slug === undefined ? undefined : `${playersPath}/${player.slug}`,
        key: String(player.id),
        rest: player.rest,
        surname: player.surname,
      }))}
    />
  )
}

function Section({
  anchor,
  children,
  count,
  title,
}: {
  anchor: string
  children: ReactNode
  count: number
  title: string
}) {
  return (
    <Card aria-labelledby={anchor}>
      <Heading id={anchor} level={2}>
        {title}{' '}
        <Text appearance="meta" as="span">
          {countText(count)}
        </Text>
      </Heading>
      {children}
    </Card>
  )
}

/**
 * On a country page the largest countries stand in the main column, the north and the
 * continents beside it, and the cards of the countries with the credit under both. The source
 * order is the order of reading: the largest countries, the north and the continents, the
 * countries, the credit.
 */
const countryAreas = {
  narrow: ['head', 'main', 'side', 'cards'],
  wide: ['head head', 'main side', 'cards cards'],
}

const biggest = 12
const biggestOnPhone = 8

/**
 * The overview of all players of sc Heerenveen (#1138): `/spelers/overzicht` by the letter of
 * the family name, and `/spelers/overzicht/land` by country. A person with a row in `players`
 * counts. The page reads the data on every request and shows the error page when it cannot.
 */
export async function OverviewPage({ view }: { view: OverviewView }) {
  const loaded = await load()

  if (loaded.kind === 'error') {
    return <ServerError retryHref={addressOf(view)} />
  }

  const { players, since } = loaded.overview
  const current = seasonOf(new Date())
  const total = players.length
  const countries = view === 'land' ? byCountry(players) : []
  // The Netherlands has about half of all players, so its card has a column of its own.
  const dutch = countries.find((group) => group.country === 'NL')
  const countrySection = (group: CountryGroup) => (
    <Section anchor={countryAnchor(group)} count={group.players.length} key={countryAnchor(group)} title={group.name}>
      <Rows current={current} players={group.players} />
    </Section>
  )
  const intro =
    view === 'naam'
      ? `Alle ${total} spelers die sinds ${since} in de selectie van sc Heerenveen stonden, op achternaam. Een voorvoegsel telt niet mee: Joost van Aken staat bij de A.`
      : `Alle ${total} spelers die sinds ${since} in de selectie van sc Heerenveen stonden, per land van de speler.`

  return (
    <>
      <Page.Main areas={view === 'land' ? countryAreas : pageAreas({})}>
        <Page.Cell area="head">
          <Page.Title>
            <Heading level={1}>Alle spelers</Heading>
          </Page.Title>
          <Text>{intro}</Text>
          <SegmentedLinks
            label="Hoe de spelers staan"
            options={[
              { href: overviewPath, label: 'Op naam', value: 'naam' },
              { href: overviewCountryPath, label: 'Op land', value: 'land' },
            ]}
            value={view}
          />
          <FailedPartNotice />
        </Page.Cell>
        {view === 'land' && (
          <>
            <Page.Cell area="main">
              <CountriesCard groups={countries} />
            </Page.Cell>
            <Page.Cell area="side">
              <NorthCard groups={countries} />
              <ContinentsCard players={players} />
            </Page.Cell>
          </>
        )}
        <Page.Section
          area={view === 'land' ? 'cards' : 'main'}
          aria-label={view === 'land' ? 'De spelers per land' : 'De spelers per letter'}
        >
          <CardColumns columns={3} lead={dutch && countrySection(dutch)}>
            {view === 'naam'
              ? byLetter(players).map(({ letter, players: group }) => (
                  <Section
                    anchor={letterAnchor(letter)}
                    count={group.length}
                    key={letter}
                    title={letter === '#' ? 'Overig' : letter}
                  >
                    <Rows current={current} players={group} />
                  </Section>
                ))
              : countries.filter((group) => group !== dutch).map(countrySection)}
            {await seasonsCredit({ wikidata: loaded.overview.wikidata === true })}
          </CardColumns>
        </Page.Section>
      </Page.Main>
    </>
  )
}

/**
 * The card with a bar for each of the six continents and how many players each has, the most
 * first. A player without a known country is in no continent: a line under the list says how
 * many there are.
 */
function ContinentsCard({ players }: { players: readonly OverviewPlayer[] }) {
  const { counts, unknown } = countByContinent(players.map((player) => player.country))

  return (
    <Card aria-labelledby="werelddelen">
      <Heading id="werelddelen" level={2}>
        Per werelddeel
      </Heading>
      <BarList rows={counts.map(({ count, name }) => ({ label: name, value: count }))} wide />
      {unknown > 0 && (
        <DataLine missing={[`Van ${unknown === 1 ? '1 speler is' : `${unknown} spelers is`} het land niet bekend.`]} />
      )}
    </Card>
  )
}

/** The card with a bar for each of the largest countries, and the others in one sentence. */
function CountriesCard({ groups }: { groups: readonly CountryGroup[] }) {
  const known = groups.filter((group) => group.country !== undefined)
  const shown = known.slice(0, biggest)
  const linkOf = (group: CountryGroup) => <Link href={`#${countryAnchor(group)}`}>{group.name}</Link>
  const others = (from: number) => known.slice(from).map(linkOf)
  const list = (items: readonly ReactNode[]) =>
    items.map((item, index) => (
      <Fragment key={index}>
        {index === 0 ? '' : index === items.length - 1 ? ' en ' : ', '}
        {item}
      </Fragment>
    ))

  return (
    <Card aria-labelledby="landen">
      <Heading id="landen" level={2}>
        De grootste landen
      </Heading>
      <BarList
        rows={shown.map((group, index) => ({
          label: linkOf(group),
          value: group.players.length,
          ...(index >= biggestOnPhone ? { wideOnly: true } : {}),
        }))}
        wide
      />
      {known.length > biggestOnPhone && (
        <Text>
          <Text as="span" className="hf-bar-list-narrow-only">
            En verder: {list(others(biggestOnPhone))}.
          </Text>
          {known.length > biggest && (
            <Text as="span" className="hf-bar-list-wide-only">
              En verder: {list(others(biggest))}.
            </Text>
          )}
        </Text>
      )}
    </Card>
  )
}

/** The card Ze komen uit het noorden: the players from the five countries of the north. */
function NorthCard({ groups }: { groups: readonly CountryGroup[] }) {
  const north = northernCountries.flatMap((code) => groups.filter((group) => group.country === code))
  const total = north.reduce((sum, group) => sum + group.players.length, 0)

  if (north.length === 0) {
    return null
  }

  const names = north.map((group) => group.name)

  return (
    <Card aria-labelledby="ze-komen-uit-het-noorden" surface="soft">
      <Heading id="ze-komen-uit-het-noorden" level={2}>
        Ze komen uit het noorden
      </Heading>
      <Text>
        {total} spelers uit {names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} en ${names.at(-1)}`}.
      </Text>
    </Card>
  )
}
