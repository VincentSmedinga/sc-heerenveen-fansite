'use client'

import { Button, ErrorSummary, Field, Form, Input, Notice, Textarea } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { ThemeFormState } from './actions'

const summaryId = 'thema-fouten'
const dayId = 'dag'
const messageId = 'tekst'

/**
 * The last day of the black theme, the text under the menu and the button that saves them, or
 * switches the theme on. An error is at its field and in the list of errors, which gets the
 * focus. It is a plain POST that works without JavaScript.
 */
export function ThemeForm({
  action,
  lastDay,
  message,
  on,
}: {
  action: (previous: ThemeFormState, formData: FormData) => Promise<ThemeFormState>
  /** The day that is filled in. */
  lastDay: string
  /** The text that is filled in, empty for no bar. */
  message: string
  on: boolean
}) {
  const [state, formAction, pending] = useActionState<ThemeFormState, FormData>(action, {})

  useEffect(() => {
    if (state.errors !== undefined || state.failure !== undefined) {
      document.getElementById(summaryId)?.focus()
    }
  }, [state])

  const day = state.lastDay ?? lastDay
  const text = state.message ?? message
  const errors = [
    { id: dayId, message: state.errors?.lastDay },
    { id: messageId, message: state.errors?.message },
  ].flatMap((error) => (error.message === undefined ? [] : [{ id: error.id, message: error.message }]))

  return (
    <>
      <ErrorSummary errors={errors} id={summaryId} level={3} tabIndex={-1} />
      {state.failure === undefined ? null : (
        <Notice id={summaryId} tabIndex={-1}>
          {state.failure}
        </Notice>
      )}
      <Form action={formAction}>
        <Field error={state.errors?.lastDay} hint="Tot en met deze dag staat het aan." id={dayId} label="Laatste dag">
          <Input defaultValue={day} key={day} name={dayId} type="date" width="natural" />
        </Field>
        <Field
          error={state.errors?.message}
          hint="Niet verplicht, hoogstens 300 tekens. De tekst staat in een balk onder het menu, op de site en niet in het beheer."
          id={messageId}
          label="Korte tekst"
        >
          <Textarea defaultValue={text} key={text} name={messageId} rows={4} />
        </Field>
        <Form.Buttons>
          <Button disabled={pending} type="submit">
            {on ? 'Opslaan' : 'Aanzetten'}
          </Button>
        </Form.Buttons>
      </Form>
    </>
  )
}
