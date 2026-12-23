import type { Metadata } from 'next'

import { Card, Heading, Link, Page, Text } from '@fansite/design-system'

import { singleHeadedAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'

import { supportersPath } from '../paths'
import { ForgetAddressForm } from '../SupporterForms'
import { forgetAddress } from './actions'

// Render on each request: who is logged in is not known when the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Een geblokkeerd adres weer toelaten',
}

// The page of the owner to let a blocked address sign up again (issue 1458, a page of its own
// since issue 2422). An editor or an author who types the address gets "niet gevonden".
export default async function AllowAddressPage() {
  await requireRole('owner')

  return (
    <Page.Main areas={singleHeadedAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={supportersPath} icon="arrow-left">
            Fanaccounts
          </Link>
        </Text>
        <Heading level={1}>Een geblokkeerd adres weer toelaten</Heading>
      </Page.Cell>
      <Page.Cell area="main">
        <Card as="div">
          <Text>
            Als een geblokkeerd account verdwijnt, bewaart de site 12 maanden de hash van het adres, zodat het niet
            opnieuw kan aanmelden. Hier haal je die eerder weg.
          </Text>
          <ForgetAddressForm action={forgetAddress} />
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
