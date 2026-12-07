import { Link, Text } from '@fansite/design-system'

/** The one button of the card Aan de beurt, a link named with the match for a screen reader. */
export function StepButton({ clubs, href, label }: { clubs: string; href: string; label: string }) {
  return (
    <Text>
      <Link href={href}>
        {label}
        <Text as="span" className="hf-visually-hidden">
          : {clubs}
        </Text>
      </Link>
    </Text>
  )
}
