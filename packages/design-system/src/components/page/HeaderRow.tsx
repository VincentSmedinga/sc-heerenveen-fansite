'use client'

import { type ComponentPropsWithoutRef, useEffect, useRef } from 'react'

import { followHeader } from './followHeader'

/**
 * The `header` element of Page.Header, with the script that follows it (see followHeader.ts).
 * A component of its own, so that the Page stays on the server.
 */
export const HeaderRow = (props: ComponentPropsWithoutRef<'header'>) => {
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => (headerRef.current === null ? undefined : followHeader(headerRef.current)), [])

  return <header {...props} ref={headerRef} />
}
