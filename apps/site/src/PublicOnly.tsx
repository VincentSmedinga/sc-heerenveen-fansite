'use client'

import type { ReactNode } from 'react'

import { usePathname } from 'next/navigation'

/**
 * Shows its children on the public pages, not on the screens under /beheer. The root layout
 * wraps them in this: it draws every page and cannot read the address on the server.
 */
export function PublicOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return pathname === '/beheer' || pathname.startsWith('/beheer/') ? null : children
}
