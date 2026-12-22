'use client'

import { Heading, Link, Page, Text } from '@fansite/design-system'
import { type MouseEvent, useDeferredValue, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { ReportSquadPlayer, ReportValues } from '#src/beheer/report-fields'

import { type ChangedRow, previewDataOf, type ReportPreviewMatch } from '#src/beheer/report-preview'
import { openReportChannel, type ToForm, type ToWindow } from '#src/beheer/report-window'
import { matchPageTitle, MatchPageView } from '#src/MatchPageView'

import { useReportForm } from './ReportForm'

/**
 * The link at the end of the toolbar to the preview in a window of its own, which follows the
 * form. Without JavaScript the link is not there, since nothing would follow. A plain click
 * opens a window rather than a tab; where the browser blocks that, the link itself opens.
 */
export function ReportWindowLink({ href }: { href: string }) {
  const { choices } = useReportForm()
  const live = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

  useReportWindowFeed()

  const openWindow = (event: MouseEvent<HTMLAnchorElement>) => {
    // A click with a modifier says where the reader wants the page.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }

    // A second click goes to the window that is open already, whatever the match: the window
    // loads the page of this match, and its channel is the one of this match.
    // eslint-disable-next-line baseline-js/use-baseline -- where it fails, the link opens it
    const opened = window.open(href, 'fansite-voorbeeld', 'popup,width=960,height=900')

    if (opened !== null) {
      event.preventDefault()
      opened.focus()
    }
  }

  return live && choices.preview !== undefined ? (
    <Text style={{ marginInlineStart: 'auto' }}>
      <Link href={href} icon="external-link" onClick={openWindow} rel="noopener" target="_blank">
        Voorbeeld in nieuw venster
      </Link>
    </Text>
  ) : null
}

/**
 * The page of the window: the preview alone. It follows the form of this match while one is
 * open in this browser, and shows the saved report otherwise. The line that says which is no
 * live region, and closing the window changes nothing in the form.
 */
export function ReportWindowPreview({
  formHref,
  match,
  matchId,
  saved,
  squad,
}: {
  formHref: string
  match: ReportPreviewMatch
  matchId: number
  /** The report as the server has it, for when no form is open. */
  saved: ReportValues
  squad: readonly ReportSquadPlayer[]
}) {
  const [followed, setFollowed] = useState<{ changed?: ChangedRow | undefined; open: boolean; values: ReportValues }>({
    open: false,
    values: saved,
  })
  const shown = useDeferredValue(followed)
  const data = previewDataOf(shown.values, match, squad, shown.changed)

  useEffect(() => {
    const channel = openReportChannel(matchId)

    if (channel === undefined) {
      return
    }

    const ask = () => channel.postMessage({ type: 'hello' } satisfies ToForm)

    channel.onmessage = ({ data }: MessageEvent<ToWindow>) => {
      if (data.type === 'values') {
        setFollowed({ changed: data.changed, open: true, values: data.values })
      } else {
        // Another window may still have the form of this match open.
        setFollowed({ open: false, values: data.saved })
        ask()
      }
    }
    ask()

    return () => channel.close()
  }, [matchId])

  return (
    <>
      <Page.Cell area="head">
        <Heading level={1}>Voorbeeld — Zo ziet de pagina eruit</Heading>
        {followed.open ? (
          <Text appearance="meta">Loopt mee met het formulier in je andere venster. Nog niet opgeslagen.</Text>
        ) : (
          <>
            <Text appearance="meta">Het formulier is niet open. Dit is het opgeslagen verslag.</Text>
            <Text>
              <Link href={formHref}>Verslag invullen</Link>
            </Text>
          </>
        )}
      </Page.Cell>
      <Page.Cell area="main">
        {/* The headings of the preview start at level 3; this one is the level between. */}
        <Heading className="hf-visually-hidden" level={2}>
          {matchPageTitle(data)}
        </Heading>
        <MatchPageView data={data} preview />
      </Page.Cell>
    </>
  )
}

/**
 * Sends the window of the preview what the form holds: at every change, when a window asks and
 * when the form goes away. A screen without a preview or a match, such as the one that reads a
 * pasted text, sends nothing.
 */
function useReportWindowFeed() {
  const { baseline, changed, choices, current } = useReportForm()
  const matchId = choices.preview === undefined ? undefined : choices.matchId
  const latest = useRef({ baseline, changed, current })
  const channel = useRef<BroadcastChannel>(undefined)
  const send = useRef(() => {
    const { changed, current } = latest.current

    channel.current?.postMessage({ changed, type: 'values', values: current } satisfies ToWindow)
  })

  useEffect(() => {
    latest.current = { baseline, changed, current }
    send.current()
  }, [baseline, changed, current])

  useEffect(() => {
    const opened = matchId === undefined ? undefined : openReportChannel(matchId)

    if (opened === undefined) {
      return
    }

    // A page that is going away answers no more, or the window would think it is still there.
    let gone = false
    const arrive = () => {
      gone = false
      send.current()
    }
    const leave = () => {
      gone = true
      opened.postMessage({ saved: latest.current.baseline, type: 'closed' } satisfies ToWindow)
    }

    opened.onmessage = ({ data }: MessageEvent<ToForm>) => {
      if (data.type === 'hello' && !gone) {
        send.current()
      }
    }
    channel.current = opened
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', arrive)
    send.current()

    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', arrive)
      leave()
      channel.current = undefined
      opened.close()
    }
  }, [matchId])
}
