'use client'

import { useLayoutEffect } from 'react'

import { withBranch } from './title'

/**
 * Keeps the tab of the browser on the title of "Pagina niet gevonden" (WCAG 2.4.2). The HTML
 * of the server has it, but after loading Next.js puts in the title of the route, which does
 * not know that the page called notFound() (#2711). So one place covers every route, also a
 * new one.
 *
 * It puts a title of its own first in the head, because the browser takes the first one, and
 * moves it back when React puts another before it. The titles of React stay as they are, so
 * the next page has its own as soon as this one is gone. A layout effect, so the observer is
 * off before it can see the title of that next page.
 */
export function NotFoundTitle({ title }: { title: string }) {
  useLayoutEffect(() => {
    // The dev server that `pnpm review` starts has the branch in a meta tag (see title.ts).
    const branch = document.querySelector<HTMLMetaElement>('meta[name="review-branch"]')?.content
    const own = document.createElement('title')

    own.textContent = withBranch(`${title} – sc Heerenveen Fansite`, branch)

    const keepFirst = () => {
      if (document.querySelector('title') !== own) {
        document.head.prepend(own)
      }
    }
    const observer = new MutationObserver(keepFirst)

    keepFirst()
    observer.observe(document.head, { childList: true })

    return () => {
      observer.disconnect()
      own.remove()
    }
  }, [title])

  return null
}
