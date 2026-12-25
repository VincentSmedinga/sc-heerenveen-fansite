// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { VenueSwitch } from './VenueSwitch'

afterEach(cleanup)

describe('VenueSwitch', () => {
  const show = () =>
    render(<VenueSwitch label="Waar we speelden" panels={{ all: 'alle', away: 'uit', home: 'thuis' }} />)

  it('has buttons with a word alone, without icons (#2546)', () => {
    show()

    for (const name of ['Alle', 'Thuis', 'Uit']) {
      expect(screen.getByRole('button', { name }).querySelector('svg')).toBeNull()
    }
  })

  it('says which choice was made and shows its panel', () => {
    show()

    fireEvent.click(screen.getByRole('button', { name: 'Thuis' }))

    expect(screen.getByRole('status').textContent).toBe('Thuis gekozen')
    expect(screen.getByText('thuis')).toBeDefined()
  })
})
