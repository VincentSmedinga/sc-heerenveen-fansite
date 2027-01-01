'use client'

import { Button, ErrorSummary, Field, Form, Input, Select, Text } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import {
  newFunctionChoice,
  type StaffFieldName,
  staffFieldNames,
  staffFormId,
  type StaffFormState,
  type StaffValues,
} from '#src/beheer/staff-fields'

const summaryId = 'fouten'

/**
 * The form of a member of the staff: the one that adds and the one that changes (issue 3050).
 * The fields of a new function are always there, so it works without JavaScript. Every field
 * has its own error, and the list of errors gets the focus after a save that did not work.
 */
export function StaffForm({
  action,
  functions,
  initial,
  submitLabel,
}: {
  action: (previous: StaffFormState, formData: FormData) => Promise<StaffFormState>
  functions: readonly { id: number; singular: string }[]
  initial: StaffValues
  submitLabel: string
}) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, values: initial })
  const { errors, values } = state
  const summary = [...staffFieldNames, 'algemeen' as const].flatMap((id) => {
    const message = errors[id]

    return message === undefined ? [] : [{ id, message }]
  })

  useEffect(() => {
    if (summary.length > 0) {
      document.getElementById(summaryId)?.focus()
    }
  }, [state, summary.length])

  // The value is the key of a field that a server answer must reset.
  const keyOf = (name: StaffFieldName) => `${name}-${values[name]}`
  const field = (name: StaffFieldName) => ({ defaultValue: values[name], name })

  return (
    <Form action={formAction} id={staffFormId}>
      <ErrorSummary errors={summary} id={summaryId} level={3} tabIndex={-1} />
      {errors.algemeen === undefined ? null : (
        <Text className="hf-field-error" id="algemeen" tabIndex={-1}>
          {`Fout: ${errors.algemeen}`}
        </Text>
      )}
      <Field error={errors.naam} id="naam" label="Naam">
        <Input autoComplete="off" key={keyOf('naam')} {...field('naam')} />
      </Field>
      <Field error={errors.functie} id="functie" label="Functie">
        <Select key={keyOf('functie')} {...field('functie')}>
          <Select.Option value="">Kies een functie</Select.Option>
          {functions.map((one) => (
            <Select.Option key={one.id} value={String(one.id)}>
              {one.singular}
            </Select.Option>
          ))}
          <Select.Option value={newFunctionChoice}>Een nieuwe functie</Select.Option>
        </Select>
      </Field>
      <Field
        error={errors.enkelvoud}
        hideOptional
        hint="Alleen voor een nieuwe functie, zoals Assistent-trainer."
        id="enkelvoud"
        label="Nieuwe functie, enkelvoud"
        required={false}
      >
        <Input autoComplete="off" key={keyOf('enkelvoud')} {...field('enkelvoud')} />
      </Field>
      <Field
        error={errors.meervoud}
        hideOptional
        hint="Alleen voor een nieuwe functie, zoals Assistent-trainers."
        id="meervoud"
        label="Nieuwe functie, meervoud"
        required={false}
      >
        <Input autoComplete="off" key={keyOf('meervoud')} {...field('meervoud')} />
      </Field>
      <Button disabled={pending} icon="save" type="submit">
        {submitLabel}
      </Button>
    </Form>
  )
}
