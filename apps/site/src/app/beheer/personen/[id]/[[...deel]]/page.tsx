import type { Metadata } from 'next'

import { readPersonSpellings } from '@fansite/db/person-spellings'
import { Filter, Heading, Link, Notice, Page, Strong, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { Fragment } from 'react'

import {
  submitAddSpelling,
  submitBiographyHints,
  submitPerson,
  submitRemoveSpelling,
} from '#src/app/beheer/personen/actions'
import { BiographyHintsCard } from '#src/app/beheer/personen/BiographyHintsCard'
import { personPartPath, personPath } from '#src/app/beheer/personen/paths'
import { PersonForm } from '#src/app/beheer/personen/PersonForm'
import { SpellingsCard } from '#src/app/beheer/personen/SpellingsCard'
import { playerPath, playersPath } from '#src/app/beheer/spelers/paths'
import { backPathOf } from '#src/app/beheer/wedstrijden/paths'
import { toolbarAreas } from '#src/beheer/areas'
import { countryChoices } from '#src/beheer/countries'
import { compact } from '#src/beheer/density'
import { personFormId } from '#src/beheer/form-ids'
import { parseItemId } from '#src/beheer/items'
import { isPersonPart, type PersonPart, personPartLabels, personParts } from '#src/beheer/person-fields'
import { findAdminPerson, personNameOf, personValuesOf } from '#src/beheer/person-form'
import { isPersonGapColumn, personColumnParts } from '#src/beheer/person-table'
import { requireRole } from '#src/beheer/require-role'
import { SaveButtons } from '#src/beheer/SaveButtons'
import { readShirtSeasons, shirtValuesOf } from '#src/beheer/shirt-numbers'
import { getDatabase } from '#src/database'
import { FocusOnLoad } from '#src/FocusOnLoad'

type Props = {
  params: Promise<{ deel?: string[]; id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// Render on each request: the person changes with every save and every import.
export const dynamic = 'force-dynamic'

/** What the tab says: "Persoon bewerken", or with a part "Persoon bewerken: leven". */
export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const part = partOf((await params).deel)

  return {
    robots: { follow: false, index: false },
    title: part === undefined || part === null ? 'Persoon bewerken' : `Persoon bewerken: ${part}`,
  }
}

/** What the last action says, by the word in the address. */
const notices: Record<string, { text: string; title: string }> = {
  ongewijzigd: { text: 'Je had niets veranderd, dus er is niets opgeslagen.', title: 'Niets veranderd' },
  opgeslagen: { text: 'Je invoer is bewaard.', title: 'Opgeslagen' },
  'volgende-ongewijzigd': {
    text: 'Bij de vorige persoon had je niets veranderd. Dit is de volgende persoon die dit gegeven mist.',
    title: 'Volgende',
  },
  'volgende-opgeslagen': {
    text: 'De vorige persoon is opgeslagen. Dit is de volgende persoon die dit gegeven mist.',
    title: 'Volgende',
  },
}

/** What the last change of a spelling says, by the word in the address. */
const spellingNotices: Record<string, string> = {
  'schrijfwijze-toegevoegd': 'De schrijfwijze is toegevoegd.',
  'schrijfwijze-verwijderd': 'De schrijfwijze is verwijderd. Koppelingen die er al zijn, blijven.',
  'schrijfwijze-was-weg': 'Die schrijfwijze was al verwijderd.',
}

/** What the last save of the hints says, by the word in the address. */
const hintsNotices: Record<string, string> = {
  'steekwoorden-ongewijzigd': 'Je had niets veranderd, dus er is niets opgeslagen.',
  'steekwoorden-opgeslagen': 'De steekwoorden zijn opgeslagen.',
}

/**
 * The form of one person in one column (issue 1164): his name as the heading, the seasons he
 * played in as links to the form of his player in that season, a navigation to the parts, and
 * the cards of the form with the card Opslaan. A part shows only its own card with the card
 * Opslaan, and saves only its own fields. The page tells what the last action did from the
 * word in the address.
 */
export default async function PersonPage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const { deel, id: rawId } = await params
  const part = partOf(deel)

  if (part === null) {
    notFound()
  }

  const id = parseItemId(rawId)
  const found = id === undefined ? undefined : await findAdminPerson(getDatabase().db, id)

  // A person who is in no season of ours has no numbers, so no part for them either.
  if (id === undefined || found === undefined || (part === 'rugnummers' && found.seasons.length === 0)) {
    notFound()
  }

  const { gedaan, kolom, terug } = await searchParams
  const back = backPathOf(terug)
  // The column of the table of Kwaliteit the editor works through, when it leads to this part.
  const column = isPersonGapColumn(kolom) && part === personColumnParts[kolom] ? kolom : undefined
  const shirtSeasons = await readShirtSeasons(getDatabase().db, id)
  const initial = { ...personValuesOf(found), rugnummers: shirtValuesOf(shirtSeasons) }
  const notice = typeof gedaan === 'string' && Object.hasOwn(notices, gedaan) ? notices[gedaan] : undefined
  const spellingNotice =
    typeof gedaan === 'string' && Object.hasOwn(spellingNotices, gedaan) ? spellingNotices[gedaan] : undefined
  const hintsNotice =
    typeof gedaan === 'string' && Object.hasOwn(hintsNotices, gedaan) ? hintsNotices[gedaan] : undefined
  // The cards with the hints and the spellings are on the whole form only, the hints for a
  // person in one of our seasons.
  const spellings = part === undefined ? await readPersonSpellings(getDatabase().db, id) : undefined
  const navigation = [
    { current: part === undefined, href: personPath(id, { back }), label: 'Alles' },
    ...personParts
      .filter((shown) => shown !== 'rugnummers' || shirtSeasons.length > 0)
      .map((shown) => ({
        current: part === shown,
        href: personPartPath(id, shown, { back }),
        label: personPartLabels[shown],
      })),
  ]

  return (
    <Page.Main areas={toolbarAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={back ?? playersPath} icon="arrow-left">
            {back === undefined ? 'Terug naar Spelers' : 'Terug'}
          </Link>
        </Text>
        <Heading level={1}>{personNameOf(found.person)}</Heading>
        <Text appearance="meta">
          {found.seasons.length === 0 ? (
            'Nog in geen seizoen in onze selectie.'
          ) : (
            <>
              In onze selectie:{' '}
              {found.seasons.map((player, index) => (
                <Fragment key={player.id}>
                  {index === 0 ? null : ', '}
                  <Link href={playerPath(player.id)}>{player.season}</Link>
                </Fragment>
              ))}
            </>
          )}
        </Text>
        {part === undefined ? null : (
          <Text>
            <Link href={personPath(id, { back })}>Hele persoon bewerken</Link>
          </Text>
        )}
      </Page.Cell>
      <Page.Toolbar>
        <Filter items={navigation} label="Delen van de persoon" />
        <SaveButtons
          buttons={
            column === undefined
              ? [{ label: 'Opslaan', value: 'opslaan' }]
              : [
                  { label: 'Opslaan en volgende', value: 'volgende' },
                  { appearance: 'soft', label: 'Opslaan', value: 'opslaan' },
                ]
          }
          cancelHref={back ?? playersPath}
          formId={personFormId}
        />
      </Page.Toolbar>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice>
            <Strong>{notice.title}.</Strong> {notice.text}
          </Notice>
        )}
        <PersonForm
          action={submitPerson.bind(null, id, part, back, column)}
          cancelHref={back ?? playersPath}
          countries={countryChoices()}
          initial={initial}
          // A second save on the same address must open the form anew, with what is stored now.
          key={`${id}-${part ?? ''}-${gedaan ?? ''}-${JSON.stringify(initial)}`}
          next={column !== undefined}
          part={part}
          shirtSeasons={shirtSeasons}
        />
        {part !== undefined || found.seasons.length === 0 ? null : (
          <BiographyHintsCard
            hints={found.person.biographyHints ?? ''}
            key={`steekwoorden-${id}-${gedaan ?? ''}`}
            notice={hintsNotice}
            save={submitBiographyHints.bind(null, id, back)}
          />
        )}
        {spellings === undefined ? null : (
          <SpellingsCard
            add={submitAddSpelling.bind(null, id, back)}
            notice={spellingNotice}
            remove={submitRemoveSpelling.bind(null, id, back)}
            spellings={spellings}
          />
        )}
        {spellingNotice === undefined ? null : <FocusOnLoad id="schrijfwijzen-melding" />}
        {hintsNotice === undefined ? null : <FocusOnLoad id="steekwoorden-melding" />}
      </Page.Cell>
    </Page.Main>
  )
}

/**
 * The part an address names: `undefined` for the whole form, and `null` for an address that is
 * no part, which is not found.
 */
function partOf(deel: string[] | undefined): null | PersonPart | undefined {
  if (deel === undefined || deel.length === 0) {
    return undefined
  }

  const [name] = deel

  return deel.length === 1 && name !== undefined && isPersonPart(name) ? name : null
}
