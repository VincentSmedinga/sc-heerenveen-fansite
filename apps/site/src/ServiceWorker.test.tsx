// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ServiceWorker } from './ServiceWorker'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
  vi.unstubAllEnvs()
  Reflect.deleteProperty(navigator, 'serviceWorker')
})

/** A browser with service workers, whose register() answers with `answer`. */
function withServiceWorkers(answer: Promise<unknown> = Promise.resolve({})) {
  const register = vi.fn(() => answer)

  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } })

  return register
}

describe('ServiceWorker', () => {
  it('registers /sw.js in a build for the host, and shows nothing', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const register = withServiceWorkers()

    const { container } = render(<ServiceWorker />)

    expect(register).toHaveBeenCalledExactlyOnceWith('/sw.js')
    expect(container.innerHTML).toBe('')
  })

  it('registers nothing under next dev', () => {
    vi.stubEnv('NODE_ENV', 'development')
    const register = withServiceWorkers()

    render(<ServiceWorker />)

    expect(register).not.toHaveBeenCalled()
  })

  it('does nothing in a browser without service workers', () => {
    vi.stubEnv('NODE_ENV', 'production')

    expect(() => render(<ServiceWorker />)).not.toThrow()
  })

  it('goes on without the worker when the browser refuses it', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const register = withServiceWorkers(Promise.reject(new Error('The operation is insecure.')))

    render(<ServiceWorker />)
    // Vitest fails the run on a rejection that nobody handles, so this waits for one.
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(register).toHaveBeenCalledOnce()
  })
})
