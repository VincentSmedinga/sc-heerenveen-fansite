import type { Metadata } from 'next'

import { Card, Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { staffPath } from '#src/app/beheer/spelers/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import { findStaffMember, listStaffFunctions } from '#src/beheer/season-staff'
import { getDatabase } from '#src/database'

import { submitChangeStaff } from '../actions'
import { StaffForm } from '../StaffForm'

// Render on each request: the member changes with every save.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Staflid wijzigen' }

// The form that changes the name or the function of a member of the staff (issue 3050).
export default async function StaffMemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const id = parseItemId((await params).id)
  const member = id === undefined ? undefined : await findStaffMember(db, id)

  if (id === undefined || member === undefined) {
    notFound()
  }

  const functions = await listStaffFunctions(db)

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={staffPath(member.season)} icon="arrow-left">
            Terug naar de staf van {member.season}
          </Link>
        </Text>
        <Heading level={1}>{member.name}</Heading>
        <Text>
          {member.singular} in {member.season}.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        <Card aria-labelledby="wijzigen-kop">
          <Heading id="wijzigen-kop" level={2}>
            Wijzigen
          </Heading>
          <StaffForm
            action={submitChangeStaff.bind(null, id)}
            functions={functions.map(({ id: functionId, singular }) => ({ id: functionId, singular }))}
            initial={{ enkelvoud: '', functie: String(member.functionId), meervoud: '', naam: member.name }}
            submitLabel="Opslaan"
          />
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
