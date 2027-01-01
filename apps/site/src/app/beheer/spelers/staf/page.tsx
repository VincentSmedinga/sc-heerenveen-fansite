import type { Metadata } from 'next'

import { listStaffInSeason } from '@fansite/db/queries'
import {
  Button,
  Card,
  Disclosure,
  Form,
  Heading,
  Link,
  List,
  Notice,
  Page,
  SeasonPicker,
  Text,
} from '@fansite/design-system'

import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import { listSeasonStaff, listStaffFunctions, listStaffSeasons } from '#src/beheer/season-staff'
import { emptyStaffValues } from '#src/beheer/staff-fields'
import { getDatabase } from '#src/database'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { describeShowDelay } from '#src/matches'
import { seasonChoices, seasonFromSlug, seasonSlug } from '#src/seasons'

import { listPath, staffMemberPath, staffPagePath } from '../paths'
import { submitAddStaff, submitRemoveStaff } from './actions'
import { StaffForm } from './StaffForm'

// Render on each request: who is logged in and the staff of a season are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Staf' }

type SearchParams = Record<string, string | string[] | undefined>

const errors: Record<string, string> = {
  'niet-weggehaald': 'Het staflid is niet weggehaald. Er is niets veranderd. Probeer het nog eens.',
  seizoen: 'Dit seizoen kennen we niet. Er is niets veranderd.',
  weg: 'Dit staflid staat niet meer in de staf. Er is niets veranderd.',
}

// The staff of a season for an editor (issue 3050): the head coaches to read, the other
// members by function with a link to change and a fold to remove each, and the form that adds
// one. The season picker is a form with method GET, so the page works without JavaScript.
export default async function StaffPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const { fout, gedaan, lid, seizoen } = await searchParams
  const now = new Date()
  const seasons = await listStaffSeasons(db, now)
  const [current = ''] = seasons
  const requested = typeof seizoen === 'string' ? seasonFromSlug(seizoen) : undefined
  const season = requested !== undefined && seasons.includes(requested) ? requested : current
  const [coaches, groups, functions] = await Promise.all([
    listStaffInSeason(db, 'coach', season),
    listSeasonStaff(db, season),
    listStaffFunctions(db),
  ])
  const delay = `De site toont dat ${describeShowDelay(season, now)}.`
  const notices: Record<string, string> = {
    ongewijzigd: 'Je hebt niets veranderd, dus er is niets opgeslagen.',
    opgeslagen: `Het staflid is bewaard. ${delay}`,
    toegevoegd: `Het staflid is toegevoegd aan ${season}. ${delay}`,
    weggehaald: `Het staflid is weggehaald. ${delay} Per ongeluk? Voeg dezelfde persoon opnieuw toe.`,
  }
  // Only a word the page knows: the address is input, and `__proto__` is no notice.
  const known = (texts: Record<string, string>, word: string | string[] | undefined) =>
    typeof word === 'string' && Object.hasOwn(texts, word) ? texts[word] : undefined
  const notice = known(errors, fout) ?? known(notices, gedaan)

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={listPath(season)} icon="arrow-left">
            Terug naar Spelers
          </Link>
        </Text>
        <Page.Title>
          <Heading level={1}>Staf</Heading>
          <SeasonPicker action={staffPagePath} options={seasonChoices(seasons)} value={seasonSlug(season)} />
        </Page.Title>
        <Text appearance="intro">De staf van een seizoen. Vul haar aan of verbeter haar.</Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <>
            <Notice id="gedaan" tabIndex={-1}>
              {notice}
            </Notice>
            <FocusOnLoad id="gedaan" key={`${String(fout)}-${String(gedaan)}-${String(lid)}`} />
          </>
        )}
        <Card aria-labelledby="hoofdtrainers-kop">
          <Heading id="hoofdtrainers-kop" level={2}>
            {coaches.length === 1 ? 'Hoofdtrainer' : 'Hoofdtrainers'}
          </Heading>
          {coaches.length === 0 ? (
            <Text>We kennen geen hoofdtrainer in {season}.</Text>
          ) : (
            <List aria-labelledby="hoofdtrainers-kop" lines role="list">
              {coaches.map((coach) => (
                <List.Item key={`${coach.name}-${coach.startDate}`}>
                  {coach.name}
                  {coach.interim ? ' (interim)' : ''}
                </List.Item>
              ))}
            </List>
          )}
          <Text appearance="meta">De hoofdtrainers wijzig je hier niet.</Text>
        </Card>
        {groups.length === 0 ? (
          <Text>Er staat nog niemand in de staf van {season}.</Text>
        ) : (
          groups.map((group) => {
            const id = `functie-${group.functionId}`

            return (
              <Card aria-labelledby={id} key={group.functionId}>
                <Heading id={id} level={2}>
                  {group.title}
                </Heading>
                <List aria-labelledby={id} lines role="list">
                  {group.members.map((member) => {
                    const who = `${member.name}, ${member.singular}`

                    return (
                      <List.Item key={member.id}>
                        <Text>{member.name}</Text>
                        <Text>
                          <Link aria-label={`Wijzigen: ${who}`} href={staffMemberPath(member.id)}>
                            Wijzigen
                          </Link>
                        </Text>
                        <Disclosure
                          appearance="plain"
                          summary={
                            <>
                              Weghalen
                              <Text as="span" className="hf-visually-hidden">
                                : {who}
                              </Text>
                            </>
                          }
                        >
                          <Text>
                            Dit haalt {member.name} weg als {member.singular} in {season}.
                          </Text>
                          <Form action={submitRemoveStaff.bind(null, member.id)}>
                            <Button appearance="danger" aria-label={`Ja, haal weg: ${who}`} type="submit">
                              Ja, haal weg
                            </Button>
                          </Form>
                        </Disclosure>
                      </List.Item>
                    )
                  })}
                </List>
              </Card>
            )
          })
        )}
        <Card aria-labelledby="toevoegen-kop">
          <Heading id="toevoegen-kop" level={2}>
            Staflid toevoegen aan {season}
          </Heading>
          <StaffForm
            action={submitAddStaff.bind(null, season)}
            functions={functions.map(({ id, singular }) => ({ id, singular }))}
            initial={emptyStaffValues}
            key={`${season}-${String(gedaan)}-${String(lid)}`}
            submitLabel="Toevoegen"
          />
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
