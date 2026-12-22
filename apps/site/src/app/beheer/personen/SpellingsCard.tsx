'use client'

import type { PersonSpelling } from '@fansite/db/person-spellings'

import { Button, Card, Field, Form, Heading, Input, Link, List, Notice, Text } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import { personPath } from './paths'

/** What the form that adds a spelling shows after one that is refused. */
export type SpellingFormState = { error?: string; value?: string }

const fieldId = 'schrijfwijze'

/**
 * The card Schrijfwijzen of the form of a person (issue 2398): each spelling with a button that
 * takes it away, and a field that adds one. A spelling that another profile goes by too has a
 * warning with a link there, since the import then links the name to neither. It works without
 * JavaScript. A refused spelling comes back with the error at the field, which gets the focus,
 * and what the last action did is a notice at the top of the card.
 */
export function SpellingsCard({
  add,
  notice,
  remove,
  spellings,
}: {
  add: (previous: SpellingFormState, formData: FormData) => Promise<SpellingFormState>
  /** What the last action did; none when there was none. */
  notice?: string | undefined
  remove: (formData: FormData) => Promise<void>
  spellings: readonly PersonSpelling[]
}) {
  const [state, addAction, pending] = useActionState(add, {})

  useEffect(() => {
    if (state.error !== undefined) {
      document.getElementById(fieldId)?.focus()
    }
  }, [state])

  return (
    <Card aria-labelledby="schrijfwijzen-kop">
      <Heading id="schrijfwijzen-kop" level={2}>
        Schrijfwijzen
      </Heading>
      {notice === undefined ? null : (
        <Notice id="schrijfwijzen-melding" tabIndex={-1}>
          {notice}
        </Notice>
      )}
      <Text>
        Andere spellingen van de naam die bronnen gebruiken. De import koppelt een speler met zo’n naam bij elke club.
      </Text>
      {spellings.length === 0 ? (
        <Text>Dit profiel heeft nog geen schrijfwijzen.</Text>
      ) : (
        <List role="list">
          {spellings.map((spelling) => (
            <List.Item key={spelling.key}>
              {spelling.name}
              {spelling.others.map((other) => (
                <Text key={other.id}>
                  Let op: ook het profiel van{' '}
                  <Link href={personPath(other.id)}>{other.name ?? `persoon ${other.id}`}</Link> heet zo of heeft deze
                  schrijfwijze. De import koppelt deze naam daarom aan geen van beide.
                </Text>
              ))}
              <Form action={remove}>
                <Input name="sleutel" type="hidden" value={spelling.key} />
                <Button appearance="soft" type="submit">
                  Verwijder {spelling.name}
                </Button>
              </Form>
            </List.Item>
          ))}
        </List>
      )}
      <Form action={addAction} noValidate>
        <Field
          error={state.error}
          hint="De volledige naam, zoals een bron hem schrijft."
          id={fieldId}
          label="Nieuwe schrijfwijze"
          required={false}
        >
          <Input
            autoComplete="off"
            autoCorrect="off"
            defaultValue={state.value ?? ''}
            key={`${state.value ?? ''}-${spellings.length}`}
            name={fieldId}
          />
        </Field>
        <Button appearance="soft" disabled={pending} type="submit">
          Schrijfwijze toevoegen
        </Button>
      </Form>
    </Card>
  )
}
