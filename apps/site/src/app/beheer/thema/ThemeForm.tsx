'use client'

import { Button, ErrorSummary, Field, Form, Input, Notice } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { ThemeFormState } from './actions'

const summaryId = 'thema-fouten'
const fieldId = 'dag'

/**
 * The last day of the black theme and the button that switches it on or saves another day. An
 * error is at the field and in the list of errors, which gets the focus. It is a plain POST
 * that works without JavaScript.
 */
export function ThemeForm({
  action,
  lastDay,
  on,
}: {
  action: (previous: ThemeFormState, formData: FormData) => Promise<ThemeFormState>
  /** The day that is filled in. */
  lastDay: string
  on: boolean
}) {
  const [state, formAction, pending] = useActionState<ThemeFormState, FormData>(action, {})

  useEffect(() => {
    if (state.error !== undefined || state.failure !== undefined) {
      document.getElementById(summaryId)?.focus()
    }
  }, [state])

  const value = state.lastDay ?? lastDay

  return (
    <>
      <ErrorSummary
        errors={state.error === undefined ? [] : [{ id: fieldId, message: state.error }]}
        id={summaryId}
        level={3}
        tabIndex={-1}
      />
      {state.failure === undefined ? null : (
        <Notice id={summaryId} tabIndex={-1}>
          {state.failure}
        </Notice>
      )}
      <Form action={formAction}>
        <Field error={state.error} hint="Tot en met deze dag staat het aan." id={fieldId} label="Laatste dag">
          <Input defaultValue={value} key={value} name={fieldId} type="date" width="natural" />
        </Field>
        <Form.Buttons>
          <Button disabled={pending} type="submit">
            {on ? 'Dag opslaan' : 'Aanzetten'}
          </Button>
        </Form.Buttons>
      </Form>
    </>
  )
}
