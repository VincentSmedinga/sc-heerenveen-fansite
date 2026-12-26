import { act, fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { recordEarlyChoice } from './recordEarlyChoice'
import { choosesByKey, SeasonPicker } from './SeasonPicker'

const options = [
  { label: '2026/27', value: '2026-27' },
  { label: '2025/26', value: '2025-26' },
  { label: '2024/25', value: '2024-25' },
]

const css = () => readFileSync(join(import.meta.dirname, 'season-picker.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

/** A key press on the list, with the `change` that a closed list sends in some browsers. */
function pressKeyThatChooses(list: HTMLSelectElement, key: string, chosen: string) {
  fireEvent.keyDown(list, { key })
  list.value = chosen
  fireEvent.change(list)
  fireEvent.keyUp(list, { key })
}

/** Renders the picker and counts the times its form is sent, without leaving the test. */
function setup(value = '2026-27') {
  const sent = vi.fn()
  const result = render(<SeasonPicker action="/wedstrijden/kies" options={options} value={value} />)
  const list = screen.getByRole('combobox', { name: 'Seizoen' }) as HTMLSelectElement

  list.form?.addEventListener('submit', (event) => {
    event.preventDefault()
    sent(new FormData(list.form as HTMLFormElement).get('seizoen'))
  })

  return { ...result, list, sent }
}

describe('SeasonPicker', () => {
  it('is a form that gets, named Seizoen kiezen, to the address it is given', () => {
    render(<SeasonPicker action="/wedstrijden/kies" options={options} value="2025-26" />)
    const form = screen.getByRole('form', { name: 'Seizoen kiezen' })

    expect(form.tagName).toBe('FORM')
    expect(form.getAttribute('method')).toBe('get')
    expect(form.getAttribute('action')).toBe('/wedstrijden/kies')
  })

  it('names the form and the list after the label that it is given, for a second picker on a page', () => {
    render(
      <SeasonPicker action="/spelers/doelpunten" label="Seizoen van de doelpunten" options={options} value="2025-26" />,
    )

    expect(screen.getByRole('form', { name: 'Seizoen van de doelpunten kiezen' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Seizoen van de doelpunten' })).toBeTruthy()
  })

  it('does not let the browser fill the list from an earlier visit, so it always shows the season of the page', () => {
    render(<SeasonPicker action="/wedstrijden/kies" options={options} value="2025-26" />)

    expect(screen.getByRole('form').getAttribute('autocomplete')).toBe('off')
  })

  it('has a list named Seizoen, called seizoen, with the seasons in order and the season of the page chosen', () => {
    const { list } = setup('2025-26')

    expect(document.querySelector('label')?.textContent).toBe('Seizoen')
    expect(list.name).toBe('seizoen')
    expect([...list.options].map((option) => [option.value, option.textContent])).toEqual([
      ['2026-27', '2026/27'],
      ['2025-26', '2025/26'],
      ['2024-25', '2024/25'],
    ])
    expect(list.value).toBe('2025-26')
  })

  it('sends the value of the season to the route, as the button does without script', () => {
    const { list, sent } = setup('2025-26')

    list.value = '2024-25'
    fireEvent.submit(list.form as HTMLFormElement)

    expect(sent).toHaveBeenCalledWith('2024-25')
  })

  it('sends the fields it is given along with the season, as hidden fields', () => {
    render(
      <SeasonPicker
        action="/wedstrijden/resultaten/kies"
        fields={{ competitie: 'eredivisie' }}
        options={options}
        value="2026-27"
      />,
    )

    const field = document.querySelector<HTMLInputElement>('form input[type="hidden"]')

    expect(field?.name).toBe('competitie')
    expect(field?.value).toBe('eredivisie')
    expect(document.querySelectorAll('form input[type="hidden"]')).toHaveLength(1)
  })

  it('has no hidden fields unless it is given some', () => {
    setup()

    expect(document.querySelector('form input[type="hidden"]')).toBeNull()
  })

  it('renders nothing when there is one season or none, because there is nothing to choose', () => {
    const { container, rerender } = render(
      <SeasonPicker action="/wedstrijden/kies" options={options.slice(0, 1)} value="2026-27" />,
    )

    expect(container.innerHTML).toBe('')

    rerender(<SeasonPicker action="/wedstrijden/kies" options={[]} value="2026-27" />)

    expect(container.innerHTML).toBe('')
  })

  describe('the line for paper', () => {
    const line = () => document.querySelector('.hf-season-picker-chosen')

    it('says which season the page shows, outside the row that paper leaves out', () => {
      render(<SeasonPicker action="/wedstrijden/kies" options={options} value="2025-26" />)

      expect(line()?.textContent).toBe('Seizoen 2025/26')
      expect(line()?.closest('.hf-season-picker-row')).toBeNull()
    })

    it('is in the form, so no element comes beside the form and its hidden hint', () => {
      const { container } = render(<SeasonPicker action="/wedstrijden/kies" options={options} value="2025-26" />)

      expect(line()?.parentElement?.tagName).toBe('FORM')
      expect(container.children).toHaveLength(2)
      expect(container.lastElementChild?.className).toContain('hf-visually-hidden')
    })

    it('uses the label that the picker is given', () => {
      render(<SeasonPicker action="/wedstrijden/kies" label="Jaargang" options={options} value="2025-26" />)

      expect(line()?.textContent).toBe('Jaargang 2025/26')
    })

    it('says a choice that has the word of the label in it alone', () => {
      render(
        <SeasonPicker
          action="/spelers/doelpunten"
          label="Seizoen"
          options={[{ label: 'Alle seizoenen', value: 'alle' }, ...options]}
          value="alle"
        />,
      )

      expect(line()?.textContent).toBe('Alle seizoenen')
    })

    it('is not there when there is no picker', () => {
      render(<SeasonPicker action="/wedstrijden/kies" options={options.slice(0, 1)} value="2026-27" />)

      expect(line()).toBeNull()
    })
  })

  describe('with script', () => {
    it('hides the button Toon, which stays in the page for a visitor without script', () => {
      setup()

      expect(screen.getByText('Toon').closest('button')?.hidden).toBe(true)
      expect(screen.getByText('Toon').closest('button')?.getAttribute('type')).toBe('submit')
    })

    it('hides the label and the line about the page from the eye, and keeps them for a screen reader', () => {
      const { list } = setup()
      const hint = document.getElementById(list.getAttribute('aria-describedby') ?? '')

      expect(document.querySelector('label')?.className).toBe('hf-visually-hidden')
      expect(hint?.className).toContain('hf-visually-hidden')
      expect(screen.getByRole('combobox', { name: 'Seizoen' })).toBe(list)
    })

    it('tells before a choice that the page changes at once, in text that describes the list', () => {
      const { list } = setup()
      const hint = document.getElementById(list.getAttribute('aria-describedby') ?? '')

      expect(hint?.textContent).toContain('De pagina wisselt direct van seizoen.')
      expect(hint?.textContent).toContain('Enter')
      expect(hint?.previousElementSibling?.tagName).toBe('FORM')
    })

    it('sends the form when a season is chosen with the mouse or a finger', () => {
      const { list, sent } = setup()

      fireEvent.pointerDown(list)
      list.value = '2025-26'
      fireEvent.change(list)

      expect(sent).toHaveBeenCalledExactlyOnceWith('2025-26')
    })

    it('sends the form when a season is chosen from the open list with the keyboard, which the list reports without a key press on itself', () => {
      const { list, sent } = setup()

      list.value = '2024-25'
      fireEvent.change(list)

      expect(sent).toHaveBeenCalledExactlyOnceWith('2024-25')
    })

    it('does not send the form at each arrow key, so every season can be reached with the keyboard', () => {
      const { list, sent } = setup()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      pressKeyThatChooses(list, 'ArrowDown', '2024-25')
      pressKeyThatChooses(list, 'ArrowUp', '2025-26')

      expect(sent).not.toHaveBeenCalled()
      expect(list.value).toBe('2025-26')
    })

    it('does not send the form at a letter either, which jumps to the season that starts with it', () => {
      const { list, sent } = setup()

      pressKeyThatChooses(list, '2', '2025-26')

      expect(sent).not.toHaveBeenCalled()
    })

    it('sends the form on Enter when a season other than the season of the page is chosen', () => {
      const { list, sent } = setup()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      const notCancelled = fireEvent.keyDown(list, { key: 'Enter' })

      expect(sent).toHaveBeenCalledExactlyOnceWith('2025-26')
      expect(notCancelled).toBe(false)
    })

    it('does nothing on Enter when the list shows the season of the page', () => {
      const { list, sent } = setup()

      const notCancelled = fireEvent.keyDown(list, { key: 'Enter' })

      expect(sent).not.toHaveBeenCalled()
      expect(notCancelled).toBe(true)
    })

    it('sends a choice with the mouse after the keyboard was used', () => {
      const { list, sent } = setup()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      fireEvent.pointerDown(list)
      list.value = '2024-25'
      fireEvent.change(list)

      expect(sent).toHaveBeenCalledExactlyOnceWith('2024-25')
    })

    it('puts the season of the page back when the list loses the focus without a confirmed choice', () => {
      const { list, sent } = setup()

      pressKeyThatChooses(list, 'ArrowDown', '2024-25')
      act(() => {
        fireEvent.blur(list)
      })

      expect(list.value).toBe('2026-27')
      expect(sent).not.toHaveBeenCalled()
    })
  })

  describe('before the script has run (#2658)', () => {
    let container: HTMLElement

    afterEach(() => {
      container.remove()
      vi.restoreAllMocks()
    })

    /**
     * The page as the server sends it, with the script in the HTML run as the browser would,
     * and the script of the site still to come. `start` runs that one.
     */
    function serve() {
      const picker = <SeasonPicker action="/wedstrijden/kies" options={options} value="2026-27" />

      container = document.body.appendChild(document.createElement('div'))
      container.innerHTML = renderToString(picker)

      const form = container.querySelector('form') as HTMLFormElement
      const script = form.querySelector('script') as HTMLScriptElement
      const list = form.querySelector('select') as HTMLSelectElement
      const sent = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit').mockImplementation(() => undefined)

      // jsdom does not run the scripts in the HTML.
      vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script)
      new Function(script.textContent ?? '')()

      return { list, sent, start: () => act(async () => void hydrateRoot(container, picker)) }
    }

    /** A choice with the mouse, a finger or the open list. */
    function choose(list: HTMLSelectElement, value: string) {
      list.value = value
      fireEvent.change(list)
    }

    it('has the script in the HTML of the server, and not after the script of the site', async () => {
      const { start } = serve()

      expect(container.querySelector('form > script')?.textContent).toBe(recordEarlyChoice)

      await start()

      expect(container.querySelector('script')).toBeNull()
    })

    it('tells before a choice that the page changes, also before the script of the site runs', () => {
      const { list } = serve()
      const hint = document.getElementById(list.getAttribute('aria-describedby') ?? '')

      expect(hint?.textContent).toContain('De pagina wisselt direct van seizoen.')
    })

    it('does not describe the list without script, and keeps the line hidden', () => {
      const html = new DOMParser().parseFromString(
        renderToString(<SeasonPicker action="/wedstrijden/kies" options={options} value="2026-27" />),
        'text/html',
      )

      expect(html.querySelector('select')?.hasAttribute('aria-describedby')).toBe(false)
      expect(html.getElementById(html.querySelector('form')?.getAttribute('data-hint') ?? '')?.hidden).toBe(true)
    })

    it('hydrates without a complaint and keeps the description, now in sight of a screen reader', async () => {
      const complaints = vi.spyOn(console, 'error')
      const { list, start } = serve()

      await start()

      const hint = document.getElementById(list.getAttribute('aria-describedby') ?? '')

      expect(hint?.hidden).toBe(false)
      expect(complaints).not.toHaveBeenCalled()
    })

    it('sends a choice that was made before the script started', async () => {
      const { list, sent, start } = serve()

      choose(list, '2024-25')
      await start()

      expect(sent).toHaveBeenCalledOnce()
      expect(list.value).toBe('2024-25')
    })

    it('sends nothing when nothing was chosen', async () => {
      const { sent, start } = serve()

      await start()

      expect(sent).not.toHaveBeenCalled()
    })

    it('sends nothing for a list that the browser filled, after back or a reload, and shows the page', async () => {
      const { list, sent, start } = serve()

      // The browser sets the value without a `change`.
      list.value = '2024-25'
      await start()

      expect(sent).not.toHaveBeenCalled()
      expect(list.value).toBe('2026-27')
    })

    it('waits for Enter after a choice with a key', async () => {
      const { list, sent, start } = serve()

      list.focus()
      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      await start()

      expect(sent).not.toHaveBeenCalled()
      expect(list.value).toBe('2025-26')

      fireEvent.keyDown(list, { key: 'Enter' })

      expect(sent).toHaveBeenCalledOnce()
    })

    it('sends a choice with a key that Enter confirmed before the script started', async () => {
      const { list, sent, start } = serve()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      fireEvent.keyDown(list, { key: 'Enter' })
      await start()

      expect(sent).toHaveBeenCalledOnce()
    })

    it('puts back a choice with a key when the list lost the focus before the script started', async () => {
      const { list, sent, start } = serve()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      fireEvent.blur(list)

      expect(list.value).toBe('2026-27')

      await start()

      expect(sent).not.toHaveBeenCalled()
    })

    it('sends a choice with the mouse after the keyboard was used', async () => {
      const { list, sent, start } = serve()

      pressKeyThatChooses(list, 'ArrowDown', '2025-26')
      fireEvent.pointerDown(list)
      choose(list, '2024-25')
      await start()

      expect(sent).toHaveBeenCalledOnce()
    })

    it('shows the season of the page again when the page comes back from the back/forward cache', async () => {
      const { list, start } = serve()

      await start()
      list.value = '2024-25'
      fireEvent(window, new PageTransitionEvent('pageshow', { persisted: false }))

      expect(list.value).toBe('2024-25')

      fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }))

      expect(list.value).toBe('2026-27')
    })
  })

  describe('choosesByKey', () => {
    const press = (key: string, modifiers: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey', boolean>> = {}) =>
      choosesByKey({ altKey: false, ctrlKey: false, key, metaKey: false, ...modifiers })

    it('is true for the keys that move through a closed list, and for a letter or digit', () => {
      for (const key of [
        'ArrowDown',
        'ArrowUp',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'End',
        'PageUp',
        'PageDown',
        '2',
        'a',
      ]) {
        expect(press(key), key).toBe(true)
      }
    })

    it('is false for Enter, Tab, Escape and the space bar, which open or leave the list', () => {
      for (const key of ['Enter', 'Tab', 'Escape', ' ']) {
        expect(press(key), key).toBe(false)
      }
    })

    it('is false for a shortcut, such as Alt and the arrow down, which opens the list', () => {
      expect(press('ArrowDown', { altKey: true })).toBe(false)
      expect(press('a', { ctrlKey: true })).toBe(false)
      expect(press('a', { metaKey: true })).toBe(false)
    })
  })

  describe('season-picker.css', () => {
    it('keeps the hidden button hidden whatever the button style says', () => {
      expect(css()).toMatch(/button\[hidden\]\s*\{\s*display: none;/)
    })

    it('lets the list be as wide as its content and not the width of a field, and the row wrap', () => {
      expect(css()).toMatch(/inline-size: auto/)
      expect(css()).toMatch(/flex-wrap: wrap/)
    })
  })
})
