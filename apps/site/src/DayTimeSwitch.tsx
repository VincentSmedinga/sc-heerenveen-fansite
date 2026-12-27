'use client'

import { Field, SegmentedControl, Select, Text } from '@fansite/design-system'
import { type ReactNode, useState, useSyncExternalStore } from 'react'

/** One choice of the list above a table: the table and its lines are its `panel`. */
export type DayTimeChoice = { label: string; panel: ReactNode; value: string }

/** The two tables of the card: the results per day of the week and per hour of the kick-off. */
export type DayTimeTable = 'day' | 'time'

const tables = [
  { label: 'Dag van de week', value: 'day' },
  { label: 'Tijd van de dag', value: 'time' },
] as const satisfies readonly { label: string; value: DayTimeTable }[]

/** The label of the list of a table: each table filters on what the other one counts. */
const filterLabels: Record<DayTimeTable, string> = { day: 'Aftrap', time: 'Dag' }

/**
 * The switch of the card Speelmoment between its two tables, with the list above the table
 * that filters it: the table of the days on the hour of the kick-off, and the table of the
 * hours on the day. `choices` holds for each table what the server has built for each
 * choice, the choice for everything first. Each table keeps its own choice. The choices are
 * made in the browser, without a page load, and are not kept or put in the address. The
 * server shows the days with everything, and its controls keep their place unseen until the
 * page is live (`hf-awaits-script`, #2747): without JavaScript they are not shown, since
 * they would do nothing. A line for a screen reader, which is in the page before the first
 * choice, says what was chosen (4.1.3). The list is not for paper or for the image of the
 * card: a line under the table says there which hour or day was chosen.
 */
export function DayTimeSwitch({ choices }: { choices: Record<DayTimeTable, DayTimeChoice[]> }) {
  const [table, setTable] = useState<DayTimeTable>('day')
  const [values, setValues] = useState<Record<DayTimeTable, string>>({ day: 'all', time: 'all' })
  // What the line for a screen reader is about: nothing until a choice is made.
  const [announced, setAnnounced] = useState<'list' | 'table'>()
  // Whether the page is live in the browser: the server and a page without JavaScript say no.
  const live = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )
  const options = choices[table]
  // Another competition can leave out the hour or day that was chosen: then it is everything.
  const chosen = options.find((option) => option.value === values[table]) ?? options[0]
  const said = {
    list: chosen?.label,
    table: tables.find((option) => option.value === table)?.label,
  }

  return (
    <>
      {/* The server sends the controls too, so they have their place from the start. */}
      <SegmentedControl
        className={live ? undefined : 'hf-awaits-script'}
        label="Welke tabel"
        onChange={(value) => {
          setTable(value as DayTimeTable)
          setAnnounced('table')
        }}
        options={tables}
        size="small"
        value={table}
      />
      <Field
        className={live ? 'hf-screen-only' : 'hf-screen-only hf-awaits-script'}
        data-hf-card-share-skip=""
        hideOptional
        id="speelmoment-keuze"
        label={filterLabels[table]}
        required={false}
      >
        <Select
          onChange={(event) => {
            setValues({ ...values, [table]: event.target.value })
            setAnnounced('list')
          }}
          size="small"
          value={chosen?.value}
          width="natural"
        >
          {options.map((option) => (
            <Select.Option key={option.value} value={option.value}>
              {option.label}
            </Select.Option>
          ))}
        </Select>
      </Field>
      {/* It is there before the first choice, so a screen reader reads what changes in it. */}
      <Text className="hf-visually-hidden" role="status">
        {announced === undefined ? '' : `${said[announced]} gekozen`}
      </Text>
      {chosen?.panel}
    </>
  )
}
