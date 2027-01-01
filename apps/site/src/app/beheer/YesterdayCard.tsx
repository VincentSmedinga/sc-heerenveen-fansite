import type { ReportFigures } from '@fansite/db/day-figures'

import { Card, CardLink, Heading, List, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { visitsPath } from '#src/beheer/visits-page'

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

/** What the owner sees of the visits: the number, or why there is none. */
export type YesterdayVisits = { problem?: string; visitors?: number | undefined }

/**
 * The card Gisteren on the start of the admin: what the fans did the day before, and for the
 * owner also how many visitors there were, with a link to Site › Bezoek.
 */
export function YesterdayCard({ fans, visits }: { fans: ReportFigures['fans']; visits?: YesterdayVisits }) {
  const figures = [
    ...(visits?.visitors === undefined
      ? []
      : [{ figure: visits.visitors, label: visits.visitors === 1 ? 'bezoeker' : 'bezoekers' }]),
    {
      figure: fans.newAccounts,
      label: `${fans.newAccounts === 1 ? 'nieuwe fan' : 'nieuwe fans'}, ${formatNumber(fans.accounts)} in totaal`,
    },
    { figure: fans.predictions, label: 'Foarsizzing' },
    { figure: fans.raters, label: 'Útblinker: fans' },
    { figure: fans.picks, label: 'Fjouwer' },
    { figure: fans.quizEntries, label: 'Fankwis' },
  ]

  return (
    <Card aria-labelledby="gisteren-kop">
      <Heading id="gisteren-kop" level={2}>
        Gisteren
      </Heading>
      {visits?.problem && <Text>{visits.problem}</Text>}
      <List plain role="list" style={figuresStyle}>
        {figures.map(({ figure, label }) => (
          <List.Item key={label} style={figureStyle}>
            <Text as="span" style={numberStyle}>
              {formatNumber(figure)}
            </Text>{' '}
            <Text appearance="meta" as="span">
              {label}
            </Text>
          </List.Item>
        ))}
      </List>
      {visits && (
        <Card.Strip tone="blue">
          <CardLink href={visitsPath}>Naar Bezoek</CardLink>
        </Card.Strip>
      )}
    </Card>
  )
}
