import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { rulesOf } from '../css-rules'

const src = join(import.meta.dirname, '..')
const read = (file: string) => readFileSync(join(src, file), 'utf8')
const declarations = (file: string, selector: string) =>
  rulesOf(read(file))
    .filter((rule) => rule.selector.endsWith(selector))
    .map((rule) => rule.declaration)

// jsdom doesn't apply rules in a cascade layer, so the test takes the selector of the rule from
// flow.css and asks which elements of a form it matches.
const aboveButton = rulesOf(read('utilities/flow.css')).find(
  (rule) => rule.selector.includes('.hf-form-buttons') && rule.declaration === 'margin-block-end: var(--hf-space-l)',
)!.selector

/** The names of the children of a form that get the large step. */
const spaced = (children: string, form = 'hf-form') => {
  document.body.innerHTML = `<form class="${form}">${children}</form>`

  return [...document.body.querySelectorAll(aboveButton)].map((element) => element.getAttribute('data-name'))
}

const field = '<div class="hf-field" data-name="first"></div><div class="hf-field" data-name="last"></div>'
const button = '<button class="hf-button"></button>'
const trap = '<div class="hf-visually-hidden"></div>'
const hidden = '<input type="hidden">'

describe('the space above the button of a form', () => {
  it.each([
    ['a button', button],
    ['a row of buttons', '<div class="hf-form-buttons"></div>'],
    ['a button with a link beside it', '<div class="hf-form-actions"></div>'],
    ['two buttons', button + button],
    ['a button with a line and a link under it', `${button}<p></p><p></p>`],
    ['a button with a notice under it', `${button}<div class="hf-notice">Bewaard</div>`],
    ['a trap for robots and the button', trap + button],
    ['two hidden inputs and the button', hidden + hidden + button],
  ])('is the large step under the last field before %s', (_name, end) => {
    expect(spaced(field + end)).toEqual(['last'])
  })

  it('does not change for a button halfway', () => {
    expect(spaced(`${field}${button}<div class="hf-field"></div>`)).toEqual([])
  })

  it.each([
    ['a form on one line', 'hf-form hf-form-inline', field],
    ['a form of cards', 'hf-form', `<div class="hf-card"></div>${field}`],
  ])('does not change %s', (_name, form, children) => {
    expect(spaced(children + button, form)).toEqual([])
  })
})

describe('the space between the text of a field and the field', () => {
  it.each([
    ['components/field/field.css', '.hf-field', 'gap: var(--hf-space-s)'],
    ['components/field/field.css', '.hf-field-text', 'gap: 0.125rem'],
    ['components/field-group/field-group.css', '.hf-field-group', 'gap: var(--hf-space-s)'],
    ['components/field-group/field-group.css', '.hf-field-group > legend', 'margin-block-end: var(--hf-space-s)'],
    ['components/radio-group/radio-group.css', '.hf-radio-group', 'gap: var(--hf-space-s)'],
    ['components/radio-group/radio-group.css', '.hf-radio-group > legend', 'margin-block-end: var(--hf-space-s)'],
    ['components/pick-list/pick-list.css', '.hf-pick-list-group', 'gap: var(--hf-space-s)'],
    ['components/pick-list/pick-list.css', '.hf-pick-list-group > legend', 'margin-block-end: var(--hf-space-s)'],
    [
      'components/quiz-question/quiz-question.css',
      'legend.hf-quiz-question-text:has(+ .hf-quiz-question-answers)',
      'margin-block-end: var(--hf-space-s)',
    ],
    [
      'components/rating-scale/rating-scale.css',
      '.hf-rating-scale-box',
      'padding-block-start: calc(var(--hf-space-s) - var(--hf-space-xs))',
    ],
  ])('is the small step in %s: %s', (file, selector, declaration) => {
    expect(declarations(file, selector)).toContain(declaration)
  })
})
