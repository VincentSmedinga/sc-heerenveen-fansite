import type { PlayerSource } from '@fansite/db/schema'
import type { PageMainProps } from '@fansite/design-system'
import type { Metadata } from 'next'

import {
  Card,
  DataTable,
  Heading,
  Link,
  List,
  Notice,
  Page,
  SeasonPicker,
  Strong,
  Tag,
  Text,
} from '@fansite/design-system'

import { compact } from '#src/beheer/density'
import { personQualityPath } from '#src/beheer/person-table'
import { positionChoices } from '#src/beheer/player-fields'
import { type AdminPlayerRow, doubleShirtNumbers, listAdminPlayers, listPlayerSeasons } from '#src/beheer/players'
import { requireRole } from '#src/beheer/require-role'
import { findSquadMark } from '#src/beheer/squad-mark'
import { getDatabase } from '#src/database'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { describePeriod, describeShowDelay } from '#src/matches'
import { squadKeptFor } from '#src/season-squad'
import { seasonChoices, seasonFromSlug, seasonSlug } from '#src/seasons'

import { addPlayerPath, playerPath, playersPath } from './paths'
import { SquadMarkCard } from './SquadMarkCard'

// Render on each request: who is logged in and the players of a season are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Spelers' }

type SearchParams = Record<string, string | string[] | undefined>

/** Where a player comes from, in the words of the list. */
const sourceLabels: Record<PlayerSource, string> = {
  doelpunten: 'Wikipedia: doelpunten',
  engels: 'Engelse Wikipedia',
  redactie: 'Redactie',
  selectie: 'Wikipedia: selectie',
  statistieken: 'Wikipedia: statistieken',
  transfers: 'Wikipedia: transfers',
  verslag: 'Verslag van de redactie',
  wikidata: 'Wikidata',
}

const labelOf = (position: null | string) => positionChoices.find((choice) => choice.value === position)?.label

/**
 * The cell of the position: that of the season, and otherwise the line of the person, said in
 * words, the rule of the page of a season on the site (`listSeasonPlayers`, issue 1051).
 */
function positionText({ personLine, position }: Pick<AdminPlayerRow, 'personLine' | 'position'>) {
  const own = labelOf(position)
  if (own !== undefined) return own
  const line = labelOf(personLine)

  return line === undefined ? 'Positie onbekend' : `${line} (linie van de persoon)`
}

const errors: Record<string, string> = {
  markeren:
    'Dit seizoen kun je niet als compleet markeren. Dat kan vanaf 1 juli na het seizoen, als het spelers heeft. Er is niets veranderd.',
  'persoon-weg': 'Deze persoon bestaat niet meer. Er is niets veranderd. Kies hieronder een speler.',
  seizoen: 'Dit seizoen kennen we niet: het heeft nog geen wedstrijd. Er is niets veranderd.',
  weg: 'Deze speler bestaat niet. Er is niets veranderd. Kies hieronder een speler.',
}

/**
 * The areas of the page (issue 2424): the list keeps the whole width, and the cards that say
 * nothing to do now stand under it, side by side. Without Selectie compleet the other lists
 * keep their half. A row without a cell is left out, or the grid would keep its space.
 */
function areasOf(mark: boolean): NonNullable<PageMainProps['areas']> {
  return {
    narrow: ['head', 'main', 'lists', ...(mark ? ['mark'] : [])],
    wide: ['head head', 'main main', mark ? 'lists mark' : 'lists .'],
  }
}

/** The shirt number in the column: the bare number, or a dash that a screen reader says. */
function shirtNumberCell(number: null | number) {
  return number === null
    ? {
        content: (
          <>
            <Text aria-hidden="true" as="span">
              –
            </Text>
            <Text as="span" className="hf-visually-hidden">
              geen rugnummer
            </Text>
          </>
        ),
        folded: 'geen nr.',
        sortValue: null,
      }
    : { content: String(number), folded: `nr. ${number}`, sortValue: number }
}

/** The words of the address after an action on the mark: their notice gets the focus. */
const markWords = ['compleet', 'ingetrokken', 'markeren', 'was-al-compleet', 'was-al-ingetrokken']

// The players of a season for an editor, to add one or to change one (issue 1020). The list
// opens on the current season, and the season picker is a form with method GET, so the page
// works without JavaScript. A player who left the squad says so in words. Every column but the
// name folds under the name where the table has no room, as on a phone, and its header is gone
// then: so a cell says in words what it holds, and the shirt number, a bare number in its
// column, says "nr. 7" there.
export default async function PlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const { fout, gedaan, seizoen } = await searchParams
  const now = new Date()
  const seasons = await listPlayerSeasons(db, now)
  const [current = ''] = seasons
  const requested = typeof seizoen === 'string' ? seasonFromSlug(seizoen) : undefined
  const season = requested !== undefined && seasons.includes(requested) ? requested : current
  const rows = await listAdminPlayers(db, season)
  const doubles = doubleShirtNumbers(rows)
  const squad = await findSquadMark(db, season, now)
  // A mark with a scorer who is missing does not show on the site, so the notice says so.
  const markDelay =
    (squad.mark?.missing.length ?? 0) > 0
      ? 'De markering telt nu niet op de site, omdat in de lijst een doelpuntenmaker ontbreekt.'
      : `De site toont dat binnen ${describePeriod(squadKeptFor)}.`
  const notices: Record<string, string> = {
    compleet: `De selectie van ${season} is gemarkeerd als compleet. ${markDelay}`,
    ingetrokken: `De markering van de selectie van ${season} is ingetrokken. De site toont dat binnen ${describePeriod(squadKeptFor)}.`,
    samengevoegd: 'De twee personen zijn één persoon.',
    toegevoegd: `De speler staat in de selectie van ${season} en is te kiezen bij een doelpunt. Op de site staat hij ${describeShowDelay(season, now)}.`,
    'was-al-compleet': `De selectie van ${season} was al gemarkeerd. Er is niets veranderd.`,
    'was-al-ingetrokken': `De selectie van ${season} had geen markering meer. Er is niets veranderd.`,
    weggehaald: `De speler is uit de selectie van ${season} gehaald. Hij blijft in de lijst van het seizoen staan.`,
  }
  // Only a word the page knows: the address is input, and `__proto__` is no notice.
  const known = (texts: Record<string, string>, word: string | string[] | undefined) =>
    typeof word === 'string' && Object.hasOwn(texts, word) ? texts[word] : undefined
  const notice = known(errors, fout) ?? known(notices, gedaan)
  // The card is not there for a season without a mark that can't get one (`SquadMarkCard`).
  const hasMarkCard = squad.mark !== undefined || squad.canMark
  const areas = areasOf(hasMarkCard)
  const word = [fout, gedaan].find((value) => typeof value === 'string' && markWords.includes(value))

  return (
    <Page.Main areas={areas} className={compact} columns="equal">
      <Page.Cell area="head">
        <Page.Title>
          <Heading level={1}>Spelers</Heading>
          <SeasonPicker action={playersPath} options={seasonChoices(seasons)} value={seasonSlug(season)} />
        </Page.Title>
        <Text appearance="intro">
          De spelers van een seizoen, uit Wikipedia en van de redactie. Voeg een speler toe die ontbreekt, zodat je hem
          bij een doelpunt kunt kiezen, of verbeter er een.
        </Text>
        <Text>
          <Link href={addPlayerPath(season)}>Speler toevoegen aan {season}</Link>
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : typeof word === 'string' ? (
          <>
            <Notice id="gedaan" tabIndex={-1}>
              {notice}
            </Notice>
            <FocusOnLoad id="gedaan" key={word} />
          </>
        ) : (
          <Notice>{notice}</Notice>
        )}
        {doubles.length === 0 ? null : (
          <Notice>
            Dubbel rugnummer in de selectie van {season}:{' '}
            {doubles.map((double) => `${double.number} (${double.names.join(', ')})`).join('; ')}. Controleer of een van
            hen een ander nummer heeft gekregen.
          </Notice>
        )}
        {rows.length === 0 ? (
          <Text>Er zijn nog geen spelers in het seizoen {season}.</Text>
        ) : (
          <Card aria-labelledby="spelers-kop">
            <Heading className="hf-visually-hidden" id="spelers-kop" level={2}>
              Spelers in het seizoen {season}
            </Heading>
            <DataTable
              appearance="text"
              caption={`Spelers in het seizoen ${season}`}
              columns={[
                'Speler',
                { fold: true, name: 'Rugnummer' },
                { fold: true, name: 'Positie' },
                { fold: true, name: 'Bron' },
                { fold: true, name: 'Selectie' },
              ]}
              rows={rows.map((player) => ({
                cells: [
                  shirtNumberCell(player.shirtNumber),
                  positionText(player),
                  player.source === 'redactie'
                    ? { content: <Tag tone="highlight">Redactie</Tag>, sortValue: 'Redactie' }
                    : sourceLabels[player.source],
                  player.inSquad ? 'In de selectie' : 'Uit de selectie',
                ],
                header: player.name,
                href: playerPath(player.id),
              }))}
            />
          </Card>
        )}
      </Page.Cell>
      {/* A grid stretches each card over the height of the other. */}
      <Page.Cell area="lists" style={{ display: 'grid' }}>
        <Card aria-labelledby="andere-lijsten-kop">
          <Heading id="andere-lijsten-kop" level={2}>
            Andere lijsten
          </Heading>
          <List lines role="list">
            <List.Item>
              <Strong>
                <Link href={personQualityPath}>Kwaliteit van personen</Link>
              </Strong>
              <Text appearance="meta">Wat we missen, per letter</Text>
            </List.Item>
          </List>
        </Card>
      </Page.Cell>
      {hasMarkCard ? (
        <Page.Cell area="mark" style={{ display: 'grid' }}>
          <SquadMarkCard season={season} squad={squad} />
        </Page.Cell>
      ) : null}
    </Page.Main>
  )
}
