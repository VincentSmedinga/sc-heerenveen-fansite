import type { PublicSeasonWikipediaPage } from '@fansite/db/queries'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import {
  AiLabel,
  CountryName,
  DotLine,
  Heading,
  KeyFigures,
  Link,
  Page,
  PlayerName,
  Text,
} from '@fansite/design-system'
import { notFound, permanentRedirect } from 'next/navigation'
import { type ReactNode } from 'react'

import type { RecordAddresses } from '#src/record-data'

import { cardPagesOf } from '#src/card-pages'
import { competitionMembers, competitionParam, leagueLabel, parseCompetition } from '#src/competition'
import { CompetitionLinks } from '#src/CompetitionSwitch'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { creditName, wikipediaUrl } from '#src/match-format'
import { sourceOf } from '#src/match-sources'
import { getMatchSeasons, getMatchSources } from '#src/matches'
import { seasonPageMetadata } from '#src/metadata'
import { getSourcePages, getSquadSourcePages, type SquadSourcePage } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { pageAreas } from '#src/page-areas'
import { logFailedPart } from '#src/part-failure'
import { playerRatingsListAddress } from '#src/player-address'
import { type AgainstMatch, againstNewestFirst, loadAgainstMatches } from '#src/player-against'
import { missingSeasonsOf, playerAsideOf } from '#src/player-aside'
import { type CareerMomentChoice, careerMoments } from '#src/player-career'
import { goalQuartersOf, howHePlayedOf, howPerMatchOf, playerRecordOf, seasonBarsOf } from '#src/player-charts'
import { playerDescription } from '#src/player-description'
import { hasWikipediaFact } from '#src/player-fixed-facts'
import { playerKeyFigures } from '#src/player-key-figures'
import { playerListLinks } from '#src/player-lists'
import { type PlayerMilestones, playerMilestonesOf } from '#src/player-milestones'
import { loadPlayerPage, playerAddress, type PlayerPage } from '#src/player-page'
import { loadPlayerPlaces, type PlayerPlaces } from '#src/player-places'
import { loadPlayerRatings, type PlayerRatings, shownMatches } from '#src/player-ratings'
import {
  completeGoalsOf,
  loadPlayerSeasonFacts,
  loadPlayerSeasons,
  playerCompetitionOptions,
  type PlayerSeason,
  playerSeasonsOf,
} from '#src/player-seasons'
import { playerShareImage } from '#src/player-share-image'
import { playerShortcutsOf } from '#src/player-shortcuts'
import { PlayerAgainstCard } from '#src/PlayerAgainstCard'
import { PlayerAside as PlayerAsideColumn } from '#src/PlayerAside'
import { PlayerCareerCard } from '#src/PlayerCareerCard'
import { PlayerHowCard, PlayerQuartersCard, PlayerRecordCard, PlayerSeasonBarsCard } from '#src/PlayerChartsCards'
import { PlayerMilestonesCard } from '#src/PlayerMilestonesCard'
import { PlayerPlacesCard } from '#src/PlayerPlacesCard'
import { PlayerRatingsCard } from '#src/PlayerRatingsCard'
import { PlayerSeasonsCard } from '#src/PlayerSeasonsCard'
import { getRecordAddressesInTurn } from '#src/record-addresses-in-turn'
import { playerGoalsPath, playerPlayingTimePath, playersPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { seasonAddress } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { readStories as readFanStories } from '#src/stories-read'
import { withBranch } from '#src/title'
import { TribuneCard } from '#src/TribuneCard'

/**
 * The title and description of the page of a player. Code makes the description
 * (`playerDescription`), and it never has his date of birth. An unknown player has none: the
 * page is "niet gevonden".
 */
export async function playerMetadata(slug: string): Promise<Metadata> {
  const loaded = await loadPlayerPage(slug)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }
  if (loaded.kind !== 'found') {
    return {}
  }

  const { page } = loaded
  const metadata = seasonPageMetadata(playersPath, playerAddress(page.slug), {
    description: playerDescription(page, await readCompleteGoals(page)),
    title: `${page.name} – Spelers`,
  })
  // A shared link shows his own picture (#2902), or the shield when we can't say what is on it.
  const image = await playerShareImage(page)

  return image === undefined ? metadata : { ...metadata, openGraph: { ...metadata.openGraph, images: [image] } }
}

/**
 * The page of a player of our club (#1079): a link back to Spelers, his name as the heading
 * (`PlayerName`) with one line beside it, under it on a phone: his line, country and year and
 * place of birth. Then the key figures of his line (#1083), the table Per seizoen (#1082), his
 * career (#1084), the charts (#1085) and the credit. An old address leads to the address of
 * now (308), and an address of nobody, or of a player of an opponent, is "niet gevonden". The
 * blocks of #1082 to #1085 come between the seasons and the end of the column. The side column
 * (#1086) has more figures, the card Fan ’e tribune (#2233) and, at the bottom, the credit. The
 * card Cijfers van de fans (#1466) stands after the seasons, when he has ratings to show.
 * The card Mijlpalen (#2475) stands right after Per seizoen, when it has a certain row.
 */
export async function PlayerPageView({ searchParams, slug }: { searchParams: Promise<SearchParams>; slug: string }) {
  const competition = parseCompetition((await searchParams)[competitionParam])

  if (competition === undefined) {
    notFound()
  }

  const loaded = await loadPlayerPage(slug)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'moved') {
    permanentRedirect(playerAddress(loaded.slug))
  }
  if (loaded.kind === 'error') {
    return <ServerError retryHref={playerAddress(slug)} />
  }

  const { page } = loaded
  const seasons = await readSeasons(page)
  // The table Per seizoen and the card Basis of bank follow the choice (#1103,
  // #1880); a page with nothing to choose counts the same under both.
  const facts = seasons === undefined ? undefined : await readFacts(page)
  const options = facts === undefined ? [] : playerCompetitionOptions(facts)
  // A choice he has nothing in counts as `all`, so the card never shows an empty table.
  const chosen = options.includes(competition) ? competition : 'all'
  const only = competitionMembers(chosen)
  // The competitions he played or scored in, which name the league on the page.
  const competitions = [
    ...(facts?.appearances.map(({ match }) => match.competition) ?? []),
    ...(facts?.goals.map(({ competition: name }) => name) ?? []),
  ]
  const tableSeasons = only !== undefined && facts !== undefined ? playerSeasonsOf(facts, only) : seasons
  const keyFigures = seasons === undefined ? undefined : playerKeyFigures(seasons, page.line)
  const hasFigures = keyFigures !== undefined && keyFigures.figures.length > 0
  const current = seasonOf(new Date())
  // Mijlpalen counts every competition, like Loopbaan, which leaves out what it says (#2475).
  const milestones =
    facts === undefined ? undefined : playerMilestonesOf(facts, page.line, current, page.inSquadNow === true)
  const milestoneAddresses = await readMatchAddresses(
    milestones?.rows.flatMap((row) => ('match' in row ? [row.match.season] : [])) ?? [],
  )
  const career = seasons === undefined ? undefined : await readCareer(seasons, current, milestones?.shown)
  const ratings = seasons === undefined ? undefined : await readRatings(page)
  const ratingAddresses = await readMatchAddresses(
    ratings === undefined ? [] : shownMatches(ratings, page.inSquadNow === true).map(({ season }) => season),
  )
  const against = await readAgainst(page)
  const againstAddresses = await readMatchAddresses(against?.map(({ season }) => season) ?? [])
  const stories = await readFanStories({ personId: page.personId })
  const aside = playerAsideOf(seasons ?? [], facts ?? {}, page.line)
  const places = seasons === undefined ? undefined : await readPlaces(page)
  // His cards of matches without a record come from the pages of those seasons (#2730).
  const cardArticles = cardPagesOf(facts?.unrecordedCards?.map(({ match }) => match.season) ?? [])
  const credit = await readPlayerCredit(page, against, facts?.fromStatsApi === true, factsArticleOf(page), cardArticles)

  // The choice between all the matches and the Eredivisie, only where there is one to make.
  const switchAddress = options.length > 0 ? playerAddress(page.slug) : undefined
  // The cards that don't follow that choice say so (#2705).
  const hasChoice = switchAddress !== undefined

  const seasonBars = seasons === undefined ? undefined : seasonBarsOf(seasons, page.line)
  const goalQuarters = seasons === undefined ? undefined : goalQuartersOf(seasons)
  const record = seasons === undefined ? undefined : playerRecordOf(seasons, page.line === 'doelman')
  // Basis of bank follows the choice, like the table Per seizoen (#1880).
  const how = tableSeasons === undefined ? undefined : howHePlayedOf(tableSeasons)
  // Its rows with a bar per match follow the choice too (#2008).
  const perMatch = how === undefined || facts === undefined ? undefined : howPerMatchOf(facts, chosen)

  const line = factParts(page)

  // The seasons of the charts link to the page about their subject (#2649).
  const seasonsWithPage = await readSeasonsWithPage(playerAddress(page.slug))
  const subjectLink = (path: string, prefix: 'Doelpunten van' | 'Speeltijd van') => ({
    href: subjectSeasonHref({ competition: chosen, current, path, seasons: seasonsWithPage }),
    prefix,
  })
  const timeLink = subjectLink(playerPlayingTimePath, 'Speeltijd van')

  return (
    <>
      <Page.Main
        areas={pageAreas({
          after: ['side'],
          back: true,
          headInMain: true,
          main: [
            ...(hasFigures ? ['figures'] : []),
            ...(seasons === undefined ? [] : ['seasons']),
            ...(milestones === undefined ? [] : ['milestones']),
            ...(ratings === undefined ? [] : ['ratings']),
            ...(seasons === undefined || career === undefined ? [] : ['career']),
            ...(against === undefined ? [] : ['against']),
            ...(how === undefined ? [] : ['how']),
          ],
          toolbar: switchAddress !== undefined,
        })}
      >
        <Page.Back>
          <Text>
            <Link href={playersPath} icon="arrow-left">
              Spelers
            </Link>
          </Text>
        </Page.Back>
        <Page.Cell area="head">
          {/* The facts stand close under the name, as the meta of the page does. The introduction
              keeps a large space above it, under the facts or else under the name. */}
          <Heading
            className={line.length === 0 && page.introduction !== undefined ? 'hf-space-end-l' : 'hf-space-end-s'}
            level={1}
          >
            <PlayerName givenName={page.nameParts.givenName} surname={page.nameParts.surname} />
          </Heading>
          <PlayerFacts className={page.introduction === undefined ? undefined : 'hf-space-end-l'} parts={line} />
          {page.introduction === undefined ? null : (
            <Text>
              {unbroken(page.introduction.text)} <AiLabel />
            </Text>
          )}
          <FailedPartNotice />
        </Page.Cell>
        {switchAddress === undefined ? null : (
          <Page.Toolbar>
            <CompetitionLinks
              address={switchAddress}
              competition={chosen}
              league={leagueLabel(competitions)}
              options={options}
            />
          </Page.Toolbar>
        )}
        {!hasFigures ? null : (
          <Page.Cell area="figures">
            <KeyFigures aria-label="Kerngetallen" compact figures={keyFigures.figures} />
            <Text appearance="meta">{keyFigures.note}</Text>
          </Page.Cell>
        )}
        {seasons === undefined ? null : (
          <Page.Cell area="seasons">
            <PlayerSeasonsCard
              address={(season) => seasonAddress(playersPath, season, current)}
              competition={chosen}
              competitions={competitions}
              goalkeeper={page.line === 'doelman'}
              links={facts === undefined ? [] : playerListLinks(facts, page.line, page.slug, chosen)}
              name={page.name}
              oldestFirst={page.inSquadNow !== true}
              seasons={tableSeasons ?? seasons}
            />
          </Page.Cell>
        )}
        {milestones === undefined ? null : (
          <Page.Cell area="milestones">
            <PlayerMilestonesCard
              hasChoice={hasChoice}
              matchHref={({ competition, round, season }) =>
                milestoneAddresses.get(season)?.get(`${competition}|${round}`)
              }
              milestones={milestones}
            />
          </Page.Cell>
        )}
        {ratings === undefined ? null : (
          <Page.Cell area="ratings">
            <PlayerRatingsCard
              allHref={playerRatingsListAddress(page.slug)}
              hasChoice={hasChoice}
              inSquadNow={page.inSquadNow === true}
              matchHref={({ competition, round, season }) =>
                ratingAddresses.get(season)?.get(`${competition}|${round}`)
              }
              name={page.name}
              ratings={ratings}
            />
          </Page.Cell>
        )}
        {seasons === undefined || career === undefined ? null : (
          <Page.Cell area="career">
            <PlayerCareerCard
              hasChoice={hasChoice}
              options={{ ...career, oldestFirst: page.inSquadNow !== true }}
              seasons={seasons}
            />
          </Page.Cell>
        )}
        {against === undefined ? null : (
          <Page.Cell area="against">
            <PlayerAgainstCard
              hasChoice={hasChoice}
              matches={against}
              matchHref={({ competition, round, season }) =>
                againstAddresses.get(season)?.get(`${competition}|${round}`)
              }
              name={page.name}
              seasons={(seasons ?? []).map(({ season }) => season)}
            />
          </Page.Cell>
        )}
        {how === undefined ? null : (
          <Page.Cell area="how">
            <PlayerHowCard how={how} perMatch={perMatch} seasonLink={timeLink} />
          </Page.Cell>
        )}
        <PlayerAsideColumn
          aside={aside}
          charts={
            <>
              {seasonBars === undefined ? null : (
                <PlayerSeasonBarsCard
                  bars={seasonBars}
                  hasChoice={hasChoice}
                  seasonLink={seasonBars.kind === 'goals' ? subjectLink(playerGoalsPath, 'Doelpunten van') : timeLink}
                />
              )}
              {goalQuarters === undefined ? null : (
                <PlayerQuartersCard
                  hasChoice={hasChoice}
                  inSquadNow={page.inSquadNow === true}
                  quarters={goalQuarters}
                />
              )}
            </>
          }
          credit={credit}
          hasChoice={hasChoice}
          places={
            places === undefined ? null : (
              <PlayerPlacesCard hasChoice={hasChoice} missing={missingSeasonsOf(seasons ?? [])} places={places} />
            )
          }
          record={record === undefined ? null : <PlayerRecordCard hasChoice={hasChoice} record={record} />}
          stories={stories === undefined ? null : <TribuneCard place={{ player: page.slug }} stories={stories} />}
        />
      </Page.Main>
    </>
  )
}

/**
 * The bar of the page of a player (see `playerShortcutsOf`). A choice that the page doesn't
 * know, a player nobody has, an address that moved and a page that can't read its data have no
 * cards to jump to, so there is no bar. The readings are the page's own, cached, so this costs
 * no query. The links stay on the page, so they keep the choice.
 */
export async function playerShortcuts({ searchParams, slug }: { searchParams: Promise<SearchParams>; slug: string }) {
  const competition = parseCompetition((await searchParams)[competitionParam])

  if (competition === undefined) {
    return null
  }

  const loaded = await loadPlayerPage(slug)

  if (loaded.kind !== 'found') {
    return null
  }

  const seasons = await readSeasons(loaded.page)
  const ratings = seasons === undefined ? undefined : await readRatings(loaded.page)
  const facts = seasons === undefined ? undefined : await readFacts(loaded.page)
  const against = (await readAgainst(loaded.page)) !== undefined
  // The card Basis of bank follows the choice, as on the page.
  const options = facts === undefined ? [] : playerCompetitionOptions(facts)
  const only = competitionMembers(options.includes(competition) ? competition : 'all')
  const how =
    seasons !== undefined &&
    howHePlayedOf(only === undefined || facts === undefined ? seasons : playerSeasonsOf(facts, only)) !== undefined
  const milestones =
    facts !== undefined &&
    playerMilestonesOf(facts, loaded.page.line, seasonOf(new Date()), loaded.page.inSquadNow === true) !== undefined
  const places = seasons !== undefined && (await readPlaces(loaded.page)) !== undefined
  const items =
    seasons === undefined
      ? []
      : playerShortcutsOf(
          seasons,
          loaded.page.line,
          ratings !== undefined,
          against,
          how,
          milestones,
          loaded.page.inSquadNow === true,
          places,
        )

  return items.length === 0 ? null : <Page.Shortcuts items={items} label="Op deze pagina:" />
}

/**
 * The addresses of the matches of some seasons, by season. A season whose matches could not be
 * read has none, so its matches show without a link (the error is logged).
 */
export async function readMatchAddresses(seasons: Iterable<string>) {
  const addresses = new Map<string, RecordAddresses>()

  await Promise.all(
    [...new Set(seasons)].map(async (season) => {
      try {
        addresses.set(season, await getRecordAddressesInTurn(season))
      } catch (error) {
        logFailedPart(`Could not read the matches of ${season} for the page of a player: ${reasonOf(error)}`)
      }
    }),
  )

  return addresses
}

/**
 * The credit: Wikipedia with his article and the pages of the matches and the squads of his
 * seasons, and of the seasons he played against us (#2168), with the licence of our data and
 * the sources of the matches of those seasons (`sourceOf`). For a player whose article was
 * not read yet the time of reading is that of the other pages. When he stood in a record of
 * TheStatsAPI the credit names it, and the licence is only for the results and goals (#2177).
 * Without an article the seasons alone are credited, and without any page there is no credit.
 * When the pages of the seasons can't be read, his article is credited and the log says so.
 * `factsArticle` is the Dutch article behind a fact of his text (#2553), credited once, and
 * `cardArticles` are the season pages of the cards of a list (#2729, #2731).
 */
export async function readPlayerCredit(
  page: PlayerPage,
  against: AgainstMatch[] | undefined,
  fromStatsApi: boolean,
  factsArticle?: string,
  // The pages of the seasons on Wikipedia where cards on the page come from (#2729).
  cardArticles: readonly { language: 'en' | 'nl'; season: string; title: string }[] = [],
) {
  const seasons = [...new Set([...page.seasons, ...(against?.map(({ season }) => season) ?? [])])]
  const { readAt, wikipedia } = page
  let pages: PublicSeasonWikipediaPage[] = []
  let squadPages: SquadSourcePage[] = []
  let sources: Awaited<ReturnType<typeof getMatchSources>> = []

  try {
    ;[pages, squadPages, sources] = await Promise.all([getSourcePages(), getSquadSourcePages(), getMatchSources()])
  } catch (error) {
    logFailedPart(`Could not read the pages of the seasons for ${playerAddress(page.slug)}: ${reasonOf(error)}`)
  }

  const articles =
    wikipedia === undefined
      ? []
      : [{ href: wikipediaUrl(wikipedia.title, wikipedia.language), name: wikipedia.title, readAt }]

  if (factsArticle !== undefined) {
    const href = wikipediaUrl(factsArticle, 'nl')

    if (articles.every((article) => article.href !== href)) {
      // Two links with the same words to two pages need telling apart.
      const clash = articles.some((article) => article.name === factsArticle)

      articles.push({ href, name: clash ? `${factsArticle} (Nederlandse Wikipedia)` : factsArticle, readAt: undefined })
    }
  }

  // A page that is listed with the seasons keeps its name and the moment it was read there.
  const seasonHrefs = new Set(
    pages.filter((one) => seasons.includes(one.season)).map((one) => wikipediaUrl(one.title, one.language)),
  )

  for (const { language, season, title } of cardArticles) {
    const href = wikipediaUrl(title, language)

    if (!seasonHrefs.has(href) && articles.every((article) => article.href !== href)) {
      articles.push({ href, name: creditName({ kind: 'matches', language, title }, season), readAt: undefined })
    }
  }

  return (
    <OpponentsCredit
      articles={articles}
      data="spelersgegevens"
      edited={page.edited}
      fromStatsApi={fromStatsApi}
      pages={pages}
      seasons={seasons}
      source={sourceOf(sources.filter((match) => seasons.includes(match.season)))}
      squad={{ pages: squadPages, seasons: page.seasons }}
    />
  )
}

/**
 * The seasons that have a page, those with matches, or none when they could not be read (the
 * error is logged, and the seasons stay plain text).
 */
export async function readSeasonsWithPage(address: string): Promise<readonly string[]> {
  try {
    return await getMatchSeasons()
  } catch (error) {
    logFailedPart(`Could not read the seasons for ${address}: ${reasonOf(error)}`)

    return []
  }
}

/**
 * One line under the name: the line, the flag with the country in words (`CountryName`), and
 * the place, year and age: "Herten, 2003 · 22 jaar". A part we do not know is left out with
 * its separator.
 */
function factParts(page: PlayerPage): ReactNode[] {
  // "Herten, 2003 · 22 jaar": the place and the year together, then the age. The full date of
  // birth is never shown. A death is plain: "Herten, 1950–2020", and a screen reader hears
  // the words and not the dash (#1147).
  const years =
    page.birthYear === undefined
      ? undefined
      : page.deathYear === undefined
        ? page.birthYear
        : `${page.birthYear}–${page.deathYear}`
  // Without a year of birth the place cannot stand next to the years: "Herten, overleden in
  // 2020" would read as the place of death. The words are the same for everyone.
  const diedOnly =
    page.birthYear === undefined && page.deathYear !== undefined
      ? `${page.birthPlace === undefined ? '' : `geboren in ${page.birthPlace}, `}overleden in ${page.deathYear}`
      : undefined
  const born =
    diedOnly ??
    (page.bornLongAgo
      ? `geboren in ${page.birthYear}`
      : [page.birthPlace, years].filter((part) => part !== undefined).join(', '))
  const spoken =
    page.deathYear === undefined || page.birthYear === undefined
      ? undefined
      : [page.birthPlace, `geboren in ${page.birthYear}`, `overleden in ${page.deathYear}`]
          .filter((part) => part !== undefined)
          .join(', ')
  const parts: ReactNode[] = [
    lineName(page.line),
    page.country === undefined ? undefined : <CountryName country={page.country} />,
    born === '' ? undefined : spoken === undefined ? (
      born
    ) : (
      <>
        <Text aria-hidden="true" as="span">
          {born}
        </Text>
        <Text as="span" className="hf-visually-hidden">
          {spoken}
        </Text>
      </>
    ),
    page.birthYear === undefined || page.age === undefined ? undefined : `${page.age} jaar`,
  ].filter((part) => part !== undefined)

  // Only the first part starts with a capital: "Aanvaller" or, alone, the place.
  if (typeof parts[0] === 'string') {
    parts[0] = `${parts[0].charAt(0).toUpperCase()}${parts[0].slice(1)}`
  }

  return parts
}

/**
 * The Dutch article his page has to credit for its text: that of his fixed facts, when he has a
 * text and one of them comes from Wikipedia alone (#2553).
 */
function factsArticleOf({ fixedFacts, introduction }: PlayerPage) {
  return introduction !== undefined && fixedFacts !== undefined && hasWikipediaFact(fixedFacts)
    ? fixedFacts.article
    : undefined
}

/** The line of a player as a word with a capital, such as `Aanvaller`. */
function lineName(line: PlayerPage['line']) {
  return line === undefined ? undefined : `${line.charAt(0).toUpperCase()}${line.slice(1)}`
}

function PlayerFacts({ className, parts }: { className?: string | undefined; parts: ReactNode[] }) {
  return parts.length === 0 ? null : (
    <Text className={className}>
      <DotLine parts={parts} />
    </Text>
  )
}

/**
 * The matches he played against us (#1545), the newest first, or undefined when there are none
 * or they could not be read (the error is logged, and the card goes on without them).
 */
async function readAgainst(page: PlayerPage): Promise<AgainstMatch[] | undefined> {
  try {
    return againstNewestFirst(await loadAgainstMatches(page.personId))
  } catch (error) {
    logFailedPart(
      `Could not read the matches against us of a player for ${playerAddress(page.slug)}: ${reasonOf(error)}`,
    )

    return undefined
  }
}

/**
 * What the career needs: the moment of each season, and the address of the page of the match
 * where it has one. A season whose matches could not be read has moments without a link, so
 * the career still shows (the error is logged).
 */
async function readCareer(
  seasons: readonly PlayerSeason[],
  current: string,
  shownElsewhere?: PlayerMilestones['shown'],
) {
  const moments = careerMoments(seasons, shownElsewhere)
  const addresses = await readMatchAddresses(moments.keys())

  return {
    current,
    matchHref: ({ competition, round, season }: CareerMomentChoice['match']) =>
      addresses.get(season)?.get(`${competition}|${round}`),
    moments,
    seasonHref: (season: string) => seasonAddress(playersPath, season, current),
  }
}

/** His goals for us when we have them all, for the description (#2444). */
async function readCompleteGoals(page: PlayerPage) {
  const facts = await readFacts(page)

  return facts === undefined ? undefined : completeGoalsOf(facts)
}

/** What the side column reads besides the seasons, or undefined when that failed (logged). */
async function readFacts(page: PlayerPage) {
  try {
    return await loadPlayerSeasonFacts(page.personId)
  } catch (error) {
    logFailedPart(`Could not read the side column of a player for ${playerAddress(page.slug)}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * Where he began on the pitch (#3078), or undefined when he has no such card: a goalkeeper, too
 * few starts, or a reading that failed (the error is logged, and the page goes on without it).
 */
async function readPlaces(page: PlayerPage): Promise<PlayerPlaces | undefined> {
  if (page.line === 'doelman') {
    return undefined
  }

  try {
    return await loadPlayerPlaces(page.personId)
  } catch (error) {
    logFailedPart(`Could not read the places of a player for ${playerAddress(page.slug)}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The ratings of supporters of the page (#1466), or undefined when there are none to show or
 * they could not be read (the error is logged, and the page goes on without the card).
 */
async function readRatings(page: PlayerPage): Promise<PlayerRatings | undefined> {
  try {
    return await loadPlayerRatings(page.personId)
  } catch (error) {
    logFailedPart(`Could not read the ratings of a player for ${playerAddress(page.slug)}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The figures per season, or undefined when they could not be read (the error is logged). */
async function readSeasons(page: PlayerPage): Promise<PlayerSeason[] | undefined> {
  try {
    return await loadPlayerSeasons(page.personId)
  } catch (error) {
    logFailedPart(`Could not read the seasons of a player for ${playerAddress(page.slug)}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * A text with its scores held together: a word joiner on both sides of a dash between two
 * figures, so "3–1" never breaks.
 */
function unbroken(text: string) {
  return text.replaceAll(/(\d)([-–])(?=\d)/gu, '$1\u2060$2\u2060')
}
