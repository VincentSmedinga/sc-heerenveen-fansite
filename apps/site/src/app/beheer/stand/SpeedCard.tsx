import { type LighthouseResult, repository } from '@fansite/db/site-status'
import { Card, CardLink, Heading, Tag, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { clockText, momentText, type SiteStatus } from '#src/beheer/site-status-page'

import { FigureList } from '../FigureList'

const metricsUrl = `https://github.com/${repository}/actions/workflows/lighthouse.yml`

const seconds = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

// The card Snelheid on Site › Stand (issue 3065): the newest Lighthouse run.
export function SpeedCard({ now, status }: { now: Date; status: SiteStatus }) {
  const { failed, known, tried } = status.lighthouse
  const result = known?.value.result ?? undefined
  const wrong = !failed && result?.fixedPassed === false

  return (
    <Card aria-labelledby="snelheid-kop" surface={wrong ? 'warm' : 'default'}>
      <Heading id="snelheid-kop" level={2}>
        Snelheid
      </Heading>
      {!tried && <Text>Nog niet opgehaald.</Text>}
      {tried && failed && (
        <Text>
          GitHub antwoordt niet.
          {known && result ? ` Laatst bekend, ${clockText(known.at, now)}:` : ''}
        </Text>
      )}
      {tried && !failed && !result && <Text>Nog geen meting.</Text>}
      {result && <Result now={now} result={result} wrong={wrong} />}
      <Card.Strip tone="blue">
        <CardLink href={metricsUrl}>Naar de metingen</CardLink>
      </Card.Strip>
    </Card>
  )
}

function Result({ now, result, wrong }: { now: Date; result: LighthouseResult; wrong: boolean }) {
  const { fixedPassed, lcp, measuredAt, pages, score } = result

  return (
    <>
      <Text>
        Lighthouse van {momentText(new Date(measuredAt), now)} {wrong && <Tag tone="attention">Storing</Tag>}
      </Text>
      <Text appearance="meta">
        {formatNumber(pages)} {pages === 1 ? 'pagina' : 'pagina’s'}, vaste controles{' '}
        {fixedPassed ? 'geslaagd' : 'mislukt'}
      </Text>
      <FigureList
        figures={[
          { figure: `${seconds.format(lcp / 1000)} s`, label: 'grootste beeld op de telefoon, mediaan' },
          { figure: formatNumber(score), label: 'score op de telefoon, laagste' },
        ]}
      />
    </>
  )
}
