import { Button, Card, Form, Heading, Notice, Strong, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import type { findRecap } from '#src/beheer/match-recaps'

import { FocusOnLoad } from '#src/FocusOnLoad'

import { recapNoticeAnchor } from './paths'

/** What the card says after an action, by the word in the address. */
const recapNotices: Record<string, { text: string; title: string }> = {
  'verslag-getoond': { text: 'Het geschreven verslag staat weer op de site.', title: 'Getoond' },
  'verslag-verborgen': { text: 'Het geschreven verslag staat niet meer op de site.', title: 'Verborgen' },
}

type Props = {
  /** The action that hides a recap that is on the site, or shows a hidden one. */
  action: () => Promise<void>
  /** The word in the address (`gedaan`). */
  done: string | undefined
  recap: NonNullable<Awaited<ReturnType<typeof findRecap>>>
  /** The match, so the name of the button says which one it belongs to. */
  title: string
}

/**
 * The written record of a match in the admin (issue 2873): the whole text, whether it is on
 * the site, and one button that changes that. It is not the record with the line-ups and the
 * events.
 */
export function RecapCard({ action, done, recap, title }: Props) {
  const notice = done === undefined ? undefined : recapNotices[done]
  const label = recap.hidden ? 'Geschreven verslag tonen' : 'Geschreven verslag verbergen'

  return (
    <Card aria-labelledby="geschreven-verslag-kop">
      <Heading id="geschreven-verslag-kop" level={2}>
        Geschreven verslag
      </Heading>
      {notice === undefined ? null : (
        <>
          <Notice id={recapNoticeAnchor} tabIndex={-1}>
            <Strong>{notice.title}.</Strong> {notice.text}
          </Notice>
          <FocusOnLoad id={recapNoticeAnchor} />
        </>
      )}
      <Text>
        <Strong>{recap.hidden ? 'Verborgen: het staat niet op de site.' : 'Staat op de site.'}</Strong>
      </Text>
      <Form action={action}>
        <Button aria-label={`${label} voor ${title}`} type="submit">
          {label}
        </Button>
      </Form>
      {recap.parts.map((part) => (
        <Fragment key={part.heading}>
          <Heading level={3}>{part.heading}</Heading>
          {part.paragraphs.map((paragraph, index) => (
            // The text never changes while the page is open, so the place is a safe key.
            <Text key={index}>{paragraph}</Text>
          ))}
        </Fragment>
      ))}
    </Card>
  )
}
