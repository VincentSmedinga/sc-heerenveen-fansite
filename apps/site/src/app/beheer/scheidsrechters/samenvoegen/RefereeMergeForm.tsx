'use client'

import { Button, Form, Link, Text } from '@fansite/design-system'
import { useActionState, useEffect } from 'react'

import type { MergeRefereesState } from '../actions'

const failureId = 'samenvoegen-fout'

/**
 * The confirmation of a merge: one button whose text names both referees, and the link that
 * goes back without merging. A merge that failed is a line above the form, which gets the
 * focus. It works without JavaScript.
 */
export function RefereeMergeForm({
  action,
  backHref,
  backLabel,
  label,
}: {
  action: () => Promise<MergeRefereesState>
  backHref: string
  backLabel: string
  label: string
}) {
  const [state, formAction, pending] = useActionState<MergeRefereesState>(action, {})

  useEffect(() => {
    if (state.failure !== undefined) {
      document.getElementById(failureId)?.focus()
    }
  }, [state])

  return (
    <>
      {state.failure === undefined ? null : (
        <Text className="hf-field-error" id={failureId} tabIndex={-1}>
          {`Fout: ${state.failure}`}
        </Text>
      )}
      <Form action={formAction}>
        <Button appearance="danger" disabled={pending} type="submit">
          {label}
        </Button>
        <Text>
          <Link href={backHref}>{backLabel}</Link>
        </Text>
      </Form>
    </>
  )
}
