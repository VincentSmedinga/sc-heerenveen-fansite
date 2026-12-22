import type { Metadata } from 'next'

import { type ImpossibleAge, listImpossibleAges, oldestAge, youngestAge } from '@fansite/db/impossible-ages'
import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

import { playerPath } from '#src/app/beheer/spelers/paths'
import { opponentsPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { birthDateText } from '#src/beheer/person-merge'
import { personQualityPath } from '#src/beheer/person-table'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { ourClub } from '#src/match-page'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

const title = 'Leeftijd die niet kan'

export const metadata: Metadata = { robots: { follow: false, index: false }, title }

/**
 * The links to a person at an age that cannot be (#2396), for an editor to judge: a namesake,
 * or a birth date that is wrong. It changes nothing; each name leads to the place to put it
 * right.
 */
export default async function ImpossibleAgesPage() {
  await requireRole('owner', 'editor')

  const found = await listImpossibleAges(getDatabase().db)

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={personQualityPath} icon="arrow-left">
            Personen
          </Link>
        </Text>
        <Heading level={1}>{title}</Heading>
        <Text>
          Deze spelers zijn op de wedstrijddag jonger dan {youngestAge} of {oldestAge + 1} jaar of ouder. Vaak is het
          een naamgenoot, soms klopt de geboortedatum niet. Speelde een speler van de tegenstander echt, kies dan bij de
          wedstrijd hetzelfde profiel. Dan verdwijnt hij van de lijst.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {found.length === 0 ? (
          <Text>Alle leeftijden kunnen kloppen.</Text>
        ) : (
          <Card aria-labelledby="leeftijd-kop">
            <Heading id="leeftijd-kop" level={2}>
              Na te kijken
            </Heading>
            <List role="list">{found.map(renderLink)}</List>
          </Card>
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** With only a year or month of birth, the age is the most that can be said for him. */
function ageText({ age, birthDatePrecision }: ImpossibleAge) {
  if (birthDatePrecision === 'day' || birthDatePrecision === null) {
    return `${age} jaar`
  }

  return `${age < youngestAge ? 'hoogstens' : 'minstens'} ${age} jaar`
}

function hrefOf({ matchId, personId, target }: ImpossibleAge) {
  if (target.side === 'row') {
    return opponentsPath(matchId, { row: target.rowId })
  }
  if (target.side === 'goal') {
    return opponentsPath(matchId, { goal: target.goalId })
  }

  // Without a player of that season, the profile is the place to look.
  return target.playerId === null ? `/beheer/personen/${personId}` : playerPath(target.playerId)
}

/** One link to a person: the name, the birth date, the age and the match. */
function renderLink(link: ImpossibleAge) {
  const match = homeFirst(link.home, ourClub, link.opponent).join(' - ')
  const day = birthDateText({ birthDate: link.matchDate, birthDatePrecision: 'day' })
  const href = hrefOf(link)

  return (
    <List.Item key={`${link.matchId}-${link.personId}`}>
      {/* The accessible name has the match, so two lines of one player differ. */}
      <Link aria-label={`${link.name}, ${match}, ${day}`} href={href}>
        {link.name}
      </Link>{' '}
      <Text appearance="meta" as="span">
        geboren {birthDateText(link)} · {ageText(link)} · {match}, {day}
      </Text>
    </List.Item>
  )
}
