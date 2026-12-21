'use client'

import { Button, Form, Switch, Text } from '@fansite/design-system'
import { useSyncExternalStore } from 'react'

import { accountFields } from '#src/fans/account-form'

import { saveReminder } from './actions'

const subscribeNothing = () => () => undefined

// The switch "Herinnering per e-mail" on Mijn account, with the same layout as "Mijn naam in
// de standen". With JavaScript it saves the choice as soon as it changes. The action goes back
// to the page, where a notice at the top says what was saved. Without JavaScript the form is a
// plain POST with a button to save.
export function ReminderSwitch({ on }: { on: boolean }) {
  // False on the server and in the HTML, true once the page runs JavaScript.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )

  return (
    <Form action={saveReminder}>
      <Switch
        defaultChecked={on}
        description="De dag voor een wedstrijd, als je nog niet voorspelde."
        id={accountFields.remindByEmail}
        label="Herinnering per e-mail"
        name={accountFields.remindByEmail}
        onChange={(event) => {
          event.currentTarget.form?.requestSubmit()
        }}
        value="aan"
      />
      {hydrated ? null : (
        <Button appearance="soft" type="submit">
          Opslaan
          <Text as="span" className="hf-visually-hidden">
            {' herinnering'}
          </Text>
        </Button>
      )}
    </Form>
  )
}
