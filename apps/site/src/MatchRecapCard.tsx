import { Card, Heading, Strong, Text } from '@fansite/design-system'
import { Fragment } from 'react'

// The card "Verslag" on the page of a match (#2872): the written report from the archive of
// the old fansite, the "recap". The texts are old and untrusted: they are plain text that
// React escapes, so nothing in them is read as HTML or becomes a link. No writer is named. The
// reading is in `match-recap-read.ts`.

/** The parts of the text. A part that we don't have is null. */
export type MatchRecapText = {
  conclusion: null | string
  firstHalf: null | string
  reactions: null | string
  secondHalf: null | string
  summary: null | string
}

/** The parts under the summary, in the order of the card, with their headings. */
const parts = [
  ['firstHalf', 'Eerste helft'],
  ['secondHalf', 'Tweede helft'],
  ['reactions', 'Reacties'],
  ['conclusion', 'Conclusie'],
] as const

/** The paragraphs of a text: every line break starts a new one. */
const paragraphsOf = (text: string) => text.split('\n').filter((line) => line.trim() !== '')

/**
 * The card: the summary as a lead, the parts under their headings and the line that says where
 * the text is from, with the season of the match. A match with only a summary has it as normal
 * text: there is nothing for it to lead. The text is never cut off or folded away.
 */
export function MatchRecapCard({ recap, season }: { recap: MatchRecapText; season: string }) {
  const sections = parts.flatMap(([part, heading]) => {
    const text = recap[part]

    return text === null ? [] : [{ heading, text }]
  })
  const lead = sections.length > 0

  return (
    <Card aria-labelledby="verslag">
      <Heading anchor id="verslag" level={2}>
        Verslag
      </Heading>
      {recap.summary === null
        ? null
        : paragraphsOf(recap.summary).map((paragraph, index) =>
            lead ? (
              <Text appearance="intro" key={index}>
                <Strong>{paragraph}</Strong>
              </Text>
            ) : (
              <Text key={index}>{paragraph}</Text>
            ),
          )}
      {sections.map(({ heading, text }) => (
        <Fragment key={heading}>
          <Heading level={3}>{heading}</Heading>
          {paragraphsOf(text).map((paragraph, index) => (
            <Text key={index}>{paragraph}</Text>
          ))}
        </Fragment>
      ))}
      <Text appearance="meta">{`Uit het archief van de Fansite, seizoen ${season}.`}</Text>
    </Card>
  )
}
