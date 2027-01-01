import type { Metadata } from 'next'

import { ArticleCard, Card, CardLink, Heading, List, NewsItem, OpenGameCards, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import { FailedPartNotice } from '#src/FailedPartNotice'
import { logFailedPart } from '#src/part-failure'

import { getDiscussions } from '../discussions'
import { reviewBranch } from '../env'
import { reasonOf } from '../errors'
import { openGameCards } from '../fans/open-game-views'
import { loadOpenGames } from '../fans/open-games'
import { getHeadlines, headlineCount, headlinesOfTheWindow } from '../headlines'
import { getMatchData, type MatchData } from '../matches'
import { MatchesCard, StandingsCard } from '../MatchViews'
import { pageMetadata } from '../metadata'
import { dateTimeOf, dayOf, formatArticleDate, formatNewsTime } from '../news'
import { DiscussionsCard, EpisodesCard, loadArticle } from '../NewsCards'
import { pageAreas } from '../page-areas'
import { getLatestEpisodes } from '../podcasts'
import { getLiveRecords, getPreviewAddresses, getRecordAddresses } from '../record-data'
import { ServerError, serverErrorTitle } from '../ServerError'
import { withBranch } from '../title'

// Render on each request, so the build never reads the database. getHeadlines caches the list
// itself.
export const dynamic = 'force-dynamic'

/**
 * The matches and the league table of the current season, or undefined when the database can't
 * give them. The two blocks are extras, like the card of the article: the homepage shows the
 * news without them, and the log says why they are missing.
 */
async function loadMatches(): Promise<MatchData | undefined> {
  try {
    return await getMatchData()
  } catch (error) {
    logFailedPart(`Could not read the matches and the table for the homepage: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The addresses of the pages of the matches, of their Voorbeschouwing and of the ones that
 * are live, for the links of the lines of the card Wedstrijden, or undefined when the database
 * can't give them: the lines are then plain text, and the log says why.
 */
async function loadMatchLinks(data: MatchData | undefined) {
  if (data === undefined) {
    return undefined
  }

  try {
    const [recordAddresses, previewAddresses, liveRecords] = await Promise.all([
      getRecordAddresses(data.season),
      getPreviewAddresses(data.season),
      getLiveRecords(data.season, new Date()),
    ])

    return { liveRecords, previewAddresses, recordAddresses }
  } catch (error) {
    logFailedPart(`Could not read the pages of the matches for the homepage: ${reasonOf(error)}`)

    return undefined
  }
}

/** The name of the second column for a screen reader: what stands in it now. */
function sideLabel(hasMatches: boolean, hasGames: boolean) {
  const parts = [
    ...(hasMatches ? ['de wedstrijden', 'de stand'] : []),
    'het forum',
    ...(hasGames ? ['de spellen'] : []),
  ]
  const last = parts.pop() ?? ''
  const label = parts.length === 0 ? last : `${parts.join(', ')} en ${last}`

  return `${label.charAt(0).toUpperCase()}${label.slice(1)}`
}

/**
 * The newest headlines, the newest discussions of the forum and the newest podcast
 * episodes, and the newest article of the editors and the matches, or undefined when the
 * database can't give them. A page that throws gets an empty page with a 500 from Next.js, and
 * the text only after JavaScript runs. So this page catches the error and shows the error page
 * itself, in the HTML. `cache` makes the page and its metadata share one call per request.
 */
const loadContent = cache(async () => {
  try {
    const [headlines, discussions, episodes, article, matches, openGames] = await Promise.all([
      getHeadlines(),
      getDiscussions(),
      getLatestEpisodes(),
      loadArticle('the homepage'),
      loadMatches(),
      loadOpenGames(),
    ])

    const matchLinks = await loadMatchLinks(matches)

    return { article, discussions, episodes, headlines, matches, matchLinks, openGames }
  } catch (error) {
    console.error(`Could not read the headlines, discussions and episodes for the homepage: ${reasonOf(error)}`)

    return undefined
  }
})

export async function generateMetadata(): Promise<Metadata> {
  // A page that failed answers 200, so noindex keeps search engines from keeping it. The title
  // of the error page is the title alone, without the template of the layout: the slot of the
  // layout (@shortcuts) is a segment under it, which brings the template to this page too.
  return (await loadContent()) === undefined
    ? { robots: { index: false }, title: { absolute: withBranch(serverErrorTitle, reviewBranch()) } }
    : pageMetadata('/')
}

export default async function HomePage() {
  const content = await loadContent()

  if (content === undefined) {
    return <ServerError retryHref="/" />
  }

  const { article, discussions, episodes, headlines, matches, matchLinks, openGames } = content
  const now = new Date()
  const news = headlinesOfTheWindow(headlines, now)
  const games = openGameCards(openGames)

  return (
    <>
      <Page.Main
        areas={pageAreas({
          after: ['side'],
          head: false,
          main: ['article', 'news', 'podcasts'].slice(article === undefined ? 1 : 0),
        })}
      >
        {/* The logo just above already shows the name, so the h1 is for screen readers only.
            Every page has one h1. */}
        {article !== undefined && (
          <Page.Cell area="article">
            <Heading className="hf-visually-hidden" level={1}>
              sc Heerenveen Fansite
            </Heading>
            <FailedPartNotice />
            <ArticleCard
              date={formatArticleDate(article.publishedAt)}
              dateTime={dayOf(article.publishedAt)}
              href={`/redactie/${article.slug}`}
              intro={article.intro}
              title={article.title}
            />
          </Page.Cell>
        )}
        <Page.Cell area="news">
          {article === undefined && (
            <>
              <Heading className="hf-visually-hidden" level={1}>
                sc Heerenveen Fansite
              </Heading>
              <FailedPartNotice />
            </>
          )}
          <Card aria-labelledby="laatste-nieuws">
            <Heading id="laatste-nieuws" level={2}>
              Laatste nieuws
            </Heading>
            {news.items.length === 0 ? (
              <Text>We hebben nog geen nieuws gevonden. Kijk straks nog eens.</Text>
            ) : (
              <>
                <Text appearance="meta">{headlineCount(news.items.length, news.days)}</Text>
                <List role="list">
                  {news.items.map((item, index) => (
                    <List.Item key={index}>
                      <NewsItem
                        dateTime={dateTimeOf(item.publishedAt)}
                        headline={item.title}
                        href={item.url}
                        paywalled={item.paywalled}
                        source={item.sourceName}
                        time={formatNewsTime(item.publishedAt, now)}
                      />
                    </List.Item>
                  ))}
                </List>
              </>
            )}
            <CardLink href="/nieuws">Al het nieuws</CardLink>
          </Card>
        </Page.Cell>
        <Page.Cell area="podcasts">
          <EpisodesCard episodes={episodes} now={now} />
        </Page.Cell>
        <Page.Section area="side" aria-label={sideLabel(matches !== undefined, games.length > 0)}>
          {matches !== undefined && (
            <>
              <MatchesCard
                data={matches}
                liveRecords={matchLinks?.liveRecords}
                now={now}
                previewAddresses={matchLinks?.previewAddresses}
                recordAddresses={matchLinks?.recordAddresses}
              />
              <StandingsCard data={matches} now={now} />
            </>
          )}
          <DiscussionsCard discussions={discussions} now={now} />
          <OpenGameCards items={games} />
        </Page.Section>
      </Page.Main>
    </>
  )
}
