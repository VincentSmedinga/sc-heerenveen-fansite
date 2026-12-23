'use client'

import type { CheckboxGroupOption, RadioGroupOption } from '@fansite/design-system'

import { Button, CheckboxGroup, Form, RadioGroup } from '@fansite/design-system'
import { useActionState, useEffect, useState, useSyncExternalStore } from 'react'

import type { ChoiceFormState } from './actions'

const groupId = 'persoon'

/**
 * The choice of the person for a player of the opponent (#2356), with radio buttons. It works
 * without JavaScript: the browser asks for a choice itself, and the server does too.
 *
 * `spellings` are the boxes to keep the name as a spelling, one per profile it can be kept
 * for, by the number of the profile (#2399). With JavaScript only the box of the chosen
 * profile is there. Without it they all are, each naming its profile, and the server only
 * reads the one of the choice.
 */
export function ChoiceForm({
  action,
  name,
  options,
  spellings,
  value,
}: {
  action: (previous: ChoiceFormState, formData: FormData) => Promise<ChoiceFormState>
  /** The name of the player in the line-up. */
  name: string
  options: readonly RadioGroupOption[]
  spellings: readonly CheckboxGroupOption[]
  value: string | undefined
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const [chosen, setChosen] = useState(value)
  // False on the server and until the page is hydrated: then every box is there.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const boxes = hydrated ? spellings.filter((box) => box.value === chosen) : spellings

  useEffect(() => {
    if (state.error !== undefined) {
      document.getElementById(groupId)?.focus()
    }
  }, [state])

  return (
    <Form
      action={formAction}
      onChange={(event) => {
        const field = event.target as unknown as HTMLInputElement

        if (field.name === 'persoon') {
          setChosen(field.value)
        }
      }}
    >
      <RadioGroup
        error={state.error}
        id={groupId}
        legend={`Wie is ${name}?`}
        name="persoon"
        options={options}
        {...(value === undefined ? {} : { value })}
      />
      {boxes.length === 0 ? null : <CheckboxGroup legend="Schrijfwijze" name="bewaar" options={boxes} />}
      <Button disabled={pending} type="submit">
        Bewaar de keuze voor {name}
      </Button>
    </Form>
  )
}
