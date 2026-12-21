import type { ReactNode } from 'react'

import { Link, Page, Text } from '@fansite/design-system'

/**
 * The link back of a page of Fans (#2328): above the heading, in the area `back` of a page
 * with `pageAreas({ back: true })`. It says only the name of the page it goes back to, such as
 * "Fans" or "Foarsizzing", with an arrow that a screen reader skips. It is a link, never a
 * button.
 */
export function BackLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Page.Back>
      <Text>
        <Link href={href} icon="arrow-left">
          {children}
        </Link>
      </Text>
    </Page.Back>
  )
}
