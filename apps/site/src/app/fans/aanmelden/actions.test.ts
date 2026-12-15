import { redirect } from 'next/navigation'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { newCode } from './actions'

const { getDatabase, handleNewCode, sendSignUpMail } = vi.hoisted(() => ({
  getDatabase: vi.fn(() => {
    throw new Error('The database was used.')
  }),
  handleNewCode: vi.fn(),
  sendSignUpMail: vi.fn(),
}))

vi.mock('#src/env', () => ({ originOf: () => 'https://example.org' }))
vi.mock('#src/fans/new-code', () => ({ handleNewCode }))

vi.mock('#src/database', () => ({ getDatabase }))
vi.mock('#src/fans/sign-up-mail', () => ({
  sendCeilingMail: vi.fn(),
  sendMailCeilingMail: vi.fn(),
  sendSignUpMail,
}))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
  redirect: vi.fn(),
}))
vi.mock('next/server', () => ({ after: vi.fn() }))

afterEach(() => vi.unstubAllEnvs())

describe('newCode', () => {
  it.each([
    ['sent', 'nieuw'],
    ['wait', 'wacht'],
    ['limited', 'limiet'],
  ])('leads to the page with the words for %s', async (answer, melding) => {
    getDatabase.mockReturnValueOnce({ db: {} } as never)
    handleNewCode.mockResolvedValueOnce({ answer })
    await newCode('ref')

    expect(redirect).toHaveBeenLastCalledWith(`/fans/aanmelden/verstuurd?melding=${melding}&ref=ref`)
  })

  it('leads to the page of a link that does not work for a request that is gone', async () => {
    getDatabase.mockReturnValueOnce({ db: {} } as never)
    handleNewCode.mockResolvedValueOnce({ answer: 'gone' })
    vi.mocked(redirect).mockClear()
    await newCode('ref')

    // The real redirect stops the action, the mock doesn't: the first call is the answer.
    expect(vi.mocked(redirect).mock.calls[0]).toEqual(['/fans/aanmelden/bevestigen?fout=link'])
  })
})
