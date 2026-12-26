'use client'

import {
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from 'react'

import type { Size } from '../size'

import { Button } from '../button/Button'
import { classNames } from '../classNames'
import { Select } from '../select/Select'
import { Text } from '../text/Text'
import { recordEarlyChoice } from './recordEarlyChoice'

export type SeasonPickerOption = {
  /** What the choice says, such as `2025/26`. */
  label: string
  /** What the form sends for it, such as `2025-26`. */
  value: string
}

export type SeasonPickerProps = Omit<
  ComponentPropsWithoutRef<'form'>,
  'action' | 'aria-label' | 'aria-labelledby' | 'children' | 'method' | 'onChange'
> & {
  /** Where the form goes: a route that sends the visitor on to the page of the season. */
  action: string
  /**
   * What else the form sends with the season, as hidden fields, such as the choice of the
   * competition that the page keeps when the season changes. The route behind `action` reads
   * them.
   */
  fields?: Readonly<Record<string, string>>
  /**
   * What the list is called, which is also the name of the form: `Seizoen` gives the form
   * "Seizoen kiezen". A page with a second picker gives each its own name, such as
   * `Seizoen van de cijfers`, so a screen reader says which list belongs to what.
   */
  label?: string
  /** The seasons to choose from, in the order shown. With fewer than two there is no picker. */
  options: readonly SeasonPickerOption[]
  /** `default` is the standard size. `small` is lower, for a picker in a toolbar. */
  size?: Size
  /** The value of the season the page shows. */
  value: string
}

const subscribeToNothing = () => () => undefined

/** The keys that change the choice of a closed list without opening it. */
const choosingKeys = new Set(['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'End', 'Home', 'PageDown', 'PageUp'])

/**
 * Whether a key press changes the choice of a closed list: the arrows, Home, End, Page up and
 * Page down, and a letter or digit, which jumps to the choice that starts with it. A key with
 * Alt, Control or Command is a shortcut, and the space bar opens the list.
 */
export const choosesByKey = ({
  altKey,
  ctrlKey,
  key,
  metaKey,
}: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'key' | 'metaKey'>) =>
  !altKey && !ctrlKey && !metaKey && (choosingKeys.has(key) || (key.length === 1 && key !== ' '))

/**
 * A form that chooses the season a page shows: a list with the seasons and a button "Toon". On
 * paper the list and the button are gone and a line says which season it is, such as "Seizoen
 * 2004/05". It is nothing when there is one season or none, because there is nothing to
 * choose. It is a form with `method="get"`, so it works without JavaScript: the button sends
 * the choice to `action`, which sends the visitor on to the address of that season.
 *
 * With JavaScript the button is gone and a choice sends the form at once. That reloads the
 * page, which is a change of context (WCAG 3.2.2), so the visitor is told before they
 * choose: the list is described by a line that a screen reader reads with it. With script the
 * label and the line are visually hidden: next to the title of the page the list
 * says what it is, and the page stays quiet. Without script the label stays, with the button.
 * A keyboard must be able to reach every season without the page jumping
 * at each press, and some browsers send `change` at each arrow key on a closed list. So a
 * choice made with a key waits for Enter, and a choice made with the mouse, a finger or the
 * open list sends at once. A choice that is not confirmed is put back when the list loses the
 * focus, so the list never shows a season the page does not.
 *
 * Before the script has run the list can already be used. A small script in the HTML of the
 * server notes that (`recordEarlyChoice`) and describes the list with the line about the page,
 * so a visitor is told before this choice too. When the picker starts it sends a choice that
 * was made. A choice with a key that still waits for Enter stays and waits. Any other season
 * that the list shows then, such as one the browser filled in after the back button, is put
 * back to the season of the page.
 */
export const SeasonPicker = ({
  action,
  className,
  fields = {},
  label = 'Seizoen',
  options,
  size = 'default',
  value,
  ...props
}: SeasonPickerProps) => {
  const id = useId()
  const hintId = `${id}-hint`
  // Whether script runs: only then the button and the label are hidden and the line loses
  // `hidden`.
  // The server and the first render of the browser say no, so the page is the same for both.
  const scripted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
  // Whether the list is changing by a key that is held down now.
  const byKey = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  // The season of the page, for the effect below, which runs only when the picker starts.
  const pageValue = useRef(value)

  useEffect(() => {
    pageValue.current = value
  }, [value])

  useEffect(() => {
    const listOf = () =>
      formRef.current?.elements.namedItem('seizoen') as (HTMLSelectElement & { hfChoice?: 'key' | 'sent' }) | null
    const list = listOf()
    const choice = list?.hfChoice

    if (list && list.value !== pageValue.current) {
      if (choice === 'sent') {
        list.form?.requestSubmit()
      } else if (choice !== 'key') {
        list.value = pageValue.current
      }
    }

    // A page that comes back from the back/forward cache is as the visitor left it, with the
    // season that they chose in the list. It shows the season of the page again.
    const showPage = (event: PageTransitionEvent) => {
      const shown = listOf()

      if (event.persisted && shown) {
        shown.value = pageValue.current
      }
    }

    window.addEventListener('pageshow', showPage)

    return () => {
      window.removeEventListener('pageshow', showPage)
    }
  }, [])

  const choose = (event: ChangeEvent<HTMLSelectElement>) => {
    if (!byKey.current) {
      event.currentTarget.form?.requestSubmit()
    }
  }

  const confirm = (event: KeyboardEvent<HTMLSelectElement>) => {
    const list = event.currentTarget

    if (event.key === 'Enter') {
      // Enter on a list that still shows the season of the page has nothing to confirm.
      if (list.value !== value) {
        event.preventDefault()
        list.form?.requestSubmit()
      }
    } else if (choosesByKey(event)) {
      byKey.current = true
    }
  }

  // A list with one season has nothing to choose.
  if (options.length < 2) {
    return null
  }

  // What the line for paper says. A choice that has the word of the list in it, such as
  // "Alle seizoenen", says it alone.
  const chosen = options.find((option) => option.value === value)?.label

  return (
    <>
      <form
        {...props}
        action={action}
        aria-label={`${label} kiezen`}
        autoComplete="off"
        className={classNames('hf-season-picker', className)}
        data-hint={hintId}
        method="get"
        ref={formRef}
      >
        {Object.entries(fields).map(([name, fieldValue]) => (
          <input key={name} name={name} type="hidden" value={fieldValue} />
        ))}
        <div className="hf-season-picker-row">
          <div className="hf-season-picker-field">
            <label className={scripted ? 'hf-visually-hidden' : undefined} htmlFor={id}>
              {label}
            </label>
            <Select
              aria-describedby={scripted ? hintId : undefined}
              className="hf-select-styled"
              defaultValue={value}
              id={id}
              key={value}
              name="seizoen"
              onBlur={(event) => {
                byKey.current = false
                event.currentTarget.value = value
              }}
              onChange={choose}
              onKeyDown={confirm}
              onKeyUp={() => {
                byKey.current = false
              }}
              onPointerDown={() => {
                byKey.current = false
              }}
              size={size}
              // Before the script has run, `recordEarlyChoice` describes the list itself.
              suppressHydrationWarning
            >
              {options.map((option) => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          </div>
          <Button hidden={scripted} type="submit">
            Toon
          </Button>
        </div>
        {/* In the form: nothing comes beside it, so the space around it stays as it is. */}
        {chosen !== undefined && (
          <p className="hf-season-picker-chosen">
            {chosen.toLowerCase().includes(label.toLowerCase()) ? chosen : `${label} ${chosen}`}
          </p>
        )}
        {!scripted && <script>{recordEarlyChoice}</script>}
      </form>
      {/*
       * From the server, hidden and not tied to the list: without script nothing changes at
       * once. `recordEarlyChoice` ties it to the list where script is on.
       */}
      <Text appearance="meta" className="hf-visually-hidden" hidden={!scripted} id={hintId}>
        De pagina wisselt direct van seizoen. Kies met de pijltjes en bevestig met Enter.
      </Text>
    </>
  )
}
