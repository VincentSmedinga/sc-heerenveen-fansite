import { Button, Card, Form, Heading, Notice, Strong, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import type { findReport } from '#src/beheer/match-reports'

import { FocusOnLoad } from '#src/FocusOnLoad'

import { reportNoticeAnchor } from './paths'

/** What the card says after an action, by the word in the address. */
const reportNotices: Record<string, { text: string; title: string }> = {
  'verslag-getoond': { text: 'Het geschreven verslag staat weer op de site.', title: 'Getoond' },
  'verslag-verborgen': { text: 'Het geschreven verslag staat niet meer op de site.', title: 'Verborgen' },
}

type Props = {
  /** The action that hides a report that is on the site, or shows a hidden one. */
  action: () => Promise<void>
  /** The word in the address (`gedaan`). */
  done: string | undefined
  report: NonNullable<Awaited<ReturnType<typeof findReport>>>
  /** The match, so the name of the button says which one it belongs to. */
  title: string
}

/**
 * The written report of a match in the admin (issue 2873): the whole text, whether it is on
 * the site, and one button that changes that. It is not the record with the line-ups and the
 * events.
 */
export function ReportCard({ action, done, report, title }: Props) {
  const notice = done === undefined ? undefined : reportNotices[done]
  const label = report.hidden ? 'Geschreven verslag tonen' : 'Geschreven verslag verbergen'

  return (
    <Card aria-labelledby="geschreven-verslag-kop">
      <Heading id="geschreven-verslag-kop" level={2}>
        Geschreven verslag
      </Heading>
      {notice === undefined ? null : (
        <>
          <Notice id={reportNoticeAnchor} tabIndex={-1}>
            <Strong>{notice.title}.</Strong> {notice.text}
          </Notice>
          <FocusOnLoad id={reportNoticeAnchor} />
        </>
      )}
      <Text>
        <Strong>{report.hidden ? 'Verborgen: het staat niet op de site.' : 'Staat op de site.'}</Strong>
      </Text>
      <Form action={action}>
        <Button aria-label={`${label} voor ${title}`} type="submit">
          {label}
        </Button>
      </Form>
      {report.parts.map((part) => (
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
