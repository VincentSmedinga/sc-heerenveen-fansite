'use client'

import { Page } from '@fansite/design-system'
import { usePathname } from 'next/navigation'

import { helpPath, helpRouteOf } from './help-routes'

/**
 * The line above the footer that leads to the form Help mee (#2537), with the address of the
 * page it stands on. A layout gets no path, so this is a client component: usePathname gives
 * it, also when the server renders the HTML and after a click without a reload. A page no
 * visitor can write about has no line; the error page and "niet gevonden" turn it off with
 * `data-hf-no-invitation`.
 */
export function HelpInvitation() {
  const pathname = usePathname()

  return helpRouteOf(pathname) === undefined ? null : (
    <Page.Invitation
      href={`${helpPath}?pagina=${encodeURIComponent(pathname)}`}
      label="Help mee"
      text="Weet je meer? Help mee"
    />
  )
}
