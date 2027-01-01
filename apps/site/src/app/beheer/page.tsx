import type { Metadata } from 'next'

import { countWaitingFieldDifferences } from '@fansite/db/player-field-differences'
import { countWaitingStatDifferences } from '@fansite/db/player-stat-differences'
import { adminRoles } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { Card, Heading, Link, List, Page, Strong, Text } from '@fansite/design-system'
import { cache } from 'react'

import { roleLabels } from '#src/beheer/account-fields'
import { adminAreas, homeAreas } from '#src/beheer/areas'
import { clubCountryListPath, countClubsWithoutCountry } from '#src/beheer/club-country'
import { compact } from '#src/beheer/density'
import { countFanStories } from '#src/beheer/fan-stories'
import { countHeldChanges, countWaitingDifferences } from '#src/beheer/match-entries'
import { countRecordsToCheck } from '#src/beheer/match-records'
import { personQualityPath, readPersonGaps } from '#src/beheer/person-table'
import { plural } from '#src/beheer/plural'
import {
  dataPath,
  fieldDifferencesPath,
  matchQualityPath,
  stadiumQualityPath,
  statDifferencesPath,
} from '#src/beheer/quality'
import { readMatchGaps } from '#src/beheer/quality-table'
import { countOpenReaderMessages } from '#src/beheer/reader-messages'
import { requireRole } from '#src/beheer/require-role'
import { screenGroups } from '#src/beheer/screens'
import { readStadiumGaps } from '#src/beheer/stadium-quality'
import { readStartWork } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'
import { contentPage, contentShortcuts, type PageContent } from '#src/page-cards'

import { type GroupCard, GroupCards, groupId, type LinkRow, linkStyle } from './GroupCards'
import { readerMessagesPath } from './lezerspost/paths'
import { tribunePath } from './tribune/paths'
import { listPath, matchesPath } from './wedstrijden/paths'

// Render on each request: who is logged in is not known when the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Beheer' }

/**
 * One line of the card Te doen: a link that says what waits, with the number in it. The step of
 * the card Aan de beurt is in bold and has an arrow.
 */
type TodoItem = { href: string; step?: boolean; text: string }

/** A part of the card Te doen. A part without lines is left out. */
type TodoPart = { id: string; items: TodoItem[]; title: string }

/** The line under the link of a screen, for an editor. An author has other words for some. */
const notes: Record<string, string> = {
  '/beheer/accounts': 'Redacteuren en auteurs',
  '/beheer/artikelen': 'Schrijven en publiceren',
  '/beheer/berichten': 'Koppen van de site halen',
  '/beheer/clubs': 'Namen en landen',
  '/beheer/fantest': 'De quiz van de maand',
  '/beheer/lezerspost': 'Berichten van bezoekers',
  '/beheer/mijn-account': 'Je gegevens en mails',
  '/beheer/scheidsrechters': 'Namen en landen',
  '/beheer/spelers': 'Selectie en gegevens',
  '/beheer/stadions': 'Namen, adressen, thuisvelden',
  '/beheer/stand': 'Imports en server',
  '/beheer/supporters': 'Schermnamen en blokkades',
  '/beheer/tribune': 'Stukjes goedkeuren',
  '/beheer/wedstrijden': 'Uitslagen, wedstrijdgegevens, citaten',
}

const authorNotes: Record<string, string> = {
  ...notes,
  '/beheer/artikelen': 'Je eigen artikelen schrijven en publiceren',
  '/beheer/mijn-account': 'Je gegevens',
}

// The parts of Te doen side by side where there is room, and under each other on a phone.
const partsStyle = {
  alignItems: 'start',
  display: 'grid',
  gap: 'var(--hf-space-l)',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(15rem, 100%), 1fr))',
} as const

// The start of the admin: who is logged in, the card Te doen with what waits in three parts and
// a card with links for every group of screens (GroupCards). An author sees one card with
// his own screens and no Te doen, and nothing is counted for him. The button to log out is in
// the bar (AdminScreens). A next screen adds a line to Te doen by adding an item to a part.
export default async function AdminPage() {
  return contentPage(await readAdminPage())
}

/** The bar of the start of the admin (see `cardShortcuts`): an author has one card and none. */
export const adminStartShortcuts = () => contentShortcuts(readAdminPage)

/** The cards and the page of `AdminPage`, read once per request. */
const readAdminPage = cache(async (): Promise<PageContent> => {
  const { email, firstName, role } = await requireRole(...adminRoles)
  const editor = role !== 'author'
  const now = new Date()
  // The group Te doen of the list that holds the differences of a line: this season's if it has
  // any, else the newest season that has.
  const current = seasonOf(now)
  const { db } = getDatabase()
  const nothing = { seasons: [], total: 0 }
  const differences = editor ? await countWaitingDifferences(db) : { fansite: nothing, wikipedia: nothing }
  const { seasons: heldSeasons, total: held } = editor ? await countHeldChanges(db) : { seasons: [], total: 0 }
  const heldSeason = heldSeasons.includes(current) ? current : heldSeasons[0]
  // The step of the card Aan de beurt, and the other matches of this season that lack a result,
  // a record, a half-time score or the attendance.
  const { others, step } = editor ? await readStartWork(db, now) : { others: 0, step: undefined }
  // The records that were klaar and are no longer right, which the list shows as "Klopt niet".
  const { seasons: wrongSeasons, total: wrong } = editor ? await countRecordsToCheck(db) : { seasons: [], total: 0 }
  const wrongSeason = wrongSeasons.includes(current) ? current : wrongSeasons[0]
  // What the table of the quality of the matches counts: the matches with a gap, and the gaps.
  const gapMatches = editor ? (await readMatchGaps(db)).filter((match) => Object.keys(match.gaps).length > 0) : []
  const gapTotal = gapMatches.reduce(
    (sum, match) => sum + Object.values(match.gaps).reduce((inMatch, gap) => inMatch + gap.total, 0),
    0,
  )
  // What the quality of the players and persons counts (#1305): the persons with a gap, and
  // the differences in the numbers and data of players that wait for a decision. A difference
  // leads to the page of this season's if it has any, else of the newest season that has.
  const personsWithGaps = editor
    ? (await readPersonGaps(db)).filter((person) => Object.keys(person.gaps).length > 0)
    : []
  const personGapTotal = personsWithGaps.reduce((sum, person) => sum + Object.keys(person.gaps).length, 0)
  const statWaiting = editor ? await countWaitingStatDifferences(db) : new Map<string, number>()
  const fieldWaiting = editor ? await countWaitingFieldDifferences(db) : new Map<string, number>()
  // What the list of the stadiums counts (#1307): the gaps in the stadiums and the clubs.
  const stadiumGaps = editor ? await readStadiumGaps(db) : undefined
  // What the list of the clubs without a country counts (#1306).
  const withoutCountry = editor ? (await countClubsWithoutCountry(db)).total : 0
  // The stories of fans that wait for a decision (issue 2231).
  const waitingStories = editor ? (await countFanStories(db)).wachtend : 0
  // The messages of visitors that nobody handled yet (issue 2579).
  const openMessages = editor ? await countOpenReaderMessages(db) : 0
  const statTotal = [...statWaiting.values()].reduce((sum, total) => sum + total, 0)
  const statSeason = statWaiting.has(current) ? current : [...statWaiting.keys()].sort().reverse()[0]
  const fieldTotal = [...fieldWaiting.values()].reduce((sum, total) => sum + total, 0)
  const fieldSeason = fieldWaiting.has(current) ? current : [...fieldWaiting.keys()].sort().reverse()[0]

  const next: TodoItem[] = step === undefined ? [] : [{ href: step.href, step: true, text: step.label }]
  const decide: TodoItem[] = []
  const improve: TodoItem[] = []

  if (waitingStories > 0) {
    decide.push({
      href: tribunePath,
      text: plural(waitingStories, 'stukje van Fan ’e tribune', 'stukjes van Fan ’e tribune'),
    })
  }
  if (openMessages > 0) {
    decide.push({
      href: readerMessagesPath,
      text: plural(openMessages, 'bericht van een bezoeker', 'berichten van bezoekers'),
    })
  }
  const addDifferences = ({ seasons, total }: typeof differences.wikipedia, words: [string, string]) => {
    const season = seasons.includes(current) ? current : seasons[0]

    if (total > 0) {
      decide.push({
        href: season === undefined ? matchesPath : listPath(season, { todo: true }),
        text: plural(total, ...words),
      })
    }
  }

  addDifferences(differences.wikipedia, ['afwijking van Wikipedia', 'afwijkingen van Wikipedia'])
  addDifferences(differences.fansite, [
    'verschil uit het archief van de Fansite',
    'verschillen uit het archief van de Fansite',
  ])
  if (held > 0) {
    decide.push({
      href: heldSeason === undefined ? matchesPath : listPath(heldSeason, { todo: true }),
      text: plural(held, 'wijziging van Wikipedia', 'wijzigingen van Wikipedia'),
    })
  }
  if (statTotal > 0 && statSeason !== undefined) {
    decide.push({
      href: statDifferencesPath(statSeason),
      text: plural(statTotal, 'spelerscijfer verschilt', 'spelerscijfers verschillen'),
    })
  }
  if (fieldTotal > 0 && fieldSeason !== undefined) {
    decide.push({
      href: fieldDifferencesPath(fieldSeason),
      text: plural(fieldTotal, 'spelersgegeven verschilt', 'spelersgegevens verschillen'),
    })
  }
  if (others > 0) {
    improve.push({
      href: listPath(current, { todo: true }),
      // Besides the match of the step, when there is one.
      text:
        step === undefined
          ? plural(others, 'wedstrijd waar nog iets ontbreekt', 'wedstrijden waar nog iets ontbreekt')
          : plural(others, 'andere wedstrijd waar nog iets ontbreekt', 'andere wedstrijden waar nog iets ontbreekt'),
    })
  }
  if (wrong > 0) {
    improve.push({
      href: wrongSeason === undefined ? matchesPath : listPath(wrongSeason, { todo: true }),
      text: plural(wrong, 'wedstrijd met gegevens die niet kloppen', 'wedstrijden met gegevens die niet kloppen'),
    })
  }

  const parts: TodoPart[] = [
    { id: 'te-doen-nu', items: next, title: 'Nu' },
    { id: 'te-doen-besluit', items: decide, title: 'Wacht op jouw besluit' },
    { id: 'te-doen-aanvullen', items: improve, title: 'Aanvullen en verbeteren' },
  ].filter((part) => part.items.length > 0)

  // What is missing in the data is no work that waits: it stands with its lists, in Voetbal.
  const missing = (total: number) =>
    total === 0 ? 'Niets ontbreekt' : plural(total, 'ontbrekend gegeven', 'ontbrekende gegevens')
  const quality: LinkRow[] = [
    { href: matchQualityPath, name: 'Kwaliteit van wedstrijden', note: missing(gapTotal) },
    { href: personQualityPath, name: 'Kwaliteit van personen', note: missing(personGapTotal) },
    { href: stadiumQualityPath, name: 'Stadions en clubs', note: missing(stadiumGaps?.total ?? 0) },
    {
      href: clubCountryListPath,
      name: 'Clubs zonder land',
      note: withoutCountry === 0 ? 'Niets ontbreekt' : plural(withoutCountry, 'club', 'clubs'),
    },
  ]

  // A group without a screen for the role, such as Site for an editor, gets no card.
  const visible = screenGroups.filter((group) => group.screens.some((screen) => screen.roles.includes(role)))
  const groups: GroupCard[] = visible.map((group) => ({
    rows: group.screens
      // Gegevens gets no line: its lists still stand in the card until issue 3062.
      .filter((screen) => screen.roles.includes(role) && screen.href !== dataPath)
      .map(({ href, label }) => ({ href, name: label, note: (editor ? notes : authorNotes)[href]! })),
    title: group.label,
    ...(group.label === 'Voetbal' && editor ? { quality } : {}),
  }))

  return {
    cards: editor
      ? [{ id: 'te-doen-kop', label: 'Te doen' }, ...groups.map(({ title }) => ({ id: groupId(title), label: title }))]
      : [],
    page: (
      <Page.Main areas={editor ? homeAreas : adminAreas} className={compact}>
        <Page.Cell area="head">
          <Heading level={1}>Beheer</Heading>
          <Text>
            Ingelogd als {firstName === '' ? email : firstName} ({roleLabels[role]}).
          </Text>
        </Page.Cell>
        {editor ? (
          <Page.Section area="todo" aria-labelledby="te-doen-kop">
            <Card as="div" surface="soft">
              <Heading id="te-doen-kop" level={2}>
                Te doen
              </Heading>
              {parts.length === 0 ? (
                <Text>Niets te doen. Alles is bij.</Text>
              ) : (
                <Page.Cell style={partsStyle}>
                  {parts.map((part) => (
                    <Page.Cell key={part.id}>
                      <Heading id={part.id} level={3}>
                        {part.title}
                      </Heading>
                      <List aria-labelledby={part.id} lines role="list">
                        {part.items.map((item) => (
                          <List.Item key={item.href + item.text}>
                            {item.step === true ? (
                              <Strong>
                                <Link href={item.href} icon="arrow-right" style={linkStyle}>
                                  {item.text}
                                </Link>
                              </Strong>
                            ) : (
                              <Link href={item.href} style={linkStyle}>
                                {item.text}
                              </Link>
                            )}
                          </List.Item>
                        ))}
                      </List>
                    </Page.Cell>
                  ))}
                </Page.Cell>
              )}
            </Card>
          </Page.Section>
        ) : null}
        <Page.Cell area="main">
          <GroupCards grouped={editor} groups={groups} />
        </Page.Cell>
      </Page.Main>
    ),
  }
})
