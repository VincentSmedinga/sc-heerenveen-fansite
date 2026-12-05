import { afterAll, beforeAll } from 'vitest'

/**
 * jsdom has no layout, so the options measure 0. For a test of where the thumb stands, each
 * option gets a place of its own, 80px wide and 44px high: one after the other in a `row`, or
 * one under the other when they are `stacked`, as when they do not fit side by side.
 */
export const measureOptions = (layout: 'row' | 'stacked' = 'row') => {
  const names = ['offsetHeight', 'offsetLeft', 'offsetTop', 'offsetWidth'] as const
  const saved = names.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const)
  const index = (element: HTMLElement) => [...(element.parentElement?.children ?? [])].indexOf(element)

  beforeAll(() => {
    const define = (name: (typeof names)[number], get: (this: HTMLElement) => number) => {
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get })
    }

    define('offsetHeight', () => 44)
    define('offsetWidth', () => 80)
    define('offsetLeft', function (this: HTMLElement) {
      return layout === 'row' ? 80 * index(this) : 0
    })
    define('offsetTop', function (this: HTMLElement) {
      return layout === 'row' ? 0 : 44 * index(this)
    })
  })

  afterAll(() => {
    for (const [name, descriptor] of saved) {
      if (descriptor) {
        Object.defineProperty(HTMLElement.prototype, name, descriptor)
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, name)
      }
    }
  })
}
