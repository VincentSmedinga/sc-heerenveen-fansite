import { Card, CardLink, Heading, Link, List, SplitBar, type SplitBarPart, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { readDataSummary } from '#src/beheer/dashboard/data'

import { dataPath } from '#src/beheer/quality'

// The name on the left and the number in words on the right, under each other where narrow.
const rowStyle = {
  alignItems: 'baseline',
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--hf-space-xs) var(--hf-space-s)',
  justifyContent: 'space-between',
} as const

/** The card Gegevens on the start of the admin: how complete the data is, in three bars. */
export function DataCard({ summary }: { summary: Awaited<ReturnType<typeof readDataSummary>> }) {
  const { attendance, lineUps, squads } = summary
  const gapRow = (name: string, { missing, present }: { missing: number; present: number }) => ({
    name,
    note: missing === 0 ? 'niets ontbreekt' : `${formatNumber(missing)} ${missing === 1 ? 'ontbreekt' : 'ontbreken'}`,
    parts: [
      { count: present, tone: 'whole' },
      { count: missing, tone: 'theirs' },
    ] satisfies SplitBarPart[],
  })
  const rows = [
    {
      name: 'Selecties',
      note: `${formatNumber(squads.compleet)} compleet, ${formatNumber(squads.bijna)} bijna, ${formatNumber(squads.deels)} deels`,
      parts: [
        { count: squads.compleet, tone: 'whole' },
        { count: squads.bijna, tone: 'came-on' },
        { count: squads.deels, tone: 'theirs' },
      ] satisfies SplitBarPart[],
    },
    gapRow('Opstellingen', lineUps),
    gapRow('Toeschouwers', attendance),
  ]

  return (
    <Card aria-labelledby="gegevens-kop">
      <Heading id="gegevens-kop" level={2}>
        Gegevens
      </Heading>
      <List lines role="list">
        {rows.map(({ name, note, parts }) => (
          <List.Item className="hf-flow" key={name}>
            <Text style={rowStyle}>
              <Link href={dataPath}>
                {name}
                <Text as="span" className="hf-visually-hidden">
                  {' '}
                  per seizoen
                </Text>
              </Link>
              <Text appearance="meta" as="span">
                {note}
              </Text>
            </Text>
            <SplitBar parts={parts} />
          </List.Item>
        ))}
      </List>
      <Card.Strip tone="blue">
        <CardLink href={dataPath}>Alle gegevens per seizoen</CardLink>
      </Card.Strip>
    </Card>
  )
}
