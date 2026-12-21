import type { Metadata } from 'next'

import { countWaitingFieldDifferences } from '@fansite/db/player-field-differences'
import { countWaitingStatDifferences } from '@fansite/db/player-stat-differences'
import { adminRoles } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { Card, Heading, Link, List, Page, Strong, Text, Tile } from '@fansite/design-system'

import { roleLabels } from '#src/beheer/account-fields'
import { adminAreas, todoAreas } from '#src/beheer/areas'
import { clubCountryListPath, countClubsWithoutCountry } from '#src/beheer/club-country'
import { compact } from '#src/beheer/density'
import { countFanStories } from '#src/beheer/fan-stories'
import { countHeldChanges, countWaitingDifferences } from '#src/beheer/match-entries'
import { countReportsToCheck } from '#src/beheer/match-reports'
import { personQualityPath, readPersonGaps } from '#src/beheer/person-table'
import { plural } from '#src/beheer/plural'
import { fieldDifferencesPath, matchQualityPath, stadiumQualityPath, statDifferencesPath } from '#src/beheer/quality'
import { readMatchGaps } from '#src/beheer/quality-table'
import { requireRole } from '#src/beheer/require-role'
import { readStadiumGaps } from '#src/beheer/stadium-quality'
import { readStartWork } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'

import { quizzesPath } from './fantest/paths'
import { refereesPath } from './scheidsrechters/paths'
import { tribunePath } from './tribune/paths'
import { listPath, matchesPath } from './wedstrijden/paths'

// Render on each request: who is logged in is not known when the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Beheer' }

/**
 * One line of the card Te doen: a link that says what waits, with the number in it. The step of
 * the card Aan de beurt is the first line, in bold.
 */
type TodoItem = { href: string; strong?: boolean; text: string }

// The start of the admin: who is logged in, a tile for every screen the role may see, and what
// is left to do in a card Te doen, which comes before the tiles on a phone. An author sees his
// articles and his account only. The button to log out is in the bar (AdminScreens). The card
// is only there when something waits, and a next screen adds a line to it by adding an item to
// `todo`.
export default async function AdminPage() {
  const { email, firstName, role } = await requireRole(...adminRoles)
  const editor = role !== 'author'
  const now = new Date()
  // The group Te doen of the list that holds the differences: this season's if it has any, else
  // the newest season that has.
  const current = seasonOf(now)
  const { db } = getDatabase()
  const { seasons, total: waiting } = editor ? await countWaitingDifferences(db) : { seasons: [], total: 0 }
  const season = seasons.includes(current) ? current : seasons[0]
  const { seasons: heldSeasons, total: held } = editor ? await countHeldChanges(db) : { seasons: [], total: 0 }
  const heldSeason = heldSeasons.includes(current) ? current : heldSeasons[0]
  // The step of the card Aan de beurt, and the other matches of this season that lack a result,
  // a report, a half-time score or the attendance.
  const { others, step } = editor ? await readStartWork(db, now) : { others: 0, step: undefined }
  // The reports that were klaar and are no longer right, which the list shows as "Klopt niet".
  const { seasons: wrongSeasons, total: wrong } = editor ? await countReportsToCheck(db) : { seasons: [], total: 0 }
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
  const todo: TodoItem[] = step === undefined ? [] : [{ href: step.href, strong: true, text: step.label }]

  if (waitingStories > 0) {
    todo.push({
      href: tribunePath,
      text: plural(waitingStories, 'verhaal van Fan ’e tribune wacht', 'verhalen van Fan ’e tribune wachten'),
    })
  }
  if (waiting > 0) {
    todo.push({
      href: season === undefined ? matchesPath : listPath(season, { todo: true }),
      text: `${plural(waiting, 'afwijking van Wikipedia wacht', 'afwijkingen van Wikipedia wachten')} op een besluit`,
    })
  }
  if (held > 0) {
    todo.push({
      href: heldSeason === undefined ? matchesPath : listPath(heldSeason, { todo: true }),
      text: `${plural(held, 'wijziging van Wikipedia wacht', 'wijzigingen van Wikipedia wachten')} op een besluit`,
    })
  }
  if (others > 0) {
    todo.push({
      href: listPath(current, { todo: true }),
      // Besides the match of the step, when there is one.
      text:
        step === undefined
          ? plural(others, 'wedstrijd waar nog iets ontbreekt', 'wedstrijden waar nog iets ontbreekt')
          : plural(others, 'andere wedstrijd waar nog iets ontbreekt', 'andere wedstrijden waar nog iets ontbreekt'),
    })
  }

  if (wrong > 0) {
    todo.push({
      href: wrongSeason === undefined ? matchesPath : listPath(wrongSeason, { todo: true }),
      text: plural(wrong, 'verslag klopt niet', 'verslagen kloppen niet'),
    })
  }

  if (gapMatches.length > 0) {
    todo.push({
      href: matchQualityPath,
      text: `${plural(gapTotal, 'gat', 'gaten')} in ${plural(gapMatches.length, 'wedstrijd', 'wedstrijden')}`,
    })
  }

  if (stadiumGaps !== undefined && stadiumGaps.total > 0) {
    todo.push({
      href: stadiumQualityPath,
      text: `${plural(stadiumGaps.total, 'gat', 'gaten')} bij stadions en clubs`,
    })
  }

  if (withoutCountry > 0) {
    todo.push({
      href: clubCountryListPath,
      text: plural(withoutCountry, 'club zonder land', 'clubs zonder land'),
    })
  }

  if (personsWithGaps.length > 0) {
    todo.push({
      href: personQualityPath,
      text: `${plural(personGapTotal, 'gat', 'gaten')} bij ${plural(personsWithGaps.length, 'persoon', 'personen')}`,
    })
  }
  const statTotal = [...statWaiting.values()].reduce((sum, total) => sum + total, 0)
  const statSeason = statWaiting.has(current) ? current : [...statWaiting.keys()].sort().reverse()[0]

  if (statTotal > 0 && statSeason !== undefined) {
    todo.push({
      href: statDifferencesPath(statSeason),
      text:
        plural(statTotal, 'spelerscijfer verschilt en wacht', 'spelerscijfers verschillen en wachten') +
        ' op een besluit',
    })
  }
  const fieldTotal = [...fieldWaiting.values()].reduce((sum, total) => sum + total, 0)
  const fieldSeason = fieldWaiting.has(current) ? current : [...fieldWaiting.keys()].sort().reverse()[0]

  if (fieldTotal > 0 && fieldSeason !== undefined) {
    todo.push({
      href: fieldDifferencesPath(fieldSeason),
      text:
        plural(fieldTotal, 'spelersgegeven verschilt en wacht', 'spelersgegevens verschillen en wachten') +
        ' op een besluit',
    })
  }

  return (
    <Page.Main areas={todo.length === 0 ? adminAreas : todoAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Beheer</Heading>
        <Text>
          Je bent ingelogd als {firstName === '' ? email : firstName} ({roleLabels[role]}).
        </Text>
      </Page.Cell>
      {todo.length === 0 ? null : (
        <Page.Section area="todo" aria-labelledby="te-doen-kop">
          <Card as="div" surface="soft">
            <Heading id="te-doen-kop" level={2}>
              Te doen
            </Heading>
            <List role="list">
              {todo.map((item) => (
                <List.Item key={item.href + item.text}>
                  <Link href={item.href}>{item.strong === true ? <Strong>{item.text}</Strong> : item.text}</Link>
                </List.Item>
              ))}
            </List>
          </Card>
        </Page.Section>
      )}
      <Page.Cell area="main">
        <Tile.Grid aria-label="Schermen van het beheer">
          {editor ? (
            <Tile href="/beheer/berichten" icon="speech" level={2} title="Berichten">
              Verberg berichten die niet op de site horen.
            </Tile>
          ) : null}
          <Tile href="/beheer/artikelen" icon="document" level={2} title="Artikelen">
            {editor ? 'Schrijf artikelen en publiceer ze.' : 'Schrijf je eigen artikelen en publiceer ze.'}
          </Tile>
          <Tile href={quizzesPath} icon="document" level={2} title="Fankwis">
            Schrijf de quiz van een maand, bekijk hem en publiceer hem.
          </Tile>
          {editor ? (
            <>
              <Tile href={matchesPath} icon="ball" level={2} title="Wedstrijden">
                Vul wedstrijden in of verbeter ze.
              </Tile>
              <Tile href="/beheer/spelers" icon="ball" level={2} title="Spelers">
                Voeg spelers toe aan een seizoen en verbeter hun gegevens.
              </Tile>
              <Tile href="/beheer/stadions" icon="ball" level={2} title="Stadions">
                Beheer de stadions, hun namen en hun adres, en de thuisvelden van een club.
              </Tile>
              <Tile href="/beheer/clubs" icon="ball" level={2} title="Clubs">
                Houd bij welke namen een club droeg, sinds wanneer, en in welk land hij speelt.
              </Tile>
              <Tile href={refereesPath} icon="ball" level={2} title="Scheidsrechters">
                Verbeter de naam en het land van een scheidsrechter, en voeg twee dezelfde samen.
              </Tile>
              <Tile href="/beheer/bezoek" icon="chart" level={2} title="Bezoek">
                Bekijk hoeveel mensen de site bezoeken.
              </Tile>
              <Tile href="/beheer/supporters" icon="star" level={2} title="Fans">
                Zoek een fan, pas een schermnaam aan of blokkeer een account.
              </Tile>
            </>
          ) : null}
          {editor ? (
            <Tile href={tribunePath} icon="speech" level={2} title="Fan ’e tribune">
              Keur de verhalen van fans goed of wijs ze af.
            </Tile>
          ) : null}
          {role === 'owner' ? (
            <Tile href="/beheer/accounts" icon="document" level={2} title="Accounts">
              Voeg redacteuren en auteurs toe, en wijzig hun gegevens.
            </Tile>
          ) : null}
          <Tile href="/beheer/mijn-account" icon="envelope" level={2} title="Mijn account">
            {editor ? 'Bekijk je gegevens en kies welke mails je krijgt.' : 'Bekijk je gegevens.'}
          </Tile>
        </Tile.Grid>
      </Page.Cell>
    </Page.Main>
  )
}
