// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { announcementOf, LiveRefresh, LiveState, type LiveStateData, refreshInterval } from './LiveRefresh'

const goal: LiveStateData = {
  final: 'Einde van de wedstrijd. Eindstand 1–0.',
  goals: 1,
  last: 'Doelpunt sc Heerenveen. Stand 1–0, 23e minuut.',
  live: true,
}

/** The page as the server builds it for a state, with one live part. */
const pageOf = (state: LiveStateData, body: string) =>
  `<html><body><div data-live-region="lineup">${body}</div><span data-live-state data-final="${state.final}" data-goals="${state.goals}" data-last="${state.last}" data-live="${state.live}" hidden></span></body></html>`

function Page({ state, stopAt = fourHoursFromNow }: { state: LiveStateData; stopAt?: number }) {
  return (
    <>
      <div data-live-region="lineup">kaart</div>
      <LiveState {...state} />
      <LiveRefresh href="/wedstrijden/2026-27/x" renderedAt={renderedAt} stopAt={stopAt} />
    </>
  )
}

const renderedAt = new Date('2026-11-08T15:42:00+01:00').getTime()
const fourHoursFromNow = renderedAt + 4 * 60 * 60 * 1000

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(renderedAt)
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  fetchMock.mockImplementation(() => Promise.resolve(new Response(pageOf({ ...goal, goals: 0, last: '' }, 'kaart'))))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const minute = async (times = 1) => {
  for (let index = 0; index < times; index++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(refreshInterval)
    })
  }
}

const hide = (hidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: hidden ? 'hidden' : 'visible' })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('what a screen reader hears', () => {
  const before: LiveStateData = { ...goal, goals: 0, last: '' }

  it('is the last goal with the stand when there are more goals', () => {
    expect(announcementOf(before, goal)).toBe(goal.last)
  })

  it('is the end of the match when it was live and is not any more', () => {
    expect(announcementOf(goal, { ...goal, live: false })).toBe(goal.final)
  })

  it('is nothing for a card, a substitution or a refresh without news', () => {
    expect(announcementOf(goal, goal)).toBe('')
  })
})

describe('the control of a live match', () => {
  it('shows the time of the page and says nothing at the first load', () => {
    render(<Page state={goal} />)

    expect(screen.getByText(/Bijgewerkt om/u).textContent).toBe('Bijgewerkt om 15:42')
    expect(screen.getByRole('status').textContent).toBe('')
    expect(screen.getByRole('button', { name: 'Ververs nu' })).toBeDefined()
    expect(screen.getByRole('switch', { name: 'Ververs automatisch' })).toHaveProperty('checked', true)
  })

  it('has the switch in a paragraph of its own under the button, and the status line last', () => {
    render(<Page state={goal} />)
    const status = screen.getByRole('status')
    const card = status.parentElement!
    const button = screen.getByRole('button', { name: 'Ververs nu' }).parentElement!
    const control = screen.getByRole('switch').closest('p')!

    expect([...card.children]).toEqual([card.firstElementChild, button, control, status])
    expect(button.tagName).toBe('P')
    expect(button.children).toHaveLength(1)
    expect(control.children).toHaveLength(1)
  })

  it('leaves the button and the switch off paper, and keeps the time of the last update', () => {
    render(<Page state={goal} />)

    for (const name of ['button', 'switch'] as const) {
      expect(screen.getByRole(name).closest('p')?.className).toContain('hf-screen-only')
    }

    expect(screen.getByText(/Bijgewerkt om/u).className).not.toContain('hf-screen-only')
  })

  it('leaves the link "Ververs nu" of a page without script off paper too', () => {
    const html = renderToStaticMarkup(<Page state={goal} />)

    expect(html).toMatch(
      /<p class="[^"]*hf-screen-only[^"]*"><a [^>]*href="\/wedstrijden\/2026-27\/x"[^>]*>Ververs nu<\/a>/u,
    )
  })

  it('has the status line right under the time when the match has ended', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(pageOf({ ...goal, live: false }, 'kaart'))))
    render(<Page state={goal} />)
    await minute()
    const status = screen.getByRole('status')

    expect([...status.parentElement!.children]).toEqual([screen.getByText(/Laatst bijgewerkt om/u), status])
  })

  it('asks for the page once a minute, without cookies and not as a visit', async () => {
    render(<Page state={goal} />)
    await minute()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/wedstrijden/2026-27/x')
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'omit', headers: { Accept: '*/*' } })

    await minute(2)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('announces a new goal and replaces the part that changed', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        new Response(pageOf({ ...goal, goals: 2, last: 'Doelpunt FC X. Stand 1–1, 40e minuut.' }, 'nieuw')),
      ),
    )
    render(<Page state={goal} />)
    await minute()

    expect(screen.getByRole('status').textContent).toBe('Doelpunt FC X. Stand 1–1, 40e minuut.')
    expect(document.querySelector('[data-live-region="lineup"]')?.textContent).toBe('nieuw')
  })

  it('says nothing for a refresh without news', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(pageOf(goal, 'kaart'))))
    render(<Page state={goal} />)
    await minute()

    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('stops at the end of the match and says so', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(pageOf({ ...goal, live: false }, 'kaart'))))
    render(<Page state={goal} />)
    await minute()

    expect(screen.getByRole('status').textContent).toBe(goal.final)
    expect(screen.queryByRole('button', { name: 'Ververs nu' })).toBeNull()

    await minute(3)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('waits while the tab is hidden and asks once when it is visible again', async () => {
    render(<Page state={goal} />)
    hide(true)
    await minute(3)
    expect(fetchMock).not.toHaveBeenCalled()

    hide(false)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('stops when the switch is off, and goes on when it is on again', async () => {
    render(<Page state={goal} />)
    fireEvent.click(screen.getByRole('switch'))
    await minute(2)
    expect(fetchMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('switch'))
    await minute()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('refreshes at once with "Ververs nu", also when the switch is off', async () => {
    render(<Page state={goal} />)
    fireEvent.click(screen.getByRole('switch'))
    fireEvent.click(screen.getByRole('button', { name: 'Ververs nu' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the page and the time when the request fails, and tries again a minute later', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'))
    render(<Page state={goal} />)
    await minute()

    expect(screen.getByText(/Bijgewerkt om/u).textContent).toBe('Bijgewerkt om 15:42')
    expect(document.querySelector('[data-live-region="lineup"]')?.textContent).toBe('kaart')

    await minute()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.getByText(/Bijgewerkt om/u).textContent).toBe('Bijgewerkt om 15:44')
  })

  it('stops four hours after the kick-off', async () => {
    render(<Page state={goal} stopAt={Date.now() + 90 * 1000} />)
    await minute(3)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('the refresh that sees the end', () => {
  const ended: LiveStateData = {
    final: 'Einde van de wedstrijd. Eindstand 2–0.',
    goals: 2,
    last: 'Doelpunt sc Heerenveen. Stand 2–0, 90e minuut plus 3.',
    live: false,
  }

  type Words = { course: string; lineup: string; notice?: string; result: string }

  const during: Words = { course: '1 doelpunt', lineup: '11 spelers', notice: 'We vullen dit in', result: 'Live 1–0' }
  const after: Words = { course: '2 doelpunten', lineup: '1 wissel', result: 'Gewonnen 2–0' }

  /** The inside of each part of a page of a match; the notice is there while it is told. */
  const header = ({ notice, result }: Words) => (
    <>
      {notice === undefined ? null : <div>{notice}</div>}
      <section>{result}</section>
    </>
  )
  const lineup = (words: Words) => <div>{words.lineup}</div>
  const course = (words: Words) => (
    <div>
      <a href="#verloop">Verloop</a> {words.course}
    </div>
  )

  /**
   * The page as the server builds it after the end: the same parts, the hidden line before the
   * result and outside its part, and no control.
   */
  const endedPage = renderToStaticMarkup(
    <>
      <div>
        <a href="/wedstrijden">Wedstrijden</a>
        <LiveState {...ended} />
        <div data-live-region="header">{header(after)}</div>
      </div>
      <div data-live-region="lineup">{lineup(after)}</div>
      <div data-live-region="course">{course(after)}</div>
    </>,
  )

  /** The page the server builds while the match is live: the hidden line ends the part. */
  function LivePage({ stopAt = fourHoursFromNow }: { stopAt?: number }) {
    return (
      <>
        <a href="/wedstrijden">Wedstrijden</a>
        <div data-live-region="header">
          {header(during)}
          <LiveState {...goal} />
        </div>
        <LiveRefresh href="/wedstrijden/2026-27/x" renderedAt={renderedAt} stopAt={stopAt} />
        <div data-live-region="lineup">{lineup(during)}</div>
        <div data-live-region="course">{course(during)}</div>
      </>
    )
  }

  const part = (name: string) => document.querySelector<HTMLElement>(`[data-live-region="${name}"]`)!
  const timeLine = () => screen.getByText(/bijgewerkt om/iu)
  const refreshNow = () => screen.getByRole('button', { name: 'Ververs nu' })
  const automatic = () => screen.getByRole('switch', { name: 'Ververs automatisch' })

  /** Chooses "Ververs nu" and waits for the answer. */
  const choose = async () => {
    await act(async () => {
      fireEvent.click(refreshNow())
      await vi.advanceTimersByTimeAsync(0)
    })
  }

  beforeEach(() => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(endedPage)))
  })

  it.each([
    ['once a minute', () => minute()],
    ['with "Ververs nu"', choose],
  ])('replaces the result with its notice, the line-up and the course, %s', async (_how, refresh) => {
    render(<LivePage />)
    await refresh()

    expect(part('header').textContent).toBe('Gewonnen 2–0')
    expect(part('lineup').innerHTML).toBe(renderToStaticMarkup(lineup(after)))
    expect(part('course').innerHTML).toBe(renderToStaticMarkup(course(after)))
  })

  it('keeps one hidden line at the end of the part that held it, with the new state', async () => {
    render(<LivePage />)
    await minute()

    // The space under the result depends on an element after it in the flow of the part.
    const lines = document.querySelectorAll('[data-live-state]')

    expect(lines).toHaveLength(1)
    expect(part('header').lastElementChild).toBe(lines[0])
    expect(lines[0]?.getAttribute('data-live')).toBe('false')
    expect(lines[0]?.hasAttribute('hidden')).toBe(true)
  })

  it('says the last goal and the end once, and stops', async () => {
    render(<LivePage />)
    await minute()
    const status = screen.getByRole('status')

    expect(status.textContent).toBe(`${ended.last} ${ended.final}`)
    expect(document.querySelectorAll('[role="status"], [aria-live]')).toHaveLength(1)
    expect(timeLine().textContent).toBe('Laatst bijgewerkt om 15:43')
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()

    await minute(3)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(status.textContent).toBe(`${ended.last} ${ended.final}`)
  })

  it.each([
    ['"Ververs nu"', refreshNow],
    ['the switch', automatic],
  ])('moves the focus from %s to the line with the time', async (_name, control) => {
    render(<LivePage />)
    control().focus()
    await minute()

    expect(document.activeElement).toBe(timeLine())
    expect(timeLine().tabIndex).toBe(-1)
  })

  it('moves the focus to the line with the time without scrolling', async () => {
    render(<LivePage />)
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    refreshNow().focus()
    await choose()

    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true })
    focus.mockRestore()
  })

  it('keeps the focus on a link in a part that changed', async () => {
    render(<LivePage />)
    screen.getByRole('link', { name: 'Verloop' }).focus()
    await minute()

    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Verloop' }))
    expect(part('course').textContent).toContain('2 doelpunten')
  })

  it('leaves the focus on a link outside the parts, and gives none to a page without it', async () => {
    const { unmount } = render(<LivePage />)
    const link = screen.getByRole('link', { name: 'Wedstrijden' })
    link.focus()
    await minute()

    expect(document.activeElement).toBe(link)
    unmount()

    render(<LivePage />)
    await minute()

    expect(document.activeElement).toBe(document.body)
  })

  it('moves the focus to the line with the time when the refresh stops after four hours', async () => {
    render(<LivePage stopAt={Date.now() + 30 * 1000} />)
    automatic().focus()
    await minute()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(timeLine())
  })

  it('leaves the focus on "Ververs nu" while the match is live', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(pageOf(goal, 'kaart'))))
    render(<LivePage />)
    refreshNow().focus()
    await choose()

    expect(document.activeElement).toBe(refreshNow())
    expect(timeLine().hasAttribute('tabindex')).toBe(false)
  })
})
