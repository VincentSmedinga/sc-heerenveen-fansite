import type { Metadata } from 'next'

import { Card, Heading, List, NewsItem, Page, Pagination, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { getArchivePage } from '#src/archive'
import {
  archiveDescription,
  archiveHeading,
  archiveHref,
  archiveQuery,
  archiveTitle,
  parseArchiveQuery,
  type SearchParams,
} from '#src/archive-query'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { FilterForm } from '#src/FilterForm'
import { pageMetadata } from '#src/metadata'
import { dateTimeOf, formatNewsTime } from '#src/news'
import { EditorsCard, loadArticle } from '#src/NewsCards'
import { pageAreas } from '#src/page-areas'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { withBranch } from '#src/title'

// Render on each request, so the build never reads the database. getArchivePage caches the
// lists itself.
export const dynamic = 'force-dynamic'

// The two Frisian sources, which are chosen most; the others wait in "Meer bronnen" (#2546).
const firstSources = ['leeuwarder-courant', 'omrop-fryslan']

/**
 * The page that the address asks for, undefined when the database can't give it, or 'unknown'
 * when there is no such page. A page that throws gets an empty page with a 500 from Next.js,
 * and the text only after JavaScript runs. So this page catches the error and shows the error
 * page itself, in the HTML. `cache` makes the page and its metadata share one call per request;
 * its arguments are plain values, because `cache` compares objects by identity: the slugs are
 * a JSON text, so that an empty slug stays one. The article of the editors is an extra: when
 * it is missing, the page shows the headlines without its card.
 */
const loadPage = cache(async (sources: string, page: number) => {
  try {
    const [archive, article] = await Promise.all([
      getArchivePage(JSON.parse(sources) as string[], page),
      loadArticle('/nieuws'),
    ])

    return archive === undefined ? 'unknown' : { ...archive, article }
  } catch (error) {
    console.error(`Could not read the headlines for /nieuws: ${reasonOf(error)}`)

    return undefined
  }
})

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const { content, page } = await loadFor(searchParams)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (content === undefined) {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  const names = content.selected.map((item) => item.name)

  return pageMetadata(
    '/nieuws',
    archiveTitle(names, page),
    archiveQuery(
      content.selected.map((item) => item.slug),
      page,
    ),
    archiveDescription(names, page),
  )
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { chosen, content, page } = await loadFor(searchParams)

  if (content === undefined) {
    return <ServerError retryHref={archiveHref(chosen, page)} />
  }

  const { article, headlines, pageCount, selected, sources } = content
  const now = new Date()
  // The addresses of the pages are those of the sources that limit the list: all sources have
  // none, so the address of the list is the same however the visitor reached it.
  const slugs = selected.map((item) => item.slug)
  // With one source the name is the same on every line, and the heading says it.
  const showSource = selected.length !== 1

  const hasFilter = sources.length > 0
  const hasSide = article !== undefined
  // The filter stands before the list in the source, so on a narrow screen it sits above it.
  // The article comes after the list.
  const areas = pageAreas({ after: hasSide ? ['side'] : [], before: hasFilter ? ['filter'] : [] })

  return (
    <>
      <Page.Main areas={areas} columns="narrow-side">
        <Page.Cell area="head">
          <Heading level={1}>{archiveHeading(selected.map((item) => item.name))}</Heading>
          <FailedPartNotice />
        </Page.Cell>
        {hasFilter && (
          // A choice applies at once, and without JavaScript the form is a GET to this page. On
          // paper a filter does nothing, and the heading names the chosen sources, so the card
          // is on the screen only.
          <Page.Section area="filter" aria-label="Filter" className="hf-screen-only">
            <Card as="div" surface="warm">
              <FilterForm
                action="/nieuws"
                chosen={chosen}
                first={firstSources}
                heading={archiveHeading(selected.map((item) => item.name))}
                legend="Bronnen"
                name="bron"
                options={sources.map((item) => ({ label: item.name, value: item.slug }))}
              />
            </Card>
          </Page.Section>
        )}
        <Page.Cell area="main">
          <Card as="div">
            {headlines.length === 0 ? (
              <Text>We hebben nog geen nieuws gevonden.</Text>
            ) : (
              <List openTop role="list">
                {headlines.map((item, index) => (
                  <List.Item key={index}>
                    <NewsItem
                      dateTime={dateTimeOf(item.publishedAt)}
                      headline={item.title}
                      href={item.url}
                      paywalled={item.paywalled}
                      showSource={showSource}
                      source={item.sourceName}
                      time={formatNewsTime(item.publishedAt, now)}
                    />
                  </List.Item>
                ))}
              </List>
            )}
            {pageCount > 1 && (
              <Pagination
                current={page}
                label="Paginering"
                nextHref={page < pageCount ? archiveHref(slugs, page + 1) : undefined}
                previousHref={page > 1 ? archiveHref(slugs, page - 1) : undefined}
                total={pageCount}
              />
            )}
          </Card>
        </Page.Cell>
        {article !== undefined && (
          <Page.Section area="side" aria-label="De redactie">
            <EditorsCard article={article} now={now} />
          </Page.Section>
        )}
      </Page.Main>
    </>
  )
}

/**
 * The page for the address in the props, or the page "niet gevonden" when the address is wrong.
 */
async function loadFor(searchParams: Promise<SearchParams>) {
  const query = parseArchiveQuery(await searchParams)

  if (query === undefined) {
    notFound()
  }

  const content = await loadPage(JSON.stringify(query.sources), query.page)

  if (content === 'unknown') {
    notFound()
  }

  return { chosen: query.sources, content, page: query.page }
}
