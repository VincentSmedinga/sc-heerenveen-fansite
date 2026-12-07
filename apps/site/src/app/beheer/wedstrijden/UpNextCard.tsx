import { Card, Heading, Strong, Text } from '@fansite/design-system'

import type { UpNext } from '#src/beheer/up-next'

import { clubsOf, whenOf } from '#src/beheer/match-line'

import { StepButton } from './StepButton'

/**
 * The card Aan de beurt above the list of the matches (issue 1992): the match that is up, what
 * it still lacks in words, and one button for the first step, named with the match for a
 * screen reader. A calm card has no button and names the next match. It is a section labelled
 * by its h2, before the list in the order of reading and of the Tab key. It doesn't refresh by
 * itself, not even during a match.
 */
export function UpNextCard({ upNext }: { upNext: UpNext }) {
  const { action, heading, match, next, state, todo } = upNext
  const clubs = clubsOf(match)
  const meta = `${whenOf(match)} · ${match.competition}, ${match.round}`

  return (
    <Card aria-labelledby="aan-de-beurt-kop" surface={action === undefined ? 'default' : 'soft'}>
      <Heading id="aan-de-beurt-kop" level={2}>
        {heading}
      </Heading>
      <Text appearance="intro">
        <Strong>{heading === 'Alles is bij' ? `Volgende: ${clubs}` : clubs}</Strong>
      </Text>
      <Text appearance="meta">{meta}</Text>
      {state === undefined ? null : <Text>{state}</Text>}
      {todo.length === 0 ? null : <Text>Nog te doen: {todo.join(', ')}.</Text>}
      {action === undefined ? (
        <Text>Het verslag kan vanaf de dag zelf.</Text>
      ) : (
        <StepButton clubs={clubs} href={action.href} label={action.label} />
      )}
      {action === undefined || next === undefined ? null : (
        <Text appearance="meta">
          Daarna: {clubsOf(next)}, {whenOf(next)}.
        </Text>
      )}
    </Card>
  )
}
