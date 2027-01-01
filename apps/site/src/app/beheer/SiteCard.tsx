import { Card, CardLink, Heading, Link, List, Tag, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { SiteFaults, SiteStatus } from '#src/beheer/site-status-page'

import { clockText, deployNames, siteFaults, staleText } from '#src/beheer/site-status-page'

import { standPath } from './stand/paths'

// A row: the name and what is going on, with the tag at the end, or under it when there is no
// room.
const rowStyle = {
  alignItems: 'start',
  columnGap: 'var(--hf-space-m)',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
} as const

/**
 * The card Site on the start of the admin (issue 3064), for the owner: a row for each thing
 * that is wrong, and one sentence for the rest. Only what is wrong gets a tag, and then the
 * card has the warm surface.
 */
export function SiteCard({ now, status }: { now: Date; status: SiteStatus }) {
  const faults = siteFaults(status, now)
  const rows = faultRows(faults, status)
  const rest = restText(faults, rows.length === 0)
  const { figuresAt } = status

  return (
    <Card aria-labelledby="site-kop" surface={rows.length > 0 || faults.staleSince ? 'warm' : 'default'}>
      <Heading id="site-kop" level={2}>
        Site
      </Heading>
      {rows.length > 0 && (
        <List lines role="list">
          {rows.map(({ detail, name }) => (
            <List.Item key={name} style={rowStyle}>
              <Text as="span">
                <Link href={standPath}>
                  {name}
                  <Text as="span" className="hf-visually-hidden">
                    {' '}
                    in Stand van de site
                  </Text>
                </Link>
                <Text appearance="meta" as="span" style={{ display: 'block' }}>
                  {detail}
                </Text>
              </Text>{' '}
              <Tag tone="attention">Storing</Tag>
            </List.Item>
          ))}
        </List>
      )}
      {faults.staleSince ? (
        <Text>{staleText(faults.staleSince, now)}</Text>
      ) : (
        <>
          {rest && <Text>{rest}</Text>}
          <Text appearance="meta">
            {figuresAt === undefined
              ? 'De importer heeft nog niet gemeten.'
              : `Bijgewerkt ${clockText(figuresAt, now)}.`}
          </Text>
        </>
      )}
      <Card.Strip tone="blue">
        <CardLink href={standPath}>Naar Stand van de site</CardLink>
      </Card.Strip>
    </Card>
  )
}

/** A row for each part that is wrong: imports, backup, server and what GitHub says. */
function faultRows({ backup, checksFailed, deploys, imports, memory, speed, storage }: SiteFaults, status: SiteStatus) {
  const rows: { detail: string; name: string }[] = []

  if (imports.length > 0) {
    rows.push({ detail: importDetail(imports, status.imports.feeds), name: 'Import' })
  }

  if (backup.state === 'failed' || backup.state === 'missing') {
    rows.push({
      detail: backup.state === 'failed' ? 'de nachtelijke back-up is mislukt' : 'geen nieuwe nachtelijke back-up',
      name: 'Back-up',
    })
  }

  const full = [
    memory.state === 'full' ? `geheugen voor ${memory.percent}% vol` : undefined,
    storage.state === 'full' ? `opslag voor ${storage.percent}% vol` : undefined,
  ].filter((part) => part !== undefined)

  if (full.length > 0) rows.push({ detail: full.join(', '), name: 'Server' })

  if (deploys.length > 0) {
    rows.push({ detail: `${list.format(deploys.map(({ key }) => deployNames[key]))} mislukt`, name: 'Deploys' })
  }

  if (checksFailed) rows.push({ detail: 'de controles op main zijn mislukt', name: 'Controles' })
  if (speed === 'failed') rows.push({ detail: 'de vaste controles van Lighthouse zijn mislukt', name: 'Snelheid' })

  return rows
}

/** "43 van de 44 feeds goed", and what else fails, which has no feed to count. */
function importDetail(failing: SiteFaults['imports'], feeds: SiteStatus['imports']['feeds']) {
  // A feed has the name of its source, all else is named by its label.
  const others = failing.filter(({ label, name }) => label === name)
  const parts: string[] = []

  if (feeds.succeeding < feeds.total) {
    parts.push(`${formatNumber(feeds.succeeding)} van de ${formatNumber(feeds.total)} feeds goed`)
  }

  const [first] = others

  // After the feeds the label goes on in the same sentence, so it loses its capital.
  if (first !== undefined && others.length === 1) {
    parts.push(
      `${parts.length === 0 ? first.label : first.label.charAt(0).toLowerCase() + first.label.slice(1)} mislukt`,
    )
  }

  if (others.length > 1) parts.push(`${formatNumber(others.length)} onderdelen mislukt`)

  return parts.join(', ')
}

const list = new Intl.ListFormat('nl-NL', { type: 'conjunction' })

const sentenceStart = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * The sentence for what is not wrong: what is good, and what could not be measured, which is
 * never called good.
 */
function restText(
  { backup, checksFailed, deploys, githubUnknown, imports, memory, speed, storage }: SiteFaults,
  allFine: boolean,
) {
  const server = (state: 'good' | 'unknown') => {
    if (memory.state === state && storage.state === state) return ['server']

    return [memory.state === state ? 'geheugen' : undefined, storage.state === state ? 'opslag' : undefined].filter(
      (name) => name !== undefined,
    )
  }
  const good = [
    imports.length === 0 ? 'import' : undefined,
    backup.state === 'good' ? 'back-up' : undefined,
    ...server('good'),
    !githubUnknown && deploys.length === 0 ? 'versie' : undefined,
    speed === 'good' ? 'snelheid' : undefined,
    !githubUnknown && !checksFailed ? 'controles' : undefined,
  ].filter((name) => name !== undefined)
  const unknownBackup = backup.state === 'unknown'
  const unmeasured = server('unknown')
  const unread = [
    githubUnknown ? 'versie' : undefined,
    speed === 'unknown' ? 'snelheid' : undefined,
    githubUnknown ? 'controles' : undefined,
  ].filter((name) => name !== undefined)
  const sentences: string[] = []

  if (good.length > 0) {
    const everything = allFine && !unknownBackup && unmeasured.length === 0 && unread.length === 0

    sentences.push(`${sentenceStart(list.format(good))}: ${everything ? 'alles goed' : 'goed'}.`)
  }

  if (unknownBackup) sentences.push('Back-up: niet te bepalen.')
  if (unmeasured.length > 0) sentences.push(`${sentenceStart(list.format(unmeasured))}: niet te meten.`)
  if (unread.length > 0) sentences.push(`${sentenceStart(list.format(unread))}: niet te bepalen.`)

  return sentences.join(' ')
}
