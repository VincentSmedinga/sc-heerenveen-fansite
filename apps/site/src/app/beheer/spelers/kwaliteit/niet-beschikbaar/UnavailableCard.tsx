import type { UnavailableField } from '@fansite/db/schema'

import { Button, Card, Form, Heading, Link, List, Text } from '@fansite/design-system'

import { longDayOf } from '#src/app/beheer/gap-table'
import { personPartPath } from '#src/app/beheer/personen/paths'
import { plural } from '#src/beheer/plural'

import { submitRemoveMark, submitRenewMark } from './marks-actions'

/** What the card says about a field, and the part of the form where it is filled in. */
const fields = {
  geboren: { name: 'geboortedatum', part: 'leven' },
  wikipedia: { name: 'Wikipedia-pagina', part: 'naam' },
} as const satisfies Record<UnavailableField, { name: string; part: 'leven' | 'naam' }>

export type UnavailableMark = { checkedOn: string; field: UnavailableField; name: string; personId: number }

/** The person on the left and the buttons on the right, or under the person on a phone. */
const row = { alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-s)' } as const
const person = { flex: '1 1 16rem' } as const
const buttons = { flex: '0 1 18rem' } as const
const line = { display: 'block' } as const

/**
 * The gaps an editor marked as not available (issue 1308), for each the person, the field and
 * the day of the last check, with a button that checks it again today and a button that takes
 * the mark away. The accessible names of the buttons start with the words on them and name the
 * person and the field, because the list repeats them.
 */
export function UnavailableCard({ marks }: { marks: readonly UnavailableMark[] }) {
  return (
    <Card aria-labelledby="gemarkeerd-kop">
      <Heading id="gemarkeerd-kop" level={2}>
        Gemarkeerd
      </Heading>
      <Text appearance="meta">{plural(marks.length, 'gat', 'gaten')}, de langst niet gecontroleerde bovenaan</Text>
      <List lines role="list">
        {marks.map((mark) => {
          const { name, part } = fields[mark.field]
          const about = `${name} van ${mark.name}`

          return (
            <List.Item key={`${mark.personId}-${mark.field}`} style={row}>
              <Text style={person}>
                <Link href={personPartPath(mark.personId, part)}>{mark.name}</Link>
                <Text appearance="meta" as="span" style={line}>
                  {name}, gecontroleerd op {longDayOf(mark.checkedOn)}
                </Text>
              </Text>
              <Form style={buttons}>
                <Form.Buttons>
                  <Button
                    appearance="soft"
                    aria-label={`Nog steeds niet beschikbaar: ${about}`}
                    formAction={submitRenewMark.bind(null, mark.personId, mark.field)}
                    type="submit"
                  >
                    Nog steeds niet
                  </Button>
                  <Button
                    appearance="soft"
                    aria-label={`Markering weghalen: ${about}`}
                    formAction={submitRemoveMark.bind(null, mark.personId, mark.field)}
                    type="submit"
                  >
                    Weghalen
                  </Button>
                </Form.Buttons>
              </Form>
            </List.Item>
          )
        })}
      </List>
    </Card>
  )
}
