'use client'

import { Button, Card, Field, Form, Heading, Notice, Textarea } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

/** What the form shows after a text that is refused. */
export type HintsFormState = { error?: string; value?: string }

const fieldId = 'steekwoorden'
const noticeId = 'steekwoorden-melding'

/** The box is as wide as the card (issue 2507), past the widest a form and a field are. */
const wide = { maxInlineSize: 'none' }

/**
 * The card Steekwoorden biografie of the form of a person (issue 2507): one box with a hint on
 * each line, which the next round of introductions reads. It works without JavaScript. A text
 * that is refused comes back with the error at the box, which gets the focus, and what the last
 * save did is a notice at the top of the card.
 */
export function BiographyHintsCard({
  hints,
  notice,
  save,
}: {
  /** The stored text; empty for none. */
  hints: string
  /** What the last save did; none when there was none. */
  notice?: string | undefined
  save: (previous: HintsFormState, formData: FormData) => Promise<HintsFormState>
}) {
  const [state, action, pending] = useActionState(save, {})
  const value = state.value ?? hints

  // The page gives the card a new key after each save, so a second save with the same outcome
  // moves the focus to the notice again.
  useEffect(() => {
    const target = state.error !== undefined ? fieldId : notice !== undefined ? noticeId : undefined

    if (target !== undefined) {
      document.getElementById(target)?.focus()
    }
  }, [notice, state])

  return (
    <Card aria-labelledby="steekwoorden-kop">
      <Heading id="steekwoorden-kop" level={2}>
        Steekwoorden biografie
      </Heading>
      {/* A refused text is not saved, so the notice of the save before it goes. */}
      {notice === undefined || state.error !== undefined ? null : (
        <Notice id={noticeId} tabIndex={-1}>
          {notice}
        </Notice>
      )}
      <Form action={action} noValidate style={wide}>
        <Field
          error={state.error}
          hideOptional
          hint="Eén steekwoord per regel. Niet op de site te zien. Schrijf niets over privéleven of gezondheid."
          id={fieldId}
          label="Steekwoorden"
          required={false}
        >
          <Textarea defaultValue={value} key={value} name={fieldId} rows={6} style={wide} />
        </Field>
        <Button appearance="soft" disabled={pending} type="submit">
          Steekwoorden opslaan
        </Button>
      </Form>
    </Card>
  )
}
