'use client'

import type { RadioGroupOption } from '@fansite/design-system'

import { Button, Form, RadioGroup } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { ChoiceFormState } from './actions'

const groupId = 'persoon'

/**
 * The choice of the person for a player of the opponent (#2356), with radio buttons. It works
 * without JavaScript: the browser asks for a choice itself, and the server does too.
 */
export function ChoiceForm({
  action,
  name,
  options,
  value,
}: {
  action: (previous: ChoiceFormState, formData: FormData) => Promise<ChoiceFormState>
  /** The name of the player in the line-up. */
  name: string
  options: readonly RadioGroupOption[]
  value: string | undefined
}) {
  const [state, formAction, pending] = useActionState(action, {})

  useEffect(() => {
    if (state.error !== undefined) {
      document.getElementById(groupId)?.focus()
    }
  }, [state])

  return (
    <Form action={formAction}>
      <RadioGroup
        error={state.error}
        id={groupId}
        legend={`Wie is ${name}?`}
        name="persoon"
        options={options}
        {...(value === undefined ? {} : { value })}
      />
      <Button disabled={pending} type="submit">
        Bewaar de keuze voor {name}
      </Button>
    </Form>
  )
}
