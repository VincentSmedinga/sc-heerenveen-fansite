import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'

import { singleHeadedAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { plural } from '#src/beheer/plural'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { readIntroductionRounds } from '#src/introduction-rounds'

// Render on each request: who is logged in and the names of the players are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Inleidingen' }

const headingId = (round: number) => `ronde-${round}`
const countOf = (count: number) => plural(count, 'tekst', 'teksten')

/**
 * Every introduction of a player, for an editor who reads a round of new texts in one go
 * (issue 2502): the newest round first, each player with the whole text. Nothing is changed
 * here: the texts are in `player-introductions.json`.
 */
export default async function IntroductionsPage() {
  await requireRole('owner', 'editor')

  const rounds = await readIntroductionRounds(getDatabase().db, new Date())

  return (
    <Page.Main areas={singleHeadedAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Inleidingen</Heading>
        <Text appearance="intro">
          {rounds.length === 0
            ? 'Er zijn nog geen inleidingen.'
            : 'De teksten op de pagina’s van spelers, per ronde. Een ronde heet naar haar issue en de nieuwste staat bovenaan.'}
        </Text>
        {rounds.length === 0 ? null : (
          <List aria-label="Rondes" lines role="list">
            {rounds.map(({ introductions, round }) => (
              <List.Item key={round}>
                <Link href={`#${headingId(round)}`}>
                  Ronde {round}: {countOf(introductions.length)}
                </Link>
              </List.Item>
            ))}
          </List>
        )}
      </Page.Cell>
      <Page.Cell area="main">
        {rounds.map(({ introductions, round }) => (
          <Card aria-labelledby={headingId(round)} key={round}>
            <Heading id={headingId(round)} level={2}>
              Ronde {round}: {countOf(introductions.length)}
            </Heading>
            {introductions.map(({ inSquadNow, key, name, slug, text }) => (
              <Page.Cell key={key}>
                <Heading level={3}>{slug === undefined ? name : <Link href={`/spelers/${slug}`}>{name}</Link>}</Heading>
                {slug === undefined ? <Text appearance="meta">Geen pagina voor deze speler.</Text> : null}
                {inSquadNow ? <Text appearance="meta">In de huidige selectie</Text> : null}
                <Text>{text}</Text>
              </Page.Cell>
            ))}
          </Card>
        ))}
      </Page.Cell>
    </Page.Main>
  )
}
