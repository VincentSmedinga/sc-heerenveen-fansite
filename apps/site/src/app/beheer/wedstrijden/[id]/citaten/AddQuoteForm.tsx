'use client'

import { Button, ErrorSummary, Field, Form, Input, Text, Textarea } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import {
  addQuoteFormErrorId,
  addQuoteFormId,
  type AddQuoteFormState,
  addQuoteSummaryId,
  emptyQuoteValues,
  quoteFieldNames,
  quoteLimits,
} from '#src/beheer/quote-fields'

const fieldIds = { bericht: 'citaat-bericht', citaat: 'citaat-tekst', schermnaam: 'citaat-schermnaam' } as const

/**
 * The form that adds a quote: the text, the screen name of the member and the link to the
 * post. Every field that fails shows its own error and is in the summary above the form, which
 * gets the focus. An error that belongs to no field, such as a match that has the most quotes
 * already, is under the summary and gets the focus. It is a plain POST that works without
 * JavaScript.
 */
export function AddQuoteForm({
  action,
}: {
  action: (previous: AddQuoteFormState, formData: FormData) => Promise<AddQuoteFormState>
}) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: emptyQuoteValues })
  const { errors, values } = state

  useEffect(() => {
    if (state.focus !== undefined) {
      document.getElementById(state.focus)?.focus()
    }
  }, [state])

  const summary = quoteFieldNames.flatMap((name) => {
    const message = errors[name]

    return message === undefined ? [] : [{ id: fieldIds[name], message }]
  })

  return (
    <>
      <ErrorSummary errors={summary} id={addQuoteSummaryId} level={3} tabIndex={-1} />
      {errors.formulier === undefined ? null : (
        <Text className="hf-field-error" id={addQuoteFormErrorId} tabIndex={-1}>
          <Text as="span" className="hf-visually-hidden">
            Fout:
          </Text>{' '}
          {errors.formulier}
        </Text>
      )}
      <Form action={formAction} id={addQuoteFormId}>
        <Field
          error={errors.citaat}
          hint={`Het citaat staat er zoals het is geschreven. Laat je een stuk weg, zet dan […] op die plek. Hoogstens ${quoteLimits.text} tekens.`}
          id={fieldIds.citaat}
          label="Citaat"
        >
          <Textarea defaultValue={values.citaat} key={values.citaat} name="citaat" rows={4} />
        </Field>
        <Field error={errors.schermnaam} id={fieldIds.schermnaam} label="Schermnaam van het lid">
          <Input autoComplete="off" defaultValue={values.schermnaam} key={values.schermnaam} name="schermnaam" />
        </Field>
        <Field
          error={errors.bericht}
          hint="Het adres van het bericht, dat begint met https://forum.heerenveen.org/."
          id={fieldIds.bericht}
          label="Link naar het bericht"
        >
          <Input autoComplete="off" defaultValue={values.bericht} inputMode="url" key={values.bericht} name="bericht" />
        </Field>
        <Button disabled={pending} icon="plus" type="submit">
          Voeg het citaat toe
        </Button>
      </Form>
    </>
  )
}
