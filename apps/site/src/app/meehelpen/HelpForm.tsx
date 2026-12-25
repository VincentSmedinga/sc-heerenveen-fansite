'use client'

import { Button, Card, ErrorSummary, Field, Form, Honeypot, Input, Textarea } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { useActionState, useEffect } from 'react'

import { honeypotName, maxLengths } from '#src/contact-message'
import { emptyHelpState, helpFieldNames, type HelpState } from '#src/help-message'
import { failureId, SendFailure } from '#src/SendFailure'

import { sendHelpMessage } from './actions'

const summaryId = 'fouten'

// The form of the page Help mee: a plain POST that works without JavaScript, like that of
// Contact (see ContactForm). `page` is the path of the page the message is about. It is left
// off paper, where it can't be sent.
export function HelpForm({ page }: { page?: string | undefined }) {
  const [state, action] = useActionState<HelpState, FormData>(sendHelpMessage, emptyHelpState)
  const { errors, failure, values } = state
  const summary = helpFieldNames.flatMap((name) => {
    const message = errors[name]

    return message === undefined ? [] : [{ id: name, message }]
  })

  // After a submit the visitor must hear what is wrong (see ContactForm).
  useEffect(() => {
    if (helpFieldNames.some((name) => state.errors[name] !== undefined)) {
      document.getElementById(summaryId)?.focus()
    } else if (state.failure !== undefined) {
      document.getElementById(failureId)?.focus()
    }
  }, [state])

  return (
    <>
      <ErrorSummary className="hf-screen-only" errors={summary} id={summaryId} level={2} tabIndex={-1} />
      {failure === undefined ? null : <SendFailure failure={failure} />}
      <Card as="div" className="hf-screen-only" surface="warm">
        <Form action={action}>
          {page === undefined ? null : <Input name="pagina" type="hidden" value={page} />}
          <Field
            error={errors.bericht}
            hint={`Weet je hoe je het weet, of waar het staat? Schrijf dat erbij. Hoogstens ${formatNumber(maxLengths.bericht)} tekens.`}
            id="bericht"
            label="Wat weet je?"
          >
            <Textarea defaultValue={values.bericht} name="bericht" rows={8} />
          </Field>
          <Field error={errors.naam} id="naam" label="Naam" required={false}>
            <Input autoComplete="name" autoCorrect="off" defaultValue={values.naam} name="naam" spellCheck={false} />
          </Field>
          <Field
            error={errors['e-mail']}
            hint="Alleen als je antwoord wilt."
            id="e-mail"
            label="E-mailadres"
            required={false}
          >
            <Input
              autoComplete="email"
              autoCorrect="off"
              defaultValue={values['e-mail']}
              name="e-mail"
              spellCheck={false}
              type="email"
            />
          </Field>
          <Honeypot name={honeypotName} />
          <Button icon="envelope" type="submit">
            Stuur naar de redactie
          </Button>
        </Form>
      </Card>
    </>
  )
}
