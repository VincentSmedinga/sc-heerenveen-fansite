'use client'

import { Heading, Link, Page, Text } from '@fansite/design-system'
import { type MouseEvent, useDeferredValue, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { RecordSquadPlayer, RecordValues } from '#src/beheer/record-fields'

import { type ChangedRow, previewDataOf, type RecordPreviewMatch } from '#src/beheer/record-preview'
import { openRecordChannel, type ToForm, type ToWindow } from '#src/beheer/record-window'
import { matchPageTitle, MatchPageView, previewCardsOf } from '#src/MatchPageView'
import { cardShortcuts } from '#src/page-cards'

import { useRecordForm } from './RecordForm'

/** What the window of the preview needs to draw the record and follow the form. */
export type RecordWindowProps = {
  formHref: string
  match: RecordPreviewMatch
  matchId: number
  /** The record as the server has it, for when no form is open. */
  saved: RecordValues
  squad: readonly RecordSquadPlayer[]
}

/**
 * The link at the end of the toolbar to the preview in a window of its own, which follows the
 * form. Without JavaScript the link is not there, since nothing would follow. A plain click
 * opens a window rather than a tab; where the browser blocks that, the link itself opens.
 */
export function RecordWindowLink({ href }: { href: string }) {
  const { choices } = useRecordForm()
  const live = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

  useRecordWindowFeed()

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
 * open in this browser, and shows the saved record otherwise. The line that says which is no
 * live region, and closing the window changes nothing in the form.
 */
export function RecordWindowPreview({ formHref, match, matchId, saved, squad }: RecordWindowProps) {
  const { followed, shown } = useFollowedRecord(matchId, saved)
  const data = previewDataOf(shown.values, match, squad, shown.changed)

  return (
    <>
      <Page.Cell area="head">
        <Heading level={1}>Voorbeeld — Zo ziet de pagina eruit</Heading>
        {followed.open ? (
          <Text appearance="meta">Loopt mee met het formulier in je andere venster. Nog niet opgeslagen.</Text>
        ) : (
          <>
            <Text appearance="meta">Het formulier is niet open. Dit zijn de opgeslagen wedstrijdgegevens.</Text>
            <Text>
              <Link href={formHref}>Wedstrijdgegevens invullen</Link>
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
 * The bar "Op deze pagina:" of the window of the preview. It follows the form as the preview
 * does, so a card that comes or goes while the record is filled in gets or loses its link.
 */
export function RecordWindowShortcuts({ match, matchId, saved, squad }: RecordWindowProps) {
  const { shown } = useFollowedRecord(matchId, saved)

  return cardShortcuts(previewCardsOf(previewDataOf(shown.values, match, squad, shown.changed)))
}

/**
 * What the form of this match holds while one is open in this browser, and otherwise the saved
 * record. `shown` follows `followed` when the browser has time for it.
 */
function useFollowedRecord(matchId: number, saved: RecordValues) {
  const [followed, setFollowed] = useState<{ changed?: ChangedRow | undefined; open: boolean; values: RecordValues }>({
    open: false,
    values: saved,
  })
  const shown = useDeferredValue(followed)

  useEffect(() => {
    const channel = openRecordChannel(matchId)

    if (channel === undefined) {
      return
    }

    const ask = () => channel.postMessage({ type: 'hello' } satisfies ToForm)

    channel.onmessage = ({ data }: MessageEvent<ToForm | ToWindow>) => {
      if (data.type === 'values') {
        setFollowed({ changed: data.changed, open: true, values: data.values })
      } else if (data.type === 'closed') {
        // Another window may still have the form of this match open.
        setFollowed({ open: false, values: data.saved })
        ask()
      }
      // A 'hello' is the question of the other listener in this window.
    }
    ask()

    return () => channel.close()
  }, [matchId])

  return { followed, shown }
}

/**
 * Sends the window of the preview what the form holds: at every change, when a window asks and
 * when the form goes away. A screen without a preview or a match, such as the one that reads a
 * pasted text, sends nothing.
 */
function useRecordWindowFeed() {
  const { baseline, changed, choices, current } = useRecordForm()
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
    const opened = matchId === undefined ? undefined : openRecordChannel(matchId)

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
