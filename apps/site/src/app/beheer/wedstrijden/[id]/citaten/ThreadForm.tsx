'use client'

import { Button, Field, Form, Input } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import { threadFieldId, type ThreadFormState } from '#src/beheer/quote-fields'

/**
 * The field for the link to the forum thread of the match, with its own button. An address that
 * is not one of the forum comes back with an error at the field, which gets the focus. An empty
 * field takes the link away. It is a plain POST that works without JavaScript.
 */
export function ThreadForm({
  action,
  initial,
}: {
  action: (previous: ThreadFormState, formData: FormData) => Promise<ThreadFormState>
  initial: string
}) {
  const [state, formAction, pending] = useActionState(action, { value: initial })

  useEffect(() => {
    if (state.error !== undefined) {
      document.getElementById(threadFieldId)?.focus()
    }
  }, [state])

  return (
    <Form action={formAction}>
      <Field
        error={state.error}
        hideOptional
        hint="Het adres van de draad over deze wedstrijd, dat begint met https://forum.heerenveen.org/. Laat je het veld leeg, dan haal je de link weg."
        id={threadFieldId}
        label="Link naar de draad op het forum"
        required={false}
      >
        <Input autoComplete="off" defaultValue={state.value} inputMode="url" key={state.value} name={threadFieldId} />
      </Field>
      <Button disabled={pending} icon="save" type="submit">
        Bewaar de link naar de draad
      </Button>
    </Form>
  )
}
