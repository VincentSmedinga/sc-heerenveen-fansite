'use client'

import { Button, ErrorSummary, Field, Form, Input, RadioGroup } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { NewProfileState, NewProfileValues } from '#src/beheer/new-profile'

import { NameFields } from '#src/app/beheer/spelers/PersonFields'

const summaryId = 'nieuw-profiel-fouten'

/** The fields in the order of the form, the choice between namesakes first. */
const fields = ['wie', 'voornaam', 'tussenvoegsel', 'achternaam', 'geboren'] as const

/**
 * The form that makes a new profile for a player of the opponent and links him (#2397). A name
 * that exists comes back with the profiles of that name to choose from, and "someone else". It
 * works without JavaScript: the server answers with the form again.
 */
export function NewProfileForm({
  action,
  initial,
  name,
}: {
  action: (previous: NewProfileState, formData: FormData) => Promise<NewProfileState>
  initial: NewProfileValues
  /** The name of the player in the line-up. */
  name: string
}) {
  const [state, formAction, pending] = useActionState(action, { errors: {}, options: [], values: initial })
  const { errors, options, values, who } = state
  const summary = fields.flatMap((id) => {
    const message = errors[id]

    return message === undefined ? [] : [{ id, message }]
  })

  useEffect(() => {
    if (summary.length > 0) {
      document.getElementById(summaryId)?.focus()
    }
  }, [state, summary.length])

  // The key is apart from the props: React warns about a key that is spread (#2721).
  const keyOf = (id: keyof NewProfileValues) => `${id}-${values[id]}`
  const field = (id: keyof NewProfileValues) => ({ defaultValue: values[id], name: id })
  const personInput = (id: keyof NewProfileValues) => ({ ...field(id), key: keyOf(id) })

  return (
    <>
      {/* Above the form: a screen reader may skip it inside the form in its forms mode. */}
      <ErrorSummary errors={summary} id={summaryId} level={4} tabIndex={-1} />
      <Form action={formAction}>
        {options.length === 0 ? null : (
          <RadioGroup
            error={errors.wie}
            id="wie"
            key={`wie-${who}`}
            legend={`Is ${name} een van deze profielen?`}
            name="wie"
            options={options}
            {...(who === undefined ? {} : { value: who })}
          />
        )}
        {/* Without a hint of a page, NameFields asks for no page, so never for `wikipedia`. */}
        <NameFields errors={errors} input={(id) => personInput(id as keyof NewProfileValues)} />
        <Field
          error={errors.geboren}
          hint="Een jaar, zoals 1985, of een datum, zoals 14-3-1985."
          id="geboren"
          label="Geboortedatum of -jaar"
          required={false}
        >
          <Input key={keyOf('geboren')} {...field('geboren')} autoComplete="off" width="natural" />
        </Field>
        <Button disabled={pending} type="submit">
          Maak een profiel voor {name} en koppel
        </Button>
      </Form>
    </>
  )
}
