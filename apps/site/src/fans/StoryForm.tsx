'use client'

import type { ReactNode } from 'react'

import { Button, Card, ErrorSummary, Field, Form, Link, Notice, Text, Textarea } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import {
  emptyStoryFormState,
  limitMessage,
  storyFieldId,
  type StoryFormState,
  storyMaxLength,
} from '#src/fans/stories-form'

const summaryId = 'fouten'
const failureId = 'mislukt'

// The form of a story, new or changed. It is a client component only to show what the server
// says: the form is a plain POST that works without JavaScript. After a submit the focus goes
// to the summary of the error, or to the notice of the limit. There is no counter and no
// `maxlength`, which would cut pasted text without saying so.
export function StoryForm({
  action: serverAction,
  cancelHref,
  children,
  limitReached,
  screenName,
  stored,
}: {
  action: (previous: StoryFormState, formData: FormData) => Promise<StoryFormState>
  /** The address "Annuleren" goes to, when a story is changed. */
  cancelHref?: string
  /** The match or player and the link to the rules: what stands in the card around the form. */
  children: { after: ReactNode; before: ReactNode }
  limitReached: boolean
  screenName: string
  /** The story that is changed. */
  stored?: string
}) {
  const [state, action] = useActionState<StoryFormState, FormData>(serverAction, emptyStoryFormState)
  const { error, failure, value } = state

  useEffect(() => {
    if (state.error !== undefined) {
      document.getElementById(summaryId)?.focus()
    } else if (state.failure !== undefined) {
      document.getElementById(failureId)?.focus()
    }
  }, [state])

  return (
    <>
      <ErrorSummary
        errors={error === undefined ? [] : [{ id: storyFieldId, message: error }]}
        id={summaryId}
        level={2}
        tabIndex={-1}
        title="Je verhaal klopt nog niet"
      />
      <Card>
        {children.before}
        {stored === undefined ? null : (
          <Notice>Na het opslaan leest de redactie je verhaal opnieuw. Tot dan staat het niet op de site.</Notice>
        )}
        <Notice id={failureId} tabIndex={-1}>
          {failure === 'limited' || limitReached ? limitMessage : null}
        </Notice>
        <Form action={action}>
          <Field
            error={error}
            hint={`De redactie leest je verhaal eerst. Je schermnaam ${screenName} staat erbij. Hoogstens ${storyMaxLength} tekens.`}
            id={storyFieldId}
            label="Je verhaal"
          >
            <Textarea defaultValue={value ?? stored ?? ''} name={storyFieldId} rows={6} />
          </Field>
          {cancelHref === undefined ? (
            <Button type="submit">Insturen</Button>
          ) : (
            <Form.Actions>
              <Button type="submit">Opslaan</Button>
              <Text>
                <Link href={cancelHref}>Annuleren</Link>
              </Text>
            </Form.Actions>
          )}
        </Form>
        {children.after}
      </Card>
    </>
  )
}
