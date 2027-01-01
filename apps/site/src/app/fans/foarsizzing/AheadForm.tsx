'use client'

import type { ScoreField } from '@fansite/design-system'
import type { ReactNode } from 'react'

import { Button, ErrorSummary, Form, Heading, Input, Notice, Rule, ScoreGrid, Text } from '@fansite/design-system'
import { Fragment, useActionState, useEffect } from 'react'

import { ForScreenReaders } from '#src/fans/ForScreenReaders'
import {
  aheadFieldName,
  type AheadState,
  closedMessage,
  emptyAheadState,
  fieldId,
  matchAnchor,
  matchField,
  nothingFilledInMessage,
  predictionFields,
  type PredictionValues,
  savedMessage,
} from '#src/fans/prediction'

import { savePredictionsAction } from './actions'

/** One match of the card: what the server draws of it, and what the form needs of it. */
export type AheadItem = {
  awayName: string
  homeName: string
  /** The Tag and the line of the match, drawn by the server. */
  info: ReactNode
  matchId: number
  /** Whether the form of the match is open: its kick-off is known and has not come. */
  open: boolean
  opponent: string
  /** What the supporter predicted before, or nothing. */
  saved: PredictionValues | undefined
}

// The form of the matches after the next: for each match the four numbers in a ScoreGrid, and
// one button for all. It is a client component only to show what the server says: the form is
// a plain POST that works without JavaScript. The notice is in the page from the start, empty,
// so a screen reader announces it when it fills. After an error the focus goes to the summary,
// whose links bring it to the fields; after a save it goes to the notice. Each match has a
// heading for a screen reader, and the name of every field ends with the opponent, so a field
// says which match it belongs to.
export function AheadForm({ items }: { items: readonly AheadItem[] }) {
  const [state, action] = useActionState<AheadState, FormData>(savePredictionsAction, emptyAheadState)
  const results = state.results
  const answered = Object.keys(results).length > 0
  const summary = items.flatMap((item) =>
    predictionFields.flatMap((field) => {
      const message = results[item.matchId]?.errors[field]

      return message === undefined
        ? []
        : [{ id: fieldId(item.matchId, field), message: `${item.opponent}: ${message}` }]
    }),
  )
  const lines = items.flatMap((item) => {
    const result = results[item.matchId]

    if (result?.saved !== undefined) {
      return [`${item.opponent}: ${savedMessage(result.values, result.saved.changed)}`]
    }

    return result?.failure === undefined ? [] : [`${item.opponent}: ${closedMessage}`]
  })
  // Everything left empty is no error, and the card says that nothing was stored.
  const nothing = answered && summary.length === 0 && lines.length === 0
  const hasPrediction = items.some((item) => item.saved !== undefined || results[item.matchId]?.saved !== undefined)
  const openItems = items.filter((item) => item.open)
  const summaryId = 'voorspelling-vooruit-fouten'
  const noticeId = 'voorspelling-vooruit-melding'

  useEffect(() => {
    if (summary.length > 0) {
      document.getElementById(summaryId)?.focus()
    } else if (answered) {
      document.getElementById(noticeId)?.focus()
    }
    // Only a new answer of the server moves the focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  return (
    <>
      <ErrorSummary errors={summary} id={summaryId} level={3} tabIndex={-1} title="Er ontbreekt nog iets" />
      <Notice id={noticeId} tabIndex={-1}>
        {nothing ? nothingFilledInMessage : lines.length === 0 ? undefined : lines.join(' ')}
      </Notice>
      <Form action={action}>
        {items.map((item, index) => {
          const result = results[item.matchId]
          const nameId = `voorspelling-${item.matchId}-wie`

          return (
            <Fragment key={item.matchId}>
              {index === 0 ? null : <Rule />}
              <Form.Group
                aria-labelledby={`${matchAnchor(item.matchId)}-kop`}
                id={matchAnchor(item.matchId)}
                role="group"
              >
                {/* The line of the match names the opponent, so the heading is not seen. */}
                <Heading className="hf-visually-hidden" id={`${matchAnchor(item.matchId)}-kop`} level={3}>
                  {item.opponent}
                </Heading>
                {item.info}
                {item.open ? (
                  <>
                    <Text as="span" className="hf-visually-hidden" id={nameId}>
                      {`wedstrijd tegen ${item.opponent}`}
                    </Text>
                    <Input name={matchField} type="hidden" value={item.matchId} />
                    <ScoreGrid
                      awayName={item.awayName}
                      defaultValues={result?.values ?? item.saved ?? {}}
                      errors={(result?.errors ?? {}) as Partial<Record<ScoreField, string>>}
                      hideLegend
                      homeName={item.homeName}
                      ids={Object.fromEntries(predictionFields.map((field) => [field, fieldId(item.matchId, field)]))}
                      labelledBy={nameId}
                      legend={`Jouw voorspelling tegen ${item.opponent}`}
                      names={Object.fromEntries(
                        predictionFields.map((field) => [field, aheadFieldName(item.matchId, field)]),
                      )}
                    />
                  </>
                ) : (
                  <Text>Zodra de aftrap bekend is, kun je hier voorspellen.</Text>
                )}
              </Form.Group>
            </Fragment>
          )
        })}
        {openItems.length === 0 ? null : (
          <Button type="submit">
            {hasPrediction
              ? openItems.length === 1
                ? 'Wijziging opslaan'
                : 'Wijzigingen opslaan'
              : openItems.length === 1
                ? 'Voorspelling opslaan'
                : 'Voorspellingen opslaan'}
            <ForScreenReaders>{`, ${openItems.map((item) => item.opponent).join(' en ')}`}</ForScreenReaders>
          </Button>
        )}
      </Form>
    </>
  )
}
