// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { BiographyHintsCard } from './BiographyHintsCard'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
})

const saved = 'De steekwoorden zijn opgeslagen.'
const card = (key: string, error?: string) => (
  <BiographyHintsCard
    hints="kopsterk"
    key={key}
    notice={saved}
    save={() => Promise.resolve(error === undefined ? {} : { error, value: 'te lang' })}
  />
)

describe('BiographyHintsCard', () => {
  it('moves the focus to the notice again after a second save with the same outcome', () => {
    const { rerender } = render(card('1'))

    expect(document.activeElement?.textContent).toBe(saved)

    screen.getByRole('textbox').focus()
    rerender(card('2'))

    expect(document.activeElement?.textContent).toBe(saved)
  })

  it('takes the notice away when a text is refused, and puts the focus on the box', async () => {
    render(card('1', 'Schrijf hoogstens 2000 tekens.'))
    fireEvent.click(screen.getByRole('button', { name: 'Steekwoorden opslaan' }))

    await waitFor(() => expect(screen.queryByText(saved)).toBeNull())
    // The card moves the focus in an effect, which runs after the notice has gone.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox')))
  })
})
