import { beforeEach, describe, expect, it, vi } from 'vitest'

import { readTribuneCard, storyLines } from './tribune-card'

const { listStories } = vi.hoisted(() => ({ listStories: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/stories', () => ({ listStories }))

describe('what the card of Fan ’e tribune says', () => {
  it.each([
    [[], 'Je hebt nog geen verhaal geschreven. Dat kan bij een wedstrijd of een speler.'],
    [['approved'], 'Je hebt 1 verhaal op de site.'],
    [['approved', 'approved', 'waiting'], 'Je hebt 2 verhalen op de site. 1 wacht op de redactie.'],
    [['waiting', 'waiting'], 'Je hebt nog geen verhaal op de site. 2 wachten op de redactie.'],
    [['rejected'], 'Je hebt nog geen verhaal geschreven. Dat kan bij een wedstrijd of een speler.'],
  ])('for the stories %j', (statuses, line) => {
    expect(storyLines(statuses.map((status) => ({ status, subject: { kind: 'match' } }) as never))).toEqual([line])
  })
})

describe('the card of Fan ’e tribune on the page Fans', () => {
  beforeEach(() => {
    listStories.mockReset().mockResolvedValue([{ status: 'approved', subject: { kind: 'match' } }])
  })

  it('has a soft button to write and a link to "Je verhalen", and no tag', async () => {
    const card = await readTribuneCard({ disabledAt: null, id: 5 })

    expect(card).toMatchObject({
      action: { href: '/fans/fan-e-tribune', label: 'Schrijf een verhaal' },
      game: 'tribune',
      heading: 'Fan ’e tribune',
      more: { href: '/fans/fan-e-tribune#je-verhalen', label: 'Je verhalen' },
    })
    expect(card).not.toHaveProperty('tag')
  })

  it('has only the link to the stories for a blocked account', async () => {
    const card = await readTribuneCard({ disabledAt: new Date('2026-12-01T00:00:00Z'), id: 5 })

    expect(card?.action).toMatchObject({ label: 'Je verhalen' })
    expect(card).not.toHaveProperty('more')
  })

  it('has no card for a visitor, and is logged and left out when the stories can not be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    listStories.mockRejectedValue(new Error('no database'))

    expect(await readTribuneCard(undefined)).toBeUndefined()
    expect(await readTribuneCard({ disabledAt: null, id: 5 })).toBeUndefined()
    expect(console.error).toHaveBeenCalledOnce()
  })
})
