// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CopyOpenMessages } from './CopyOpenMessages'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const clipboard = (writeText: (text: string) => Promise<void>) =>
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

const press = () => fireEvent.click(screen.getByRole('button', { name: 'Kopieer de open berichten' }))

describe('CopyOpenMessages', () => {
  it('puts the text on the clipboard and says that it worked, with the focus', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    clipboard(writeText)
    render(<CopyOpenMessages text="De berichten" />)
    press()

    await waitFor(() => expect(document.activeElement?.textContent).toBe('De open berichten staan op het klembord.'))
    expect(writeText).toHaveBeenCalledWith('De berichten')
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('shows the text in a field to copy by hand when copying fails', async () => {
    clipboard(() => Promise.reject(new Error('refused')))
    render(<CopyOpenMessages text="De berichten" />)
    press()

    await waitFor(() => expect(document.activeElement?.textContent).toContain('Kopiëren is niet gelukt'))
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Tekst van de open berichten' }).value).toBe(
      'De berichten',
    )
  })
})
