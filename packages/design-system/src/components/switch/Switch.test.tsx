import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Switch } from './Switch'

describe('Switch', () => {
  it('is a checkbox with the role switch, named by its label', () => {
    render(<Switch checked label="Ververs automatisch" onChange={() => undefined} />)

    const control = screen.getByRole('switch', { name: 'Ververs automatisch' })

    expect(control.getAttribute('type')).toBe('checkbox')
    expect(control).toHaveProperty('checked', true)
  })

  it('tells the page when it is turned off', () => {
    const onChange = vi.fn()

    render(<Switch checked label="Ververs automatisch" onChange={onChange} />)
    fireEvent.click(screen.getByRole('switch'))

    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('is described by the line under its label, which is not part of the label', () => {
    render(<Switch description="Andere fans zien dan je schermnaam." label="Mijn naam in de standen" />)

    const control = screen.getByRole('switch', { name: 'Mijn naam in de standen' })

    expect(control.getAttribute('aria-describedby')).toBe(screen.getByText('Andere fans zien dan je schermnaam.').id)
    expect(control.closest('label')?.textContent).toBe('Mijn naam in de standen')
  })

  it('keeps the description a page gave it, next to its own', () => {
    render(<Switch aria-describedby="uitleg" description="Meer." label="Ververs automatisch" />)

    const ids = screen.getByRole('switch').getAttribute('aria-describedby')?.split(' ')

    expect(ids).toHaveLength(2)
    expect(ids?.[0]).toBe('uitleg')
  })

  it('has no wrapper without a description', () => {
    const { container } = render(<Switch label="Ververs automatisch" />)

    expect(container.querySelector('.hf-switch-with-description')).toBeNull()
  })
})
