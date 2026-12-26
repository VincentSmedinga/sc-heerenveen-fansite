// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { HelpState } from '#src/help-message'

import { HelpForm } from './HelpForm'

const send = vi.hoisted(() => vi.fn<(previous: HelpState, formData: FormData) => Promise<HelpState>>())

vi.mock('./actions', () => ({ sendHelpMessage: send }))

// Vitest has no globals here, so Testing Library doesn't clean up by itself.
afterEach(cleanup)

describe('HelpForm', () => {
  it('fills the mail in with the page and the message when sending failed', async () => {
    send.mockResolvedValue({
      errors: {},
      failure: 'send',
      values: { bericht: 'Zo was het.', 'e-mail': 'tjalle@example.org', naam: 'Tjalle' },
    })
    render(<HelpForm page={{ address: 'https://example.org/spelers/a', name: 'Speler A', path: '/spelers/a' }} />)

    fireEvent.click(screen.getByRole('button', { name: 'Stuur naar de redactie' }))

    const link = await screen.findByRole('link', { name: 'fansite@heerenveen.org' })
    const { searchParams } = new URL(link.getAttribute('href') ?? '')

    expect(searchParams.get('subject')).toBe('Help mee: Speler A')
    expect(searchParams.get('body')).toBe('Pagina: Speler A\r\nAdres: https://example.org/spelers/a\r\n\r\nZo was het.')
  })
})
