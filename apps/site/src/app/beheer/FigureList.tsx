import { List, Text } from '@fansite/design-system'

// The figures side by side where there is room, two on a phone, one with large text.
const figuresStyle = {
  display: 'grid',
  gap: 'var(--hf-space-s) var(--hf-space-l)',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(7.5em, 100%), 1fr))',
} as const

const figureStyle = { display: 'flex', flexDirection: 'column' } as const

const numberStyle = {
  fontSize: 'var(--hf-figure-large-font-size)',
  fontVariantNumeric: 'tabular-nums',
  fontWeight: 'var(--hf-figure-font-weight)',
  lineHeight: 1.15,
} as const

/** Large figures in a card of the admin, each with the words for what it counts. */
export function FigureList({ figures }: { figures: readonly { figure: string; label: string }[] }) {
  return (
    <List plain role="list" style={figuresStyle}>
      {figures.map(({ figure, label }) => (
        <List.Item key={label} style={figureStyle}>
          <Text as="span" style={numberStyle}>
            {figure}
          </Text>{' '}
          <Text appearance="meta" as="span">
            {label}
          </Text>
        </List.Item>
      ))}
    </List>
  )
}
