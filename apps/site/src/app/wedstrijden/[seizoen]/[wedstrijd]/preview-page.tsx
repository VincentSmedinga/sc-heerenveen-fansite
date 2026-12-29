import type { ScheduledMatch } from '@fansite/db/match-reports'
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
  PreviewHeadToHeadCard,
  PreviewNewsCard,
  PreviewScorersCard,
  PreviewStandingCard,
} from '#src/MatchPreviewViews'
import { seasonPageMetadata } from '#src/metadata'
import { getOldAcquaintances } from '#src/old-acquaintances'
import { getClubNews, getClubPage, getSquadPersonIds, getStadiumPlace, opponentsPath } from '#src/opponents'
import { pageAreas } from '#src/page-areas'
import { contentPage, type PageContent, withoutCards } from '#src/page-cards'
import { PredictionCrowdCard, readPredictionCrowd } from '#src/PredictionCrowdCard'
import { headToHeadOf } from '#src/preview-head-to-head'
import { scorersOf } from '#src/preview-scorers'
import { formsOf, standingSentenceOf, standingSliceOf } from '#src/preview-standing'
import { getMatchPages, getPreviewMatch, reportAddress } from '#src/report-data'
import { matchesPath } from '#src/season-page'
import { seasonAddress, seasonFromSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { readStories } from '#src/stories-read'
import { withBranch } from '#src/title'
import { TribuneCard } from '#src/TribuneCard'

// The page of a match that is still `scheduled` and has no report: the Voorbeschouwing. It has
// the address of the match, so once there is a report it is the page of the match (see
// `ReportPage`); until then it stays, also after the kick-off. Each part that comes after the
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
      getClubPage(found.clubSlug),
      getLeagueResults(season),
    ])
    const headlines = club === undefined ? [] : await getClubNews(club)
    const { opponent } = found.match
    // The table is for a league match only: a cup match against a club of the league has none.
    const slice = found.match.competition === 'Eredivisie' ? standingSliceOf(data.standings, opponent) : undefined
    const forms = formsOf(leagueResultsOfAllClubs(data.matches, leagueResults), opponent)
    // The head-to-head counts the matches on the side of this match only (#1315). "Daar" is the
    // place of the ground of the opponent, which only an away match needs.
    const headToHead = club === undefined ? undefined : headToHeadOf(club.matches, found.match.home)
    const pages = headToHead === undefined ? undefined : await getMatchPages(headToHead.last)
    const scorers =
      club === undefined ? undefined : scorersOf(club.matches, found.match.home, new Set(await getSquadPersonIds()))
    const acquaintances = await getOldAcquaintances(found.clubSlug)
    const { stadiumId } = found.match
    const place =
      (headToHead === undefined && scorers === undefined) || found.match.home || stadiumId === null
        ? undefined
        : await getStadiumPlace(String(stadiumId))

    return {
      acquaintances,
      // A club that has a page, and the page of this match can link to it.
      clubHref: club === undefined ? undefined : `${opponentsPath}/${found.clubSlug}`,
      data,
      forms,
      found,
      headlines: headlines.slice(0, newsLimit),
      headToHead,
      kind: 'found',
      pages,
      place,
      scorers,
      season,
      // The matches on this side, which Onderling and Onze schutters count.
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
    ...seasonPageMetadata(matchesPath, reportAddress(loaded.season, match.matchDate, clubSlug), {
      // The description says nothing about a result: there is none.
      description: `De voorbeschouwing van ${first} – ${second} op ${day}, ${match.competition}.`,
      title: `Voorbeschouwing ${first} – ${second}, ${day}`,
    }),
    // Never indexed: the page has no result, and the report has its own page.
    robots: { index: false },
  }
}

/** The two clubs in the order they are announced, the home club first. */
const clubsOf = (match: ScheduledMatch['match']) =>
  match.home ? ['sc Heerenveen', match.opponent] : [match.opponent, 'sc Heerenveen']

/**
 * The page of the Voorbeschouwing: the header, the table, the form, the old acquaintances, our
 * scorers against the opponent on this side, the prediction, the earlier matches, the news
 * about the opponent and the credit. On a phone the cards stand under each other in that
 * order, and on a wide screen the section with Stand, Vorm, Oude bekenden, Onze schutters and
 * Foarsizzing is the narrow column beside Onderling, Nieuws and the credit. Any other address
 * is "niet gevonden".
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
    clubHref,
    data,
    forms,
    found,
    headlines,
    headToHead,
    pages,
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
  // source order is the order on a phone: that section, Onderling, Nieuws and the credit.
  const side = hasDetails || standing || form || known || shooters || prediction !== undefined || stories !== undefined
  const areas = pageAreas({
    before: side ? ['side'] : [],
    main: [...(together ? ['headToHead'] : []), ...(news ? ['news'] : []), 'source'],
  })

  // The links of the bar, in the order of the source, which is the order on a phone.
  const cards = [
    ...(facts.length === 0 ? [] : [{ id: 'gegevens', label: 'Gegevens' }]),
    ...(standing ? [{ id: 'stand', label: 'Stand' }] : []),
    ...(form ? [{ id: 'vorm', label: 'Vorm' }] : []),
    ...(known ? [{ id: 'oude-bekenden', label: 'Oude bekenden' }] : []),
    ...(shooters ? [{ id: 'onze-schutters', label: 'Onze schutters' }] : []),
    ...(prediction === undefined ? [] : [{ id: 'prognose-supporters', label: 'Foarsizzing' }]),
    ...(stories === undefined ? [] : [{ id: 'tribune', label: 'Fan ’e tribune' }]),
    ...(together ? [{ id: 'onderling', label: 'Onderling' }] : []),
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
    seasons: [season, ...(shownMatches?.map((counted) => counted.season) ?? [])],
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
          opponentHref={clubHref}
          title={`${first} – ${second}`}
        />
      </Page.Cell>
      {side && (
        <Page.Section area="side" aria-label={sideName(hasDetails, stories !== undefined)}>
          <MatchFactsCard facts={facts} />
          {standing && <PreviewStandingCard opponent={match.opponent} slice={slice} standings={data.standings} />}
          {form && <PreviewFormCard forms={forms} />}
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
      {together && (
        <Page.Cell area="headToHead">
          <PreviewHeadToHeadCard
            headToHead={headToHead}
            home={match.home}
            name={match.opponent}
            pages={pages}
            place={place}
            slug={found.clubSlug}
          />
        </Page.Cell>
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

/** The facts of the card Gegevens: the stadium and the referee, when we have them. */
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
function sideName(details: boolean, stories: boolean) {
  const rest = stories ? 'stand, vorm, Foarsizzing en stukjes' : 'stand, vorm en Foarsizzing'

  return details ? `Gegevens, ${rest}` : `${rest.charAt(0).toUpperCase()}${rest.slice(1)}`
}
