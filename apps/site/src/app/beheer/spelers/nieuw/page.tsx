import type { Metadata } from 'next'

import { Button, Card, Field, Form, Heading, Input, Link, Page, Text } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { matchPartPath, matchPath } from '#src/app/beheer/wedstrijden/paths'
import { toolbarAreas } from '#src/beheer/areas'
import { countryChoices } from '#src/beheer/countries'
import { compact } from '#src/beheer/density'
import { playerFormId } from '#src/beheer/form-ids'
import { parseSearch, searchMaxLength } from '#src/beheer/items'
import { emptyPlayerValues, newPersonChoice } from '#src/beheer/player-fields'
import { findReturnMatch } from '#src/beheer/player-return'
import { listPlayerSeasons, mostPersonChoices, searchPersons } from '#src/beheer/players'
import { plural } from '#src/beheer/plural'
import { requireRole } from '#src/beheer/require-role'
import { SaveButtons } from '#src/beheer/SaveButtons'
import { getDatabase } from '#src/database'
import { seasonFromSlug, seasonSlug } from '#src/seasons'

import { submitAddPlayer } from '../actions'
import { addPlayerPath, listPath, playersPath } from '../paths'
import { PlayerForm } from '../PlayerForm'

// Render on each request: the persons to choose from change with every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Speler toevoegen' }

type SearchParams = Record<string, string | string[] | undefined>

// The form that adds a player to the squad of a season (issue 1020). The season comes from the
// address and is one we have a match of. The search for a person we know is a form of its own
// with method GET, above the form of the player: it works without JavaScript, and what it finds
// is the list the editor chooses from. The player gets the source `redactie`. An editor who
// comes from the form of a match (`wedstrijd` in the address, issue 1021) goes back to it after
// the save, and with "Annuleren".
export default async function AddPlayerPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const { deel, q, seizoen, wedstrijd } = await searchParams
  const season = typeof seizoen === 'string' ? seasonFromSlug(seizoen) : undefined

  if (season === undefined || !(await listPlayerSeasons(db)).includes(season)) {
    redirect(`${playersPath}?fout=seizoen`)
  }

  const search = parseSearch(q)
  const back = await findReturnMatch(db, wedstrijd, season)
  const toGoals = back !== undefined && deel === 'doelpunten'
  const people = await searchPersons(db, search, season)
  const [first] = people

  return (
    <Page.Main areas={toolbarAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={listPath(season)} icon="arrow-left">
            Terug naar Spelers
          </Link>
        </Text>
        <Heading level={1}>Speler toevoegen aan {season}</Heading>
        <Text appearance="intro">
          Voeg een speler toe die in de selectie van {season} ontbreekt. Zoek eerst of we de persoon al kennen uit een
          ander seizoen. Staat hij er niet bij, dan maak je een nieuwe persoon.
        </Text>
        {back === undefined ? null : (
          <Text>Na het opslaan ga je terug naar het formulier van de wedstrijd {back.clubs}.</Text>
        )}
      </Page.Cell>
      <Page.Toolbar>
        <SaveButtons
          buttons={[{ label: 'Speler toevoegen' }]}
          cancelHref={
            back === undefined ? listPath(season) : toGoals ? matchPartPath(back.id, 'doelpunten') : matchPath(back.id)
          }
          formId={playerFormId}
        />
      </Page.Toolbar>
      <Page.Cell area="main">
        <Card aria-labelledby="zoek-kop">
          <Heading id="zoek-kop" level={2}>
            Kennen we hem al?
          </Heading>
          <Form action={`${playersPath}/nieuw`} method="get">
            <Field
              hint="Een deel van de naam. Zoek eerst: wat je hieronder al invulde, gaat bij het zoeken verloren."
              id="zoek"
              label="Zoek een persoon"
              required={false}
            >
              <Input autoCorrect="off" defaultValue={search} maxLength={searchMaxLength} name="q" type="search" />
            </Field>
            {/* The button sends the season, and a hidden field the match to go back to. */}
            {back === undefined ? null : <Input name="wedstrijd" type="hidden" value={String(back.id)} />}
            {toGoals ? <Input name="deel" type="hidden" value="doelpunten" /> : null}
            <Button appearance="soft" name="seizoen" type="submit" value={seasonSlug(season)}>
              Zoeken
            </Button>
          </Form>
          {search === '' ? null : (
            <Text>
              {people.length === 0
                ? `Geen persoon gevonden met “${search}”. Maak hieronder een nieuwe persoon.`
                : people.length === mostPersonChoices
                  ? `De eerste ${mostPersonChoices} personen met “${search}” staan in de lijst hieronder. Staat hij er niet bij? Zoek dan preciezer.`
                  : `${plural(people.length, 'persoon', 'personen')} met “${search}” in de lijst hieronder.`}
            </Text>
          )}
        </Card>
        <PlayerForm
          action={submitAddPlayer.bind(null, season, back?.id, toGoals)}
          cancelHref={
            back === undefined ? listPath(season) : toGoals ? matchPartPath(back.id, 'doelpunten') : matchPath(back.id)
          }
          countries={countryChoices()}
          initial={{
            ...emptyPlayerValues,
            persoon: first === undefined ? newPersonChoice : String(first.id),
            rugnummer: first?.suggestion === undefined ? '' : String(first.suggestion.number),
          }}
          key={addPlayerPath(season, search, back?.id, toGoals)}
          people={people}
          submitLabel="Speler toevoegen"
        />
      </Page.Cell>
    </Page.Main>
  )
}
