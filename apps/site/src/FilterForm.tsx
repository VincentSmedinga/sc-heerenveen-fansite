'use client'

import { Button, CheckboxGroup, type CheckboxGroupOption, Form, Text } from '@fansite/design-system'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'

import { filterHref, filterQuery } from './filter-query'

type FilterFormProps = {
  /** The path of the page, where the form goes without JavaScript. */
  action: '/nieuws' | '/nieuws/podcasts'
  /** The values that the address has chosen. */
  chosen: readonly string[]
  /** The values that are shown at once, in this order; the others wait in "Meer bronnen". */
  first?: readonly string[]
  /** The heading of the page for this choice, which the line for a screen reader says. */
  heading: string
  /** The name of the group of checkboxes. */
  legend: string
  /** The parameter of the address, one value for each box that is checked. */
  name: string
  /** The boxes, in the order of the list. */
  options: readonly CheckboxGroupOption[]
}

const boxesOf = (form: HTMLFormElement | null) =>
  Array.from(form?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [])

const sameValues = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((value) => other.includes(value))

/**
 * The filter of /nieuws and /nieuws/podcasts (#2546). With JavaScript a box applies the choice
 * at once, without loading the page again: the focus stays on the box, the page doesn't scroll,
 * the list starts at page 1 again, and the heading, the title and the address follow. A line
 * that only a screen reader hears says that the list is updated (4.1.3). Without JavaScript the
 * form has its button and is a GET to the page, so a choice is an address that can be shared.
 */
export function FilterForm({ action, chosen, first, heading, legend, name, options }: FilterFormProps) {
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  // What the last box asked for, until the page has it.
  const asked = useRef<string[] | undefined>(undefined)
  const mounted = useRef(false)
  const [announcement, setAnnouncement] = useState('')
  // Whether the page is live in the browser: the server and a page without JavaScript say no.
  const live = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )
  const shown = first === undefined ? options : first.flatMap((value) => options.filter((item) => item.value === value))
  const rest = options.filter((item) => !shown.includes(item))
  // Open when a box in it is chosen as the page opens; later the visitor decides, so the value
  // stays the same.
  const [open] = useState(() => rest.some((item) => chosen.includes(item.value)))

  const apply = () => {
    const checked = new Set(
      boxesOf(form.current)
        .filter((box) => box.checked)
        .map((box) => box.value),
    )
    const values = options.map((item) => item.value).filter((value) => checked.has(value))

    asked.current = values
    setAnnouncement('')
    startTransition(() => {
      router.push(filterHref(action, filterQuery(name, values, 1)), { scroll: false })
    })
  }

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true

      // A box that was checked before the page was live has no button any more: apply it.
      const checked = boxesOf(form.current)
        .filter((box) => box.checked)
        .map((box) => box.value)

      if (!sameValues(checked, chosen)) {
        apply()
      }

      return
    }
    if (busy) {
      return
    }
    if (asked.current !== undefined && sameValues(asked.current, chosen)) {
      setAnnouncement(`De lijst is bijgewerkt: ${heading}.`)
    }
    asked.current = undefined

    // The browser keeps what was checked; after Back the boxes follow the address again.
    for (const box of boxesOf(form.current)) {
      box.checked = chosen.includes(box.value)
    }
    // `apply` reads what the boxes say, and only the first run calls it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, chosen, heading])

  return (
    <>
      <Form action={action} aria-busy={busy || undefined} autoComplete="off" method="get" onChange={apply} ref={form}>
        <CheckboxGroup
          {...(live ? {} : { className: 'hf-space-end-s' })}
          legend={legend}
          {...(rest.length > 0 ? { more: { open, options: rest, summary: 'Meer bronnen' } } : {})}
          name={name}
          options={shown}
          value={chosen}
        />
        {live ? null : <Button type="submit">Toon</Button>}
      </Form>
      <Text className="hf-visually-hidden" role="status">
        {announcement}
      </Text>
    </>
  )
}
