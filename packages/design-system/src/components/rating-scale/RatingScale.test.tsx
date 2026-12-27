import { fireEvent, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { contrast, role } from '../../tokens/colourRoles'
import { RatingScale } from './RatingScale'

const grades = ['3', '4', '5', '6', '7', '8', '9']

describe('RatingScale', () => {
  it('is a fieldset named by the player, with seven radio buttons from 3 to 9 in order', () => {
    render(<RatingScale halfName="half-1" id="cijfer-1" legend="Testspeler A" name="cijfer-1" />)
    const group = screen.getByRole('group', { name: 'Testspeler A' })

    expect(group.tagName).toBe('FIELDSET')
    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(grades)
    for (const grade of grades) {
      expect(screen.getByRole('radio', { name: grade }).closest('label')?.textContent).toBe(grade)
    }
  })

  it('has no default choice', () => {
    render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" />)

    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toHaveLength(0)
  })

  it('chooses the grade it is given, as a number or as the text the server returns', () => {
    const { unmount } = render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" value={7} />)

    expect((screen.getByRole('radio', { name: '7' }) as HTMLInputElement).checked).toBe(true)
    unmount()
    render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" value="9" />)
    expect((screen.getByRole('radio', { name: '9' }) as HTMLInputElement).checked).toBe(true)
  })

  it('sends the chosen grade with the form under its name, and nothing when none is chosen', () => {
    const { container } = render(
      <form>
        <RatingScale halfName="h" id="c" legend="Testspeler A" name="cijfer-1" required={false} />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement

    expect(new FormData(form).getAll('cijfer-1')).toEqual([])
    fireEvent.click(screen.getByRole('radio', { name: '8' }))
    expect(new FormData(form).getAll('cijfer-1')).toEqual(['8'])
  })

  it('has a checkbox +½ named for the player, off unless it is given, that sends 1 under its own name', () => {
    const { container, unmount } = render(
      <form>
        <RatingScale halfName="half-1" id="c" legend="Testspeler A" name="cijfer-1" required={false} />
      </form>,
    )
    const form = container.querySelector('form') as HTMLFormElement
    const half = screen.getByRole('checkbox', { name: '+½ voor Testspeler A' }) as HTMLInputElement

    expect(half.checked).toBe(false)
    expect(half.hasAttribute('required')).toBe(false)
    expect(new FormData(form).getAll('half-1')).toEqual([])
    fireEvent.click(half)
    fireEvent.click(screen.getByRole('radio', { name: '7' }))
    expect(new FormData(form).getAll('cijfer-1')).toEqual(['7'])
    expect(new FormData(form).getAll('half-1')).toEqual(['1'])
    unmount()
    render(<RatingScale half halfName="half-1" id="c" legend="Testspeler A" name="cijfer-1" />)
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true)
  })

  it('has the parts of the number beside the legend, hidden from a screen reader', () => {
    render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" />)

    const shown = document.querySelector('.hf-rating-scale-shown')

    expect(shown?.getAttribute('aria-hidden')).toBe('true')
    expect(shown?.textContent).toBe('+3456789½')
  })

  it('puts the id on the first radio button, so a link goes to it, and numbers the others', () => {
    render(<RatingScale halfName="h" id="cijfer-1" legend="Testspeler A" name="cijfer-1" />)

    expect(screen.getByRole('radio', { name: '3' }).id).toBe('cijfer-1')
    expect(screen.getByRole('radio', { name: '9' }).id).toBe('cijfer-1-7')
    expect(screen.getByRole('checkbox').id).toBe('cijfer-1-half')
  })

  it('is required by default, and not when it says so', () => {
    const { rerender } = render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" />)

    expect(screen.getAllByRole('radio').every((radio) => radio.hasAttribute('required'))).toBe(true)
    rerender(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" required={false} />)
    expect(screen.getAllByRole('radio').some((radio) => radio.hasAttribute('required'))).toBe(false)
  })

  it('shows the line under the legend, and leaves it out when it is empty', () => {
    const { rerender } = render(
      <RatingScale halfName="h" id="c" legend="Testspeler A" line="Keeper · 90 min" name="c" />,
    )

    expect(document.getElementById('c-line')?.textContent).toBe('Keeper · 90 min')
    expect(screen.getByRole('group').getAttribute('aria-describedby')).toBe('c-line')
    rerender(<RatingScale halfName="h" id="c" legend="Testspeler A" line="" name="c" />)
    expect(document.getElementById('c-line')).toBeNull()
    expect(screen.getByRole('group').hasAttribute('aria-describedby')).toBe(false)
  })

  it('ties the error to the group, in text that starts with Fout, and marks the group', () => {
    render(
      <RatingScale
        error="Geef Testspeler A een cijfer."
        halfName="h"
        id="c"
        legend="Testspeler A"
        line="Keeper"
        name="c"
      />,
    )
    const group = screen.getByRole('group', { name: 'Testspeler A' })

    expect(group.getAttribute('aria-describedby')).toBe('c-line c-error')
    expect(document.getElementById('c-error')?.textContent).toBe('Fout: Geef Testspeler A een cijfer.')
    expect(group.hasAttribute('data-invalid')).toBe(true)
  })

  it('has no error mark without an error', () => {
    render(<RatingScale halfName="h" id="c" legend="Testspeler A" name="c" />)

    expect(screen.getByRole('group').hasAttribute('data-invalid')).toBe(false)
  })

  it('passes other props to the fieldset', () => {
    render(<RatingScale className="extra" data-extra="1" halfName="h" id="c" legend="Testspeler A" name="c" />)

    const group = screen.getByRole('group')

    expect(group.className).toContain('hf-rating-scale')
    expect(group.className).toContain('extra')
    expect(group.getAttribute('data-extra')).toBe('1')
  })
})

// jsdom doesn't apply rules in a cascade layer, so these read the file's text,
// without the comments.
const css = readFileSync(join(import.meta.dirname, 'rating-scale.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

describe('the look of a RatingScale', () => {
  it('makes each button at least as big as a control, in rows of two, four and eight', () => {
    expect(css).toContain('min-block-size: var(--hf-size-control);')
    expect(css).toContain('min-inline-size: var(--hf-size-control);')
    expect(css).toContain('repeat(2, minmax(var(--hf-size-control), 4rem))')
    expect(css).toContain('@container hf-rating-scale (inline-size >= 11.75rem)')
    expect(css).toContain('repeat(4, minmax(var(--hf-size-control), 4rem))')
    expect(css).toContain('@container hf-rating-scale (inline-size >= 24.25rem)')
    expect(css).toContain('repeat(7, minmax(var(--hf-size-control), 4rem))')
  })

  it('draws +½ as a pill, and a chosen button in the colours of a selection in forced colours', () => {
    expect(css).toMatch(/&\.hf-rating-scale-half > span \{\s*border-radius: calc\(var\(--hf-size-control\) \/ 2\);/)
    expect(css.slice(css.indexOf('@media (forced-colors: active)'))).toMatch(
      /input:checked \+ span \{\s*background-color: Highlight;\s*border-color: Highlight;\s*color: HighlightText;/,
    )
  })

  it('shows each part of the number only when its button is chosen, and + only for a half alone', () => {
    for (const grade of [3, 4, 5, 6, 7, 8, 9]) {
      expect(css).toContain(`.hf-rating-scale:has(input[value='${grade}']:checked) [data-grade='${grade}']`)
    }
    expect(css).toContain('.hf-rating-scale:has(.hf-rating-scale-half > input:checked) [data-half]')
    expect(css).toContain(
      ".hf-rating-scale:has(.hf-rating-scale-half > input:checked):not(:has(input[type='radio']:checked)) [data-plus]",
    )
  })

  it('puts the number at the top, beside the name: the legend floats, so it is in the content', () => {
    // A legend that is drawn in the border of the fieldset is above the content, so the number,
    // placed from the top of the content, would stand a line lower than the name.
    expect(css).toMatch(/> legend \{\s*float: inline-start;/)
    expect(css).toMatch(/\.hf-rating-scale-shown \{[^}]*inset-block-start: 0;[^}]*position: absolute;/)
  })

  it('marks only the whole grades of a group with an error', () => {
    expect(css).toContain(
      ".hf-rating-scale[data-invalid] .hf-rating-scale-grade > input[type='radio']:not(:checked) + span",
    )
  })

  it('follows the width of the card, not of the screen', () => {
    expect(css).toContain('container-type: inline-size;')
    expect(css).toMatch(/@container hf-rating-scale \(inline-size >= /)
    expect(css).not.toMatch(/@media \((?:min|max)-width/)
  })

  it('takes its colours from colour roles, never from a scale', () => {
    expect(css).not.toMatch(/var\(--hf-colour-(?:blue|grey|red|steel|sand)-/)
  })

  it.each(['light', 'dark'] as const)('has a chosen button whose number reaches 4.5:1 in %s', (theme) => {
    expect(contrast(role('text-on-button')[theme], role('background-button')[theme])).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['light', 'dark'] as const)('has numbers and borders with enough contrast in %s', (theme) => {
    for (const surface of ['surface', 'surface-soft', 'surface-strong']) {
      expect(contrast(role('text-highlight')[theme], role('background-surface')[theme])).toBeGreaterThanOrEqual(4.5)
      expect(contrast(role('border-input')[theme], role(`background-${surface}`)[theme])).toBeGreaterThanOrEqual(3)
      expect(contrast(role('text-accent')[theme], role('background-surface')[theme])).toBeGreaterThanOrEqual(3)
    }
  })
})
