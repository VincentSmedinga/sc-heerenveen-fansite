import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Button, Card, Form, Heading, Link, List, Notice, Page, Strong, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { matchPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findQuoteScreen } from '#src/beheer/match-quotes'
import { fullQuotesMessage, mostQuotes } from '#src/beheer/quote-fields'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { submitAddQuote, submitRemoveQuote, submitThread } from './actions'
import { AddQuoteForm } from './AddQuoteForm'
import { ThreadForm } from './ThreadForm'

// Render on each request: the quotes change with every editor.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Citaten van het forum' }

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** What the last action says, by the word in the address. */
const notices: Record<string, { text: string; title: string }> = {
  'al-weg': { text: 'Dat citaat was er niet meer. Er is niets veranderd.', title: 'Niets weggehaald' },
  'draad-gewist': { text: 'De link naar de draad is weg.', title: 'Link weggehaald' },
  'draad-ongewijzigd': { text: 'Dit was al de link naar de draad. Er is niets veranderd.', title: 'Niets veranderd' },
  'draad-opgeslagen': { text: 'De link naar de draad is bewaard.', title: 'Link bewaard' },
  toegevoegd: { text: 'Het citaat staat erbij.', title: 'Citaat toegevoegd' },
  weggehaald: { text: 'Het citaat is weg. Het staat nog wel in het logboek.', title: 'Citaat weggehaald' },
}

/** The start of a quote for the name of its button: this many characters, cut at a word. */
const nameLength = 40

// The quotes of forum members at one match: the link to its thread, the quotes that are there
// with a button to take each away, and the form that adds one, until the match has three. The
// page shows the quotes as plain text and loads nothing from the forum. What an editor does is
// in the log of the admin.
export default async function QuotesPage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const screen = id === undefined ? undefined : await findQuoteScreen(getDatabase().db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { match, quotes } = screen
  const { gedaan } = await searchParams
  const notice = typeof gedaan === 'string' ? notices[gedaan] : undefined
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`
  const full = quotes.length >= mostQuotes

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={matchPath(match.id)} icon="arrow-left">
            Terug naar de wedstrijd
          </Link>
        </Text>
        <Heading level={1}>Citaten van het forum: {clubs}</Heading>
        <Text appearance="meta">
          {match.competition}, {match.round} · {describeEntryKickoff(match)}
        </Text>
        <Text appearance="intro">
          De redactie voert pas citaten in zodra de forumregels zeggen dat berichten op de site mogen worden geciteerd.
          Je plakt een citaat zelf: wij bewaren alleen die tekst, de schermnaam van het lid en de link naar het bericht.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice>
            <Strong>{notice.title}.</Strong> {notice.text}
          </Notice>
        )}
        <Card aria-labelledby="draad-kop">
          <Heading id="draad-kop" level={2}>
            Draad op het forum
          </Heading>
          <ThreadForm
            action={submitThread.bind(null, match.id)}
            initial={match.forumThread ?? ''}
            key={`${match.id}-${match.forumThread ?? ''}`}
          />
        </Card>
        <Card aria-labelledby="citaten-kop">
          <Heading id="citaten-kop" level={2}>
            Citaten ({quotes.length} van {mostQuotes})
          </Heading>
          {quotes.length === 0 ? (
            <Text>Er zijn nog geen citaten.</Text>
          ) : (
            <Form action={submitRemoveQuote.bind(null, match.id)}>
              <List loose plain role="list">
                {quotes.map((quote) => (
                  <List.Item key={quote.id} style={{ overflowWrap: 'anywhere' }}>
                    <Text style={{ whiteSpace: 'pre-line' }}>“{quote.text}”</Text>
                    <Text appearance="meta">
                      {quote.screenName} ·{' '}
                      <Link href={quote.url} icon="external-link">
                        Naar het bericht van {quote.screenName} op het forum
                      </Link>
                    </Text>
                    <Button
                      appearance="danger"
                      aria-label={`Haal weg: citaat van ${quote.screenName}, ${startOf(quote.text)}`}
                      name="haal-weg"
                      size="small"
                      type="submit"
                      value={quote.id}
                    >
                      Haal weg
                    </Button>
                  </List.Item>
                ))}
              </List>
            </Form>
          )}
        </Card>
        <Card aria-labelledby="toevoegen-kop">
          <Heading id="toevoegen-kop" level={2}>
            Voeg een citaat toe
          </Heading>
          {full ? (
            <Text>{fullQuotesMessage}</Text>
          ) : (
            <AddQuoteForm action={submitAddQuote.bind(null, match.id)} key={`${match.id}-${gedaan ?? ''}`} />
          )}
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}

function startOf(text: string) {
  const flat = text.replaceAll(/\s+/gu, ' ')

  if ([...flat].length <= nameLength) {
    return flat
  }

  const cut = [...flat].slice(0, nameLength).join('')

  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 10))}…`
}
