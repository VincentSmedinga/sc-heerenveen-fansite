import type { ReactNode } from 'react'

import { type GitHubValue, repository } from '@fansite/db/site-status'
import { Card, CardLink, Heading, Link, List, Tag, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import {
  clockText,
  type DeployKey,
  deployKeys,
  deployNames,
  type SiteStatus,
  waitingRelease,
} from '#src/beheer/site-status-page'
import { updatesPath } from '#src/updates'

const repositoryUrl = `https://github.com/${repository}`

const list = new Intl.ListFormat('nl-NL', { type: 'conjunction' })

const checkWords = { failed: 'mislukt', passed: 'geslaagd', running: 'lopen nog' } as const

// The card Versie on Site › Stand (issue 3065): what runs against main, and what GitHub says of
// the release, the deploys, the checks and the pull requests.
export function VersionCard({ now, status }: { now: Date; status: SiteStatus }) {
  const { failed, known, tried } = status.github
  const value = failed ? undefined : known?.value
  // A failed deploy stays failed while GitHub does not answer, as in Te doen.
  const lastFailed = known ? failedKeys(known.value) : []
  const wrong = lastFailed.length > 0 || value?.checks === 'failed'

  return (
    <Card aria-labelledby="versie-kop" surface={wrong ? 'warm' : 'default'}>
      <Heading id="versie-kop" level={2}>
        Versie
      </Heading>
      {value ? (
        <Lines status={status} value={value} />
      ) : (
        <>
          <Text>{noAnswer(tried, known && { at: known.at, version: versionOf(known.value) }, now)}</Text>
          {lastFailed.length > 0 && (
            <List lines role="list">
              <Line name="Deploys" wrong>
                {list.format(lastFailed.map((key) => deployNames[key]))} mislukt
              </Line>
            </List>
          )}
        </>
      )}
      <Card.Strip tone="blue">
        <CardLink href={repositoryUrl}>Naar GitHub</CardLink>
        <CardLink href={updatesPath}>Naar Updates</CardLink>
      </Card.Strip>
    </Card>
  )
}

const versionOf = ({ main, running }: GitHubValue) => (running ?? main).version

function noAnswer(tried: boolean, known: undefined | { at: Date; version: string }, now: Date) {
  if (!tried) return 'Nog niet opgehaald.'
  if (known === undefined) return 'GitHub antwoordt niet.'

  return `GitHub antwoordt niet. Laatst bekend: ${known.version}, ${clockText(known.at, now)}.`
}

const failedKeys = ({ deploys }: GitHubValue) => deployKeys.filter((key) => deploys[key]?.state === 'failed')

/** "productie, acceptatie en Storybook gelukt", or which of them failed. */
function deployText({ deploys }: GitHubValue, failed: readonly DeployKey[]) {
  if (failed.length > 0) return `${list.format(failed.map((key) => deployNames[key]))} mislukt`

  const passed = deployKeys.filter((key) => deploys[key])

  return passed.length === 0 ? 'nog niet bekend' : `${list.format(passed.map((key) => deployNames[key]))} gelukt`
}

function Line({ children, name, wrong = false }: { children: ReactNode; name: string; wrong?: boolean }) {
  return (
    <List.Item>
      <Text>
        {name} {wrong && <Tag tone="attention">Storing</Tag>}
      </Text>
      <Text appearance="meta">{children}</Text>
    </List.Item>
  )
}

function Lines({ status, value }: { status: SiteStatus; value: GitHubValue }) {
  const { checks, environment, pullRequests, running } = value
  const release = waitingRelease(status)
  const failed = failedKeys(value)

  return (
    <List lines role="list">
      <Line name={environment === 'production' ? 'Productie' : 'Acceptatie'}>{runningText(running)}</Line>
      <Line name="Updates">
        {release ? (
          <Link href={`${repositoryUrl}/pull/${release.number}`} icon="external-link">
            {release.version} wacht op regels
            <Text as="span" className="hf-visually-hidden">
              {' '}
              voor Updates, naar de release op GitHub
            </Text>
          </Link>
        ) : (
          'bijgewerkt'
        )}
      </Line>
      <Line name="Deploys" wrong={failed.length > 0}>
        {deployText(value, failed)}
      </Line>
      <Line name="Controles op main" wrong={checks === 'failed'}>
        {checks === null ? 'nog niet bekend' : checkWords[checks]}
      </Line>
      <Line name="Pull requests">
        {pullRequests.open === 0 ? (
          'geen open'
        ) : (
          <Link href={`${repositoryUrl}/pulls`} icon="external-link">
            {pullText(pullRequests)}
            <Text as="span" className="hf-visually-hidden">
              {' '}
              pull requests op GitHub
            </Text>
          </Link>
        )}
      </Line>
    </List>
  )
}

function pullText({ dependabot, open }: GitHubValue['pullRequests']) {
  const total = `${formatNumber(open)} open`

  if (dependabot === 0) return total
  if (dependabot === open) return `${total}, van Dependabot`

  return `${total}, waarvan ${formatNumber(dependabot)} van Dependabot`
}

function runningText(running: GitHubValue['running']) {
  if (running === null) return 'niet te bepalen'

  const { behind, version } = running
  const against =
    behind === 0 ? 'gelijk aan main' : `${formatNumber(behind)} ${behind === 1 ? 'commit' : 'commits'} achter main`

  return `versie ${version} · ${against}`
}
