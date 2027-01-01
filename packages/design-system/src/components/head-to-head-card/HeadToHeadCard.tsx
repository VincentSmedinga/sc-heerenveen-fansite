import { type ComponentPropsWithoutRef, useId } from 'react'

import { CardLink } from '../card-link/CardLink'
import { Card } from '../card/Card'
import { dotted } from '../dot-line/DotLine'
import { Heading } from '../heading/Heading'
import { SplitBar } from '../split-bar/SplitBar'
import { Text } from '../text/Text'

export type HeadToHeadCardProps = Omit<ComponentPropsWithoutRef<'section'>, 'children'> & {
  /** The name of the club, as the page writes it. */
  club: string
  /** The page of the club. Without it the card has no link. */
  clubHref?: string | undefined
  /** One extra sentence for what stands out. It follows the bold one in its paragraph. */
  extra?: string | undefined
  /** The id of the heading, for a link to the card. Made up when left out. */
  headingId?: string
  /** For the line at the foot of the card: since when the card counts, for instance. */
  meta?: string | undefined
  /** A second sentence of that line, such as that matches of a season are missing. */
  note?: string | undefined
  /** The one sentence in bold. */
  sentence?: string | undefined
  /** The counts. They show as a bar with the numbers in it, and in words under it. */
  tally?: HeadToHeadTally | undefined
}

/** Our matches against a club: how many were won, drawn and lost. */
export type HeadToHeadTally = { drawn: number; lost: number; won: number }

/**
 * The small white card "Onderling": our matches against one club as a bar of won, drawn and
 * lost, the same counts in words, one sentence in bold with at most one
 * more after it, what was counted and a link to the page of the club. Each part is left out
 * when the page doesn't give it.
 */
export const HeadToHeadCard = ({
  club,
  clubHref,
  extra,
  headingId,
  meta,
  note,
  sentence,
  tally,
  ...props
}: HeadToHeadCardProps) => {
  const madeUpId = useId()
  const id = headingId ?? madeUpId

  return (
    <Card aria-labelledby={id} {...props}>
      <Heading id={id} level={2}>
        Onderling
      </Heading>
      {tally === undefined ? null : (
        <>
          <SplitBar
            numbers
            parts={[
              { count: tally.won, letter: 'W', tone: 'positive' },
              { count: tally.drawn, letter: 'G', tone: 'neutral' },
              { count: tally.lost, letter: 'V', tone: 'negative' },
            ]}
          />
          <Text appearance="meta">
            {dotted(`${tally.won} gewonnen · ${tally.drawn} gelijk · ${tally.lost} verloren`)}
          </Text>
        </>
      )}
      {sentence === undefined && extra === undefined ? null : (
        <Text>
          {sentence === undefined ? null : <strong>{sentence}</strong>}
          {sentence === undefined || extra === undefined ? null : ' '}
          {extra}
        </Text>
      )}
      {meta === undefined && note === undefined ? null : (
        <Card.Note>{[meta, note].filter((part) => part !== undefined).join(' ')}</Card.Note>
      )}
      {clubHref === undefined ? null : <CardLink href={clubHref}>{`Alles over ${club}`}</CardLink>}
    </Card>
  )
}
