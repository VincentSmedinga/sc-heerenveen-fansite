// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FilterForm } from './FilterForm'

const { push } = vi.hoisted(() => ({ push: vi.fn<(href: string, options: { scroll: boolean }) => void>() }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const options = [
  { label: 'Testkrant', value: 'testkrant' },
  { label: 'Omrop Fryslân', value: 'omrop-fryslan' },
  { label: 'Leeuwarder Courant', value: 'leeuwarder-courant' },
  { label: 'Voorbeeldblad', value: 'voorbeeldblad' },
]
const first = ['leeuwarder-courant', 'omrop-fryslan']

const form = (chosen: readonly string[], heading = 'Nieuws') => (
  <FilterForm
    action="/nieuws"
    chosen={chosen}
    first={first}
    heading={heading}
    legend="Bronnen"
    name="bron"
    options={options}
  />
)

const none: readonly string[] = []

/** A page whose router answers at once: the address becomes the choice. */
let back: () => void = () => undefined

function Page({ start = none }: { start?: readonly string[] }) {
  const [chosen, setChosen] = useState(start)

  useEffect(() => {
    back = () => {
      setChosen(start)
    }
  }, [start])
  push.mockImplementation((href) => {
    setChosen(new URL(href, 'https://example.test').searchParams.getAll('bron'))
  })

  return form(chosen, chosen.length === 0 ? 'Nieuws' : `Nieuws van ${chosen.join(', ')}`)
}

const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name })
const details = () => document.querySelector('details') as HTMLDetailsElement
const status = () => screen.getByRole('status')

beforeEach(() => {
  push.mockReset()
})

afterEach(cleanup)

describe('the filter', () => {
  it('shows the sources of `first` in that order, and the others in "Meer bronnen"', () => {
    render(<Page />)

    expect(screen.getAllByRole('checkbox', { hidden: true }).map((input) => input.getAttribute('value'))).toEqual([
      'leeuwarder-courant',
      'omrop-fryslan',
      'testkrant',
      'voorbeeldblad',
    ])
    expect(details().querySelector('summary')?.textContent).toBe('Meer bronnen')
    expect(details().querySelectorAll('input')).toHaveLength(2)
    expect(details().open).toBe(false)
  })

  it('opens "Meer bronnen" when a source in it is chosen as the page loads', () => {
    render(<Page start={['testkrant']} />)

    expect(details().open).toBe(true)
  })

  it('applies a box at once, without scrolling, from page 1, in the order of the list', async () => {
    render(<Page />)

    await act(() => fireEvent.click(box('Omrop Fryslân')))
    await act(() => fireEvent.click(box('Testkrant')))

    expect(push.mock.calls).toEqual([
      ['/nieuws?bron=omrop-fryslan', { scroll: false }],
      ['/nieuws?bron=testkrant&bron=omrop-fryslan', { scroll: false }],
    ])
  })

  it('keeps the focus on the box, the fold open and the choice checked', async () => {
    render(<Page />)

    act(() => {
      details().open = true
    })
    box('Testkrant').focus()
    await act(() => fireEvent.click(box('Testkrant')))

    expect(document.activeElement).toBe(box('Testkrant'))
    expect(details().open).toBe(true)
    expect(box('Testkrant').checked).toBe(true)
  })

  it('says to a screen reader that the list is updated', async () => {
    render(<Page />)

    expect(status().textContent).toBe('')
    await act(() => fireEvent.click(box('Omrop Fryslân')))

    expect(status().textContent).toBe('De lijst is bijgewerkt: Nieuws van omrop-fryslan.')
  })

  it('checks the boxes as the address says after Back', async () => {
    render(<Page />)

    await act(() => fireEvent.click(box('Omrop Fryslân')))
    await act(() => {
      back()
    })

    expect(box('Omrop Fryslân').checked).toBe(false)
  })

  it('has no button Toon with JavaScript, and has one without', () => {
    render(<Page />)

    expect(screen.queryByRole('button', { name: 'Toon' })).toBeNull()
    expect(renderToStaticMarkup(form([]))).toContain('<button type="submit">Toon</button></form>')
  })
})
