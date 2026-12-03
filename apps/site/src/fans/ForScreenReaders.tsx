import { Text } from '@fansite/design-system'

/**
 * Words only for a screen reader, after a heading or a button that is there for more matches
 * on the page, so each one names its own: "Volgende wedstrijd: Proefstad SV".
 */
export const ForScreenReaders = ({ children }: { children: string }) => (
  <Text as="span" className="hf-visually-hidden">
    {children}
  </Text>
)
