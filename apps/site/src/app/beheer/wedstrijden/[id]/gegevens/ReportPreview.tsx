'use client'

import { Heading, Page, SegmentedControl } from '@fansite/design-system'
import { useDeferredValue, useSyncExternalStore } from 'react'

import { previewDataOf } from '#src/beheer/report-preview'
import { MatchPageView } from '#src/MatchPageView'

import { ReportFields, useReportForm } from './ReportForm'

const views = [
  { label: 'Formulier', value: 'formulier' },
  { label: 'Voorbeeld', value: 'voorbeeld' },
] as const

// Whether the page is live in the browser: the server and a page without JavaScript say no.
const useLive = () =>
  useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )

/**
 * The switch Formulier/Voorbeeld, at every width, for the toolbar of the page. Without
 * JavaScript there is no switch and no preview, since a preview needs a browser to build
 * itself.
 */
export function ReportViewSwitch() {
  const { choices, show, view } = useReportForm()

  return useLive() && choices.preview !== undefined ? (
    <SegmentedControl label="Formulier of voorbeeld" onChange={show} options={views} value={view} />
  ) : null
}

/**
 * The form, or the preview of the page in its place, as the switch says. What is not shown
 * stays in the page, so the form keeps its values. The choice is not kept, and an answer of the
 * server (a save with errors, a row added or removed) shows the form again, so the focus can
 * reach the field it goes to.
 */
export function ReportWorkspace() {
  const { choices, view } = useReportForm()
  const showPreview = useLive() && choices.preview !== undefined

  return (
    <>
      <Page.Cell hidden={showPreview && view !== 'formulier'}>
        <ReportFields />
      </Page.Cell>
      {showPreview ? (
        <Page.Cell aria-labelledby="voorbeeld-kop" hidden={view !== 'voorbeeld'} role="region">
          <ReportPreview />
        </Page.Cell>
      ) : null}
    </>
  )
}

/**
 * The preview of the page of the match: the real page, built again from what the form holds at
 * every change, in a box with a name. It changes no state of the form and talks to no server.
 * The preview waits for the last key a moment (`useDeferredValue`), so typing is never slowed
 * by building the page. The box is not a live region: a screen reader would read the whole
 * page again at every key.
 */
function ReportPreview() {
  const { changed, choices, current } = useReportForm()
  const values = useDeferredValue(current)
  const frame = useDeferredValue(changed)

  if (choices.preview === undefined) {
    return null
  }

  return (
    <>
      <Heading id="voorbeeld-kop" level={2}>
        Voorbeeld — Zo ziet de pagina eruit
      </Heading>
      <MatchPageView data={previewDataOf(values, choices.preview, choices.squad, frame)} preview />
    </>
  )
}
