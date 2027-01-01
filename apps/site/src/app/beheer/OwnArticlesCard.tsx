import { Card, CardLink, Heading, Link, List, Text } from '@fansite/design-system'

import type { listRecentArticles } from '#src/beheer/articles'

import { dayWord } from '#src/beheer/dashboard/moments'
import { dayOf } from '#src/news'

import { articlePath } from './artikelen/paths'

const rowStyle = {
  alignItems: 'baseline',
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--hf-space-xs) var(--hf-space-s)',
  justifyContent: 'space-between',
} as const

type Article = Awaited<ReturnType<typeof listRecentArticles>>[number]

/** The card Jouw artikelen: what an author sees on the start of the admin. */
export function OwnArticlesCard({ articles, now }: { articles: readonly Article[]; now: Date }) {
  return (
    <Card aria-labelledby="jouw-artikelen-kop" surface="soft">
      <Heading id="jouw-artikelen-kop" level={2}>
        Jouw artikelen
      </Heading>
      {articles.length === 0 ? (
        <Text>Je hebt nog geen artikelen.</Text>
      ) : (
        <List lines role="list">
          {articles.map((article) => (
            <List.Item key={article.id} style={rowStyle}>
              <Link href={articlePath(article.id)}>{article.title}</Link>
              <Text appearance="meta" as="span">
                {stateOf(article, now)}
              </Text>
            </List.Item>
          ))}
        </List>
      )}
      <Card.Strip tone="blue">
        <CardLink href="/beheer/artikelen/nieuw">Artikel schrijven</CardLink>
        <CardLink href="/beheer/artikelen">Alle artikelen</CardLink>
      </Card.Strip>
    </Card>
  )
}

/** "concept, gisteren", "gepubliceerd 30 december" or "gepland voor 3 januari". */
function stateOf({ publishedAt, updatedAt }: Article, now: Date) {
  if (publishedAt === null) {
    return `concept, ${dayWord(dayOf(updatedAt), now)}`
  }

  const day = dayWord(dayOf(publishedAt), now)

  return publishedAt > now ? `gepland voor ${day}` : `gepubliceerd ${day}`
}
