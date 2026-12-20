'use client'

import { Button, ErrorSummary, Field, Form, Input, Select, Text } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { CountryChoice } from '#src/beheer/countries'

import {
  refereeFailureId,
  type RefereeFieldName,
  type RefereeFormState,
  refereeSummaryId,
  type RefereeValues,
} from '#src/beheer/referee-fields'

const order: readonly RefereeFieldName[] = ['voornaam', 'tussenvoegsel', 'achternaam', 'land']

/**
 * The name and the country of a referee. An error is at its field and in the list of errors,
 * which gets the focus. A save that failed has no field: it is a line above the form, which
 * gets the focus. It works without JavaScript: the server answers with the page again.
 */
export function RefereeForm({
  action,
  countries,
  initial,
  name,
}: {
  action: (previous: RefereeFormState, formData: FormData) => Promise<RefereeFormState>
  countries: readonly CountryChoice[]
  initial: RefereeValues
  /** The name of the referee, for the name of the button. */
  name: string
}) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: initial })
  const { errors, failure, values } = state
  const summary = order.flatMap((id) => {
    const message = errors[id]

    return message === undefined ? [] : [{ id, message }]
  })

  useEffect(() => {
    if (Object.keys(state.errors).length > 0) {
      document.getElementById(refereeSummaryId)?.focus()
    } else if (state.failure !== undefined) {
      document.getElementById(refereeFailureId)?.focus()
    }
  }, [state])

  return (
    <>
      <ErrorSummary errors={summary} id={refereeSummaryId} level={2} tabIndex={-1} />
      {failure === undefined ? null : (
        <Text className="hf-field-error" id={refereeFailureId} tabIndex={-1}>
          {`Fout: ${failure}`}
        </Text>
      )}
      <Form action={formAction}>
        <Field error={errors.voornaam} id="voornaam" label="Voornaam" required={false}>
          <Input
            autoComplete="off"
            autoCorrect="off"
            defaultValue={values.voornaam}
            key={values.voornaam}
            name="voornaam"
          />
        </Field>
        <Field error={errors.tussenvoegsel} id="tussenvoegsel" label="Tussenvoegsel" required={false}>
          <Input
            autoComplete="off"
            autoCorrect="off"
            defaultValue={values.tussenvoegsel}
            key={values.tussenvoegsel}
            name="tussenvoegsel"
            width="natural"
          />
        </Field>
        <Field error={errors.achternaam} id="achternaam" label="Achternaam">
          <Input
            autoComplete="off"
            autoCorrect="off"
            defaultValue={values.achternaam}
            key={values.achternaam}
            name="achternaam"
          />
        </Field>
        <Field error={errors.land} id="land" label="Land" required={false}>
          <Select defaultValue={values.land} key={values.land} name="land">
            <Select.Option value="">Onbekend</Select.Option>
            {countries.map(({ code, label }) => (
              <Select.Option key={code} value={code}>
                {label}
              </Select.Option>
            ))}
          </Select>
        </Field>
        <Form.Buttons>
          <Button aria-label={`Opslaan: ${name}`} disabled={pending} icon="save" type="submit">
            Opslaan
          </Button>
        </Form.Buttons>
      </Form>
    </>
  )
}
