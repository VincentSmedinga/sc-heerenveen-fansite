import { adminStartShortcuts } from '#src/app/beheer/page'
import { AdminBar } from '#src/beheer/AdminBar'

// Render on each request: who is logged in is not known when the site is built.
export const dynamic = 'force-dynamic'

/**
 * The bar with the screens of the admin on /beheer itself, and under it the bar "Op deze
 * pagina:" with the cards of the start of the admin, for who has five or more. The pages below
 * it have the bar of the screens in [...rest]. It is in the slot because it goes between the
 * main menu and the Page.Body, and a layout under /beheer can only draw inside the Page.Body.
 * The bar of the screens is not drawn on the login pages, where nobody is logged in (see
 * AdminScreens).
 */
export default function AdminStartShortcuts() {
  return (
    <>
      <AdminBar />
      {adminStartShortcuts()}
    </>
  )
}
