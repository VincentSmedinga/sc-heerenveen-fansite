import { showsAcceptanceHeader } from './acceptance-header'
import { currentBlackTheme } from './black-theme'

/**
 * How the top of the page looks, as `appearance` of `Page`. The black theme goes before the red
 * header of the test environment, so the owner can look at it there.
 */
export async function pageAppearance() {
  if ((await currentBlackTheme()) !== undefined) {
    return 'black'
  }

  return (await showsAcceptanceHeader()) ? 'acceptance' : 'default'
}
