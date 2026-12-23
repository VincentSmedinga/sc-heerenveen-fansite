'use client'

import type { AdminRole } from '@fansite/db/schema'

import { NavigationBar } from '@fansite/design-system'
import { usePathname } from 'next/navigation'

import { logOut } from '#src/app/beheer/actions'

import { isLoginPage, menuFor } from './screens'

/**
 * The menu of the admin for the page the visitor is on: a row with the groups, and below it
 * a lighter row with the pages of the group (see menuFor). The server decides who gets it
 * and with which role (AdminBar); the browser's path tells which page is the current one,
 * as it does for the main menu, and the HTML of the server already has it. On a login page
 * there is no menu. Logging out is the last item of the first row: a button in a form with
 * the server action.
 */
export function AdminScreens({ firstName, role }: { firstName: string; role: AdminRole }) {
  const pathname = usePathname()

  if (isLoginPage(pathname)) {
    return null
  }

  const { first, second } = menuFor(role, pathname, firstName)

  return (
    <>
      <NavigationBar end={{ action: logOut, label: 'Uitloggen' }} label="Beheer" subitems={first} />
      {second ? <NavigationBar label={second.label} subitems={second.items} tone="light" /> : null}
    </>
  )
}
