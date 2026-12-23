// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { ChoiceForm } from './ChoiceForm'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
})

describe('the box to keep a spelling (#2399)', () => {
  it('is there only for the chosen profile', () => {
    render(
      <ChoiceForm
        action={() => Promise.resolve({})}
        name="Smit"
        options={[
          { label: 'Jan Smit', value: '1' },
          { label: 'Piet Smit', value: '2' },
          { label: 'Heeft geen profiel', value: 'geen' },
        ]}
        spellings={[
          { label: 'Bewaar bij Jan Smit', value: '1' },
          { label: 'Bewaar bij Piet Smit', value: '2' },
        ]}
        value={undefined}
      />,
    )

    expect(screen.queryByRole('checkbox')).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: 'Piet Smit' }))

    expect(screen.getAllByRole('checkbox')).toEqual([screen.getByRole('checkbox', { name: 'Bewaar bij Piet Smit' })])
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false)

    fireEvent.click(screen.getByRole('radio', { name: 'Heeft geen profiel' }))

    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})
