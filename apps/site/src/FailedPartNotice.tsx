import { Link, Text } from '@fansite/design-system'

import { hasFailedPart } from './part-failure'

/**
 * The one line of a public page of which a part could not be read, or nothing (#2449). It
 * stands under the heading of the page, before the first card. The empty address is that of
 * the page itself, with its choices.
 */
export function FailedPartNotice() {
  return hasFailedPart() ? (
    <Text>
      Een deel van deze pagina kunnen we nu even niet laten zien. Dat ligt aan ons, niet aan jou.{' '}
      <Link href="">Probeer het opnieuw</Link>
    </Text>
  ) : null
}
