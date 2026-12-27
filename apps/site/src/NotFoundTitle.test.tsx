import type * as React from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { NotFoundTitle } from './NotFoundTitle'

// renderToStaticMarkup doesn't run effects, so run them at once. What the browser does with
// the title is in e2e/not-found-title.spec.ts.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof React>()),
  useLayoutEffect: (effect: () => void) => effect(),
}))

afterEach(() => {
  vi.unstubAllGlobals()
})

/** The title the component puts first in the head, with this branch in the meta tag. */
function titleWith(branch: string | undefined) {
  const prepend = vi.fn()

  vi.stubGlobal('document', {
    createElement: () => ({ textContent: '' }),
    head: { prepend },
    querySelector: (selector: string) =>
      selector === 'meta[name="review-branch"]' && branch !== undefined ? { content: branch } : null,
  })
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe = vi.fn()
    },
  )
  renderToStaticMarkup(<NotFoundTitle title="Pagina niet gevonden" />)

  return prepend.mock.calls[0]?.[0].textContent
}

describe('the title of "Pagina niet gevonden" in the browser', () => {
  it('has the name of the site', () => {
    expect(titleWith(undefined)).toBe('Pagina niet gevonden – sc Heerenveen Fansite')
  })

  it('keeps the branch when the layout has put one in a meta tag', () => {
    expect(titleWith('feat/125-pnpm-review')).toBe(
      'feat/125-pnpm-review · Pagina niet gevonden – sc Heerenveen Fansite',
    )
  })
})
