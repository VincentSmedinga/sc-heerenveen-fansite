import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Fragment, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { Button } from '../components/button/Button'
import { Form } from '../components/form/Form'
import { Honeypot } from '../components/honeypot/Honeypot'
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

/** The names of the children of a real Form that get the large step. */
const spaced = (children: ReactNode, inline = false) => {
  const { container, unmount } = render(<Form inline={inline}>{children}</Form>)
  const names = [...container.querySelectorAll(aboveButton)].map((element) => element.getAttribute('data-name'))

  unmount()

  return names
}

const field = (
  <>
    <div className="hf-field" data-name="first" />
    <div className="hf-field" data-name="last" />
  </>
)
const button = <Button type="submit">Opslaan</Button>
const soft = (
  <Button appearance="soft" type="submit">
    Opslaan
  </Button>
)
const unseen = (
  <Button className="hf-visually-hidden" type="submit">
    Opslaan
  </Button>
)
const trap = <Honeypot name="website" />
const hidden = <input type="hidden" />

describe('the space above the button of a form', () => {
  it.each<[string, ReactNode]>([
    ['a button', button],
    ['a soft button', soft],
    ['a row of buttons', <Form.Buttons key="buttons">{button}</Form.Buttons>],
    ['a button with a link beside it', <Form.Actions key="actions">{button}</Form.Actions>],
    ['two buttons', [<Fragment key="a">{button}</Fragment>, <Fragment key="b">{soft}</Fragment>]],
    ['a button with a line and a link under it', [<Fragment key="a">{button}</Fragment>, <p key="b" />, <p key="c" />]],
    [
      'a button with a notice under it',
      [
        <Fragment key="a">{button}</Fragment>,
        <div className="hf-notice" key="b">
          Bewaard
        </div>,
      ],
    ],
    ['a trap for robots and the button', [<Fragment key="a">{trap}</Fragment>, <Fragment key="b">{button}</Fragment>]],
    [
      'two hidden inputs and the button',
      [
        <Fragment key="a">{hidden}</Fragment>,
        <Fragment key="b">{hidden}</Fragment>,
        <Fragment key="c">{button}</Fragment>,
      ],
    ],
  ])('is the large step under the last field before %s', (_name, end) => {
    expect(
      spaced(
        <>
          {field}
          {end}
        </>,
      ),
    ).toEqual(['last'])
  })

  it('does not count a button that is not on the screen, such as the first one for Enter', () => {
    expect(
      spaced(
        <>
          {unseen}
          {field}
          {button}
        </>,
      ),
    ).toEqual(['last'])
    expect(
      spaced(
        <>
          {field}
          {unseen}
        </>,
      ),
    ).toEqual([])
  })

  it('does not change for a button halfway', () => {
    expect(
      spaced(
        <>
          {field}
          {button}
          <div className="hf-field" />
        </>,
      ),
    ).toEqual([])
  })

  it.each<[string, boolean, ReactNode]>([
    ['a form on one line', true, field],
    [
      'a form of cards',
      false,
      <Fragment key="cards">
        <div className="hf-card" />
        {field}
      </Fragment>,
    ],
  ])('does not change %s', (_name, inline, children) => {
    expect(
      spaced(
        <>
          {children}
          {button}
        </>,
        inline,
      ),
    ).toEqual([])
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
