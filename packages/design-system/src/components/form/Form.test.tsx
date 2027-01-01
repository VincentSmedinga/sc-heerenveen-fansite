import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Form } from './Form'

describe('Form', () => {
  it('is a form that leaves the validation to the site', () => {
    const { container } = render(<Form>Inhoud</Form>)

    expect(container.firstElementChild?.tagName).toBe('FORM')
    expect(container.firstElementChild?.className).toBe('hf-form')
    expect(container.firstElementChild?.hasAttribute('novalidate')).toBe(true)
  })

  it('can bring back the validation of the browser', () => {
    const { container } = render(<Form noValidate={false} />)

    expect(container.firstElementChild?.hasAttribute('novalidate')).toBe(false)
  })

  it('is no wider than short answers need with narrow', () => {
    const { container } = render(<Form narrow />)

    expect(container.firstElementChild?.className).toBe('hf-form hf-form-narrow')
  })

  it('puts its fields on one line with inline', () => {
    const { container } = render(<Form inline />)

    expect(container.firstElementChild?.className).toBe('hf-form hf-form-inline')
  })

  it('keeps the other attributes next to its class', () => {
    const { container } = render(<Form action="/contact" className="extra" method="post" />)

    expect(container.firstElementChild?.className).toBe('hf-form extra')
    expect(container.firstElementChild?.getAttribute('action')).toBe('/contact')
    expect(container.firstElementChild?.getAttribute('method')).toBe('post')
  })
})

describe('Form.Buttons', () => {
  it('is a group around the buttons of a form, with its own class', () => {
    const { container } = render(
      <Form>
        <Form.Buttons className="extra" id="knoppen">
          Knoppen
        </Form.Buttons>
      </Form>,
    )
    const buttons = container.querySelector('form > div')

    expect(buttons?.className).toBe('hf-form-buttons extra')
    expect(buttons?.id).toBe('knoppen')
    expect(buttons?.textContent).toBe('Knoppen')
  })
})

describe('Form.Actions', () => {
  it('is a row with its class that keeps the order of what is in it', () => {
    const { container } = render(
      <Form>
        <Form.Actions className="extra">
          <button type="submit">Verstuur</button>
          <a href="#hulp">Hulp</a>
        </Form.Actions>
      </Form>,
    )
    const row = container.querySelector('.hf-form-actions')

    expect(row?.classList.contains('extra')).toBe(true)
    expect([...(row?.children ?? [])].map((child) => child.textContent)).toEqual(['Verstuur', 'Hulp'])
  })
})

describe('Form.Row', () => {
  it('is a div with its class around the fields', () => {
    const { container } = render(
      <Form.Row>
        <p>veld</p>
      </Form.Row>,
    )

    expect(container.innerHTML).toBe('<div class="hf-form-row"><p>veld</p></div>')
  })
})

describe('Form.Group', () => {
  it('is a flow of its own in the form, with what the caller gives it', () => {
    render(
      <Form>
        <Form.Group aria-label="Testclub" role="group">
          <p>Veld</p>
        </Form.Group>
      </Form>,
    )

    expect(screen.getByRole('group', { name: 'Testclub' }).className).toBe('hf-form-group hf-flow')
  })
})
