import { Card, Heading, Link, Strong, Text } from '@fansite/design-system'

import type { UpNext } from '#src/beheer/up-next'

import { clubsOf, whenOf } from '#src/beheer/match-line'

/**
 * The card Aan de beurt at the top of the sidebar of the list of the matches (issue 1992), a
 * strong card in every state (issue 2843): the match that is up, what it still lacks in words,
 * and one link with an arrow for the first step, named with the match for a screen reader. The
 * design system keeps links and buttons apart, so the step is a Link, in the blue strip at the
 * foot of the card (Card.Strip), under the line Daarna. A calm card has no link and names the
 * next match, with its day and kick-off. The card is a section labelled by its h2, before the
 * list in the order of reading and of the Tab key. It doesn't refresh by itself, not even
 * during a match.
 */
export function UpNextCard({ upNext }: { upNext: UpNext }) {
  const { action, heading, match, next, state, todo } = upNext
  const clubs = clubsOf(match)

  return (
    <Card aria-labelledby="aan-de-beurt-kop" surface="strong">
      <Heading id="aan-de-beurt-kop" level={2}>
        {heading}
      </Heading>
      <Text appearance="intro">
        <Strong>{heading === 'Alles is bij' ? `Volgende: ${clubs}` : clubs}</Strong>
      </Text>
      <Text appearance="meta">
        {action === undefined ? whenOf(match) : `${whenOf(match)} · ${match.competition}, ${match.round}`}
      </Text>
      {state === undefined ? null : <Text>{state}</Text>}
      {todo.length === 0 ? null : <Text>Nog te doen: {todo.join(', ')}.</Text>}
      {action === undefined ? <Text>De wedstrijdgegevens kun je vanaf de dag zelf invullen.</Text> : null}
      {action === undefined || next === undefined ? null : (
        <Text appearance="meta">
          Daarna: {clubsOf(next)}, {whenOf(next)}.
        </Text>
      )}
      {action === undefined ? null : (
        <Card.Strip tone="blue">
          <Link href={action.href} icon="arrow-right">
            {action.label}
            <Text as="span" className="hf-visually-hidden">
              : {clubs}
            </Text>
          </Link>
        </Card.Strip>
      )}
    </Card>
  )
}
