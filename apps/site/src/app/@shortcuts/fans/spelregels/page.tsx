import { Page } from '@fansite/design-system'

import { rulesShortcuts } from '#src/fans/rules-shortcuts'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/** The bar of the page with the rules (see `rulesShortcuts`). */
export default function RulesShortcuts() {
  return <Page.Shortcuts items={rulesShortcuts} label="Op deze pagina:" />
}
