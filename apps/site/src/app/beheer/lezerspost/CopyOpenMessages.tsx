'use client'

import { Button, Disclosure, Field, Notice, Textarea } from '@fansite/design-system'
import { useEffect, useState, useSyncExternalStore } from 'react'

const noticeId = 'gekopieerd'

/**
 * The button that puts the open messages on the clipboard (issue 2579). When that fails, the
 * text stands in a field to copy by hand, as it does without JavaScript. Nothing is sent.
 */
export function CopyOpenMessages({ text }: { text: string }) {
  // Without JavaScript there is no button, which could not do anything, but the text behind a
  // fold, to copy by hand.
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )
  const [result, setResult] = useState<{ copied: boolean }>()

  // The notice gets the focus after every press.
  useEffect(() => {
    if (result !== undefined) {
      document.getElementById(noticeId)?.focus()
    }
  }, [result])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setResult({ copied: true })
    } catch {
      setResult({ copied: false })
    }
  }

  const field = (
    <Field hideOptional id="open-berichten-tekst" label="Tekst van de open berichten" required={false}>
      <Textarea readOnly rows={10} value={text} />
    </Field>
  )

  return (
    <>
      {hydrated ? (
        <Button appearance="soft" onClick={copy} type="button">
          Kopieer de open berichten
        </Button>
      ) : (
        <Disclosure summary="Tekst van de open berichten">{field}</Disclosure>
      )}
      <Notice id={noticeId} tabIndex={-1}>
        {result === undefined
          ? null
          : result.copied
            ? 'De open berichten staan op het klembord.'
            : 'Kopiëren is niet gelukt. Selecteer de tekst in het veld en kopieer hem zelf.'}
      </Notice>
      {result?.copied === false ? field : null}
    </>
  )
}
