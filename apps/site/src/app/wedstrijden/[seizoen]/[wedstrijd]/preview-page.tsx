import type { ScheduledMatch } from '@fansite/db/match-records'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Link, type MatchHeaderFact, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { hasBegun } from '#src/fans/stories'
import { leagueResultsOfAllClubs } from '#src/last-five'
import { matchMeta, wikipediaUrl } from '#src/match-format'
import { MatchMetaLine } from '#src/match-meta-line'
import { getLeagueResults, getMatchData } from '#src/matches'
import { MatchFactsCard } from '#src/MatchPageView'
import {
  PreviewAcquaintancesCard,
  PreviewFormCard,
  PreviewHeader,
  PreviewNewsCard,
  PreviewScorersCard,
  PreviewStandingCard,
} from '#src/MatchPreviewViews'
import { seasonPageMetadata } from '#src/metadata'
import { getOldAcquaintances } from '#src/old-acquaintances'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace } from '#src/opponents'
import { pageAreas } from '#src/page-areas'
import { contentPage, type PageContent, withoutCards } from '#src/page-cards'
import { logFailedPart } from '#src/part-failure'
import { PredictionCrowdCard, readPredictionCrowd } from '#src/PredictionCrowdCard'
import { readPreviewHeadToHead } from '#src/preview-head-to-head'
import { scorersOf } from '#src/preview-scorers'
import { formsOf, standingSentenceOf, standingSliceOf } from '#src/preview-standing'
import { getPreviewMatch, getRecordAddresses, recordAddress } from '#src/record-data'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { readStories } from '#src/stories-read'
import { withBranch } from '#src/title'
import { TribuneCard } from '#src/TribuneCard'

import { headToHeadCard } from './match-page-parts'

// The page of a match that is still `scheduled` and has no record: the Voorbeschouwing. It has
// the address of the match, so once there is a record it is the page of the match (see
// `RecordPage`); until then it stays, also after the kick-off. Each part that comes after the
// header is a card of its own.

/** How many headlines the card Nieuws shows at most. */
const newsLimit = 3

/**
 * The match of the address and what the cards need, or what went wrong. A page that throws gets
 * an empty page with a 500 from Next.js, so the page catches the error and shows the error page
 * itself. `cache` makes the page and its metadata share one call per request.
 */
const loadPreview = cache(async (seizoen: string, wedstrijd: string) => {
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    return { kind: 'unknown' } as const
  }

  try {
    const found = await getPreviewMatch(season, wedstrijd)

    if (found === undefined) {
      return { kind: 'unknown' } as const
    }

    const [data, club, leagueResults] = await Promise.all([
      getMatchData(season),
      // Without the club the page stays up, without the cards that need it.
      getClubPage(found.clubSlug).catch((error: unknown) => {
        logFailedPart(`Could not read the club ${found.clubSlug}: ${reasonOf(error)}`)

        return undefined
      }),
      getLeagueResults(season),
    ])
    const headlines = club === undefined ? [] : await getClubNews(club)
    const { opponent } = found.match
    // The table is for a league match only: a cup match against a club of the league has none.
    const slice = found.match.competition === 'Eredivisie' ? standingSliceOf(data.standings, opponent) : undefined
    const forms = formsOf(leagueResultsOfAllClubs(data.matches, leagueResults), opponent)
    // Where our matches in the card Vorm link to. Without the pages of the season the card is
    // there without links.
    const addresses =
      forms.length > 0
        ? await getRecordAddresses(season).catch((error: unknown) => {
            logFailedPart(`Could not read the match pages of ${season} for the card Vorm: ${reasonOf(error)}`)

            return new Map<string, string>()
          })
        : new Map<string, string>()
    const headToHead = club === undefined ? undefined : await readPreviewHeadToHead(club, found.match, found.clubSlug)
    const scorers =
      club === undefined ? undefined : scorersOf(club.matches, found.match.home, new Set(await getSquadPersonIds()))
    const acquaintances = await getOldAcquaintances(found.clubSlug)
    const { stadiumId } = found.match
    // "Daar" is the place of the ground of the opponent, which only an away match needs.
    const place =
      scorers === undefined || found.match.home || stadiumId === null
        ? undefined
        : await getStadiumPlace(String(stadiumId))

    return {
      acquaintances,
      addresses,
      data,
      forms,
      found,
      headlines: headlines.slice(0, newsLimit),
      headToHead,
      kind: 'found',
      place,
      scorers,
      season,
      // The matches on this side, which Onze schutters counts.
      shownMatches: club?.matches.filter((counted) => counted.home === found.match.home),
      slice,
    } as const
  } catch (error) {
    console.error(`Could not read the match preview for ${matchesPath}/${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

/** The title and the description of the page, and its canonical address. Never indexed. */
export async function previewMetadata(seizoen: string, wedstrijd: string): Promise<Metadata> {
  const loaded = await loadPreview(seizoen, wedstrijd)

  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  if (loaded.kind === 'unknown') {
    return {}
  }

  const { clubSlug, match } = loaded.found
  const [first, second] = clubsOf(match)
  const day = longDay.format(new Date(`${match.matchDate}T00:00:00Z`))

  return {
    ...seasonPageMetadata(matchesPath, recordAddress(loaded.season, match.matchDate, clubSlug), {
      // The description says nothing about a result: there is none.
      description: `De voorbeschouwing van ${first} – ${second} op ${day}, ${match.competition}.`,
      title: `Voorbeschouwing ${first} – ${second}, ${day}`,
    }),
    // Never indexed: the page has no result, and the record has its own page.
    robots: { index: false },
  }
}

/** The two clubs in the order they are announced, the home club first. */
const clubsOf = (match: ScheduledMatch['match']) =>
  match.home ? ['sc Heerenveen', match.opponent] : [match.opponent, 'sc Heerenveen']

/**
 * The page of the Voorbeschouwing: the header, the facts, the earlier matches, the table, the
 * form, the old acquaintances, our scorers against the opponent on this side, the prediction,
 * the news about the opponent and the credit. On a phone the cards stand under each other in
 * that order, and on a wide screen the section from Details to Foarsizzing is the narrow
 * column beside Nieuws and the credit. Any other address is "niet gevonden".
 */
export async function PreviewPage({ season: seizoen, slug }: { season: string; slug: string }) {
  return contentPage(await readPreviewPage(seizoen, slug))
}

/** The cards and the page of `PreviewPage`, read once per request. */
export const readPreviewPage = cache(async (seizoen: string, slug: string): Promise<PageContent> => {
  const loaded = await loadPreview(seizoen, slug)

  if (loaded.kind === 'unknown') {
    return undefined
  }

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={`${matchesPath}/${seizoen}/${slug}`} />)
  }

  const {
    acquaintances,
    addresses,
    data,
    forms,
    found,
    headlines,
    headToHead,
    place,
    scorers,
    season,
    shownMatches,
    slice,
  } = loaded
  const { match } = found
  const now = new Date()
  const prediction = await readPredictionCrowd(match)
  // The stories of fans (#2232) are there from the kick-off on: only then can a fan write one.
  const stories = hasBegun(match, now) ? await readStories({ matchId: match.id }) : undefined
  const [first, second] = clubsOf(match)
  const facts = factsOf(match)
  const hasDetails = facts.length > 0
  const news = headlines.length > 0
  const standing = slice !== undefined && standingSentenceOf(data.standings, match.opponent) !== undefined
  const form = forms.length > 0
  const together = headToHead !== undefined
  const shooters = scorers !== undefined
  const known = acquaintances !== undefined
  // The cards of the narrow column are one section, so they stack by their own height. The
  // source order is the order on a phone: that section, Nieuws and the credit.
  const side =
    hasDetails || together || standing || form || known || shooters || prediction !== undefined || stories !== undefined
  const areas = pageAreas({ before: side ? ['side'] : [], main: [...(news ? ['news'] : []), 'source'] })

  // The links of the bar, in the order of the source, which is the order on a phone.
  const cards = [
    ...(facts.length === 0 ? [] : [{ id: 'details', label: 'Details' }]),
    ...(together ? [{ id: 'onderling', label: 'Onderling' }] : []),
    ...(standing ? [{ id: 'stand', label: 'Stand' }] : []),
    ...(form ? [{ id: 'vorm', label: 'Vorm' }] : []),
    ...(known ? [{ id: 'oude-bekenden', label: 'Oude bekenden' }] : []),
    ...(shooters ? [{ id: 'onze-schutters', label: 'Onze schutters' }] : []),
    ...(prediction === undefined ? [] : [{ id: 'prognose-supporters', label: 'Foarsizzing' }]),
    ...(stories === undefined ? [] : [{ id: 'tribune', label: 'Fan ’e tribune' }]),
    ...(news ? [{ id: 'nieuws', label: 'In het nieuws' }] : []),
  ]
  // Onderling and Onze schutters count back over earlier seasons, which are credited as well.
  const credit = await seasonsCredit({
    // Oude bekenden: the seasons the card names, and the article of the club.
    also: acquaintances?.seasons ?? [],
    articles:
      acquaintances === undefined
        ? []
        : [
            {
              href: wikipediaUrl(acquaintances.article.title, 'nl'),
              name: acquaintances.article.title,
              readAt: acquaintances.article.readAt,
            },
          ],
    seasons: [
      season,
      ...(headToHead?.counted.map((counted) => counted.season) ?? []),
      ...(shownMatches?.map((counted) => counted.season) ?? []),
    ],
    // Onze schutters marks who is in the squad of this season.
    squadSeasons: [seasonOf(now)],
  })
  const page = (
    <Page.Main areas={areas}>
      <Page.Cell area="head">
        <Text>
          <Link href={seasonAddress(matchesPath, season, seasonOf(now))} icon="arrow-left">
            Wedstrijden
          </Link>
        </Text>
        <PreviewHeader
          home={match.home}
          meta={<MatchMetaLine meta={matchMeta(match, now, false)} />}
          opponent={match.opponent}
          title={`${first} – ${second}`}
        />
      </Page.Cell>
      {side && (
        <Page.Section area="side" aria-label={sideName(hasDetails, together, stories !== undefined)}>
          <MatchFactsCard facts={facts} />
          {headToHeadCard(match.opponent, headToHead)}
          {standing && <PreviewStandingCard opponent={match.opponent} slice={slice} standings={data.standings} />}
          {form && <PreviewFormCard addresses={addresses} forms={forms} matches={data.matches} />}
          <PreviewAcquaintancesCard club={match.opponent} players={acquaintances?.players} />
          {shooters && (
            <PreviewScorersCard
              home={match.home}
              name={match.opponent}
              place={place}
              scorers={scorers}
              slug={found.clubSlug}
            />
          )}
          {prediction === undefined ? null : (
            <PredictionCrowdCard data={prediction} matchId={match.id} played={false} />
          )}
          {stories === undefined ? null : <TribuneCard place={{ season: seizoen, slug }} stories={stories} />}
        </Page.Section>
      )}
      {news && (
        <Page.Cell area="news">
          <PreviewNewsCard headlines={headlines} name={match.opponent} now={now} />
        </Page.Cell>
      )}
      <Page.Section area="source" aria-label="De bron">
        {credit}
      </Page.Section>
    </Page.Main>
  )

  return { cards, page }
})

/** The facts of the card Details: the stadium and the referee, when we have them. */
function factsOf(match: ScheduledMatch['match']): MatchHeaderFact[] {
  const facts: MatchHeaderFact[] = []

  if (match.stadium !== null) {
    facts.push({ label: 'Stadion', value: match.stadium })
  }

  if (match.referee !== null) {
    facts.push({ label: 'Scheidsrechter', value: match.referee })
  }

  return facts
}

/** The name of the narrow column for a screen reader: what stands in it. */
function sideName(details: boolean, together: boolean, stories: boolean) {
  const table = stories ? 'stand, vorm, Foarsizzing en stukjes' : 'stand, vorm en Foarsizzing'
  const rest = together ? `onderling, ${table}` : table

  return details ? `Details, ${rest}` : `${rest.charAt(0).toUpperCase()}${rest.slice(1)}`
}
