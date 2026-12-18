import { Card, CardLink, ForumQuote, Heading, Link, List, Text } from '@fansite/design-system'

// The card "Wat supporters ervan vonden" on the page of a match (#2188): the quotes of forum
// members that an editor entered (#2187), each with its source. We keep and show nothing else
// of the forum: no avatar, no profile and no text of a post that nobody chose. The page loads
// nothing from the forum either: the links are plain links. The card is plain data in and
// markup out, so the preview in the admin (a client component) can show it too. The reading
// of the quotes is in `match-quotes-read.ts`.

/** What the card shows for a match: its quotes in the order entered, and the thread. */
export type MatchQuotes = { quotes: ShownQuote[]; thread: null | string }

/** A quote as the card shows it. */
export type ShownQuote = { screenName: string; text: string; url: string }

/** The link to the contact form with the subject "Een bericht laten verwijderen" chosen. */
export const removeQuoteHref = '/contact?onderwerp=verwijderen'

/**
 * The card: the heading, the quotes under each other in a list, the link to the whole thread
 * when an editor entered one, and the way to have a quote taken away. A preview in the admin
 * has a heading one level lower, since the page it is in has its own, and no anchor.
 */
export function MatchQuotesCard({ data, preview = false }: { data: MatchQuotes; preview?: boolean }) {
  const id = preview ? 'voorbeeld-citaten' : 'citaten'
  const level = preview ? 3 : 2

  return (
    <Card aria-labelledby={id}>
      {preview ? (
        <Heading id={id} level={level}>
          Wat supporters ervan vonden
        </Heading>
      ) : (
        <Heading anchor id={id} level={level}>
          Wat supporters ervan vonden
        </Heading>
      )}
      <List loose plain role="list">
        {data.quotes.map((quote) => (
          <List.Item key={quote.url}>
            <ForumQuote href={quote.url} screenName={quote.screenName}>
              {quote.text}
            </ForumQuote>
          </List.Item>
        ))}
      </List>
      {data.thread === null ? null : <CardLink href={data.thread}>Lees de hele draad op het forum</CardLink>}
      <Text appearance="meta">
        Staat jouw bericht hier en wil je dat het weg is? Laat het ons weten via{' '}
        <Link href={removeQuoteHref}>het contactformulier</Link>.
      </Text>
    </Card>
  )
}
