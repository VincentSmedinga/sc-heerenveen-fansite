import type { Metadata } from 'next'

import { editorRoles, readerMessageNoteMaxLength } from '@fansite/db/schema'
import {
  Button,
  Card,
  DescriptionList,
  Field,
  Form,
  Heading,
  Link,
  List,
  Notice,
  Page,
  StoryQuote,
  Text,
  Textarea,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import {
  copyTextOf,
  formLabels,
  listReaderMessages,
  pageText,
  type ReaderMessage,
  sentMoment,
} from '#src/beheer/reader-messages'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { FocusOnLoad } from '#src/FocusOnLoad'

import { askToRemoveMessage, markMessageHandled, removeReaderMessage, saveMessageNote } from './actions'
import { CopyOpenMessages } from './CopyOpenMessages'
import { cancelPath, notices } from './paths'

// Render on each request: who is logged in and which messages wait are not known when the site
// is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Lezerspost' }

type SearchParams = Record<string, string | string[] | undefined>

const noticeId = 'melding'

/** The space between the cards of the messages. */
const cardSpace = { gap: 'var(--hf-space-xl)' } as const

/** A long link or address breaks instead of widening the page. */
const breaks = { overflowWrap: 'anywhere' } as const

/** The line breaks of a message stay. */
const asTyped = { ...breaks, whiteSpace: 'pre-wrap' } as const

/** More room than usual under a part of a card. */
const roomy = 'hf-space-end-l'

// The messages of the forms Help mee and Contact for the editors (issue 2579), the open ones
// first. What a visitor typed is shown as plain text: never as HTML, and never as a link.
export default async function ReaderMessagesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(...editorRoles)

  const { bericht, keer, melding, terug, verwijder } = await searchParams
  const messages = await listReaderMessages(getDatabase().db)
  const open = messages.filter(({ handledAt }) => handledAt === null)
  const handled = messages.filter(({ handledAt }) => handledAt !== null)
  const about = typeof bericht === 'string' ? parseItemId(Number(bericht)) : undefined
  const notice =
    about !== undefined && typeof melding === 'string' && Object.hasOwn(notices, melding)
      ? notices[melding as keyof typeof notices](about)
      : undefined
  const id = `${noticeId}-${typeof keer === 'string' ? keer : ''}`
  const confirming = typeof verwijder === 'string' ? parseItemId(Number(verwijder)) : undefined

  const back = typeof terug === 'string' ? parseItemId(Number(terug)) : undefined

  const cards = (list: ReaderMessage[], label: string) => (
    <List aria-labelledby={label} loose plain role="list" style={cardSpace}>
      {list.map((message) => (
        <List.Item id={`bericht-${message.id}`} key={message.id} tabIndex={message.id === back ? -1 : undefined}>
          {message.id === back ? <FocusOnLoad id={`bericht-${message.id}`} /> : null}
          <MessageCard confirming={message.id === confirming} message={message} />
        </List.Item>
      ))}
    </List>
  )

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Lezerspost</Heading>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <>
            <Notice id={id} key={id} tabIndex={-1}>
              {notice}
            </Notice>
            <FocusOnLoad id={id} />
          </>
        )}
        <Heading id="open-kop" level={2}>
          Open ({formatNumber(open.length)})
        </Heading>
        {open.length === 0 ? (
          <Text>Er staan geen berichten open.</Text>
        ) : (
          <>
            <CopyOpenMessages text={copyTextOf(open)} />
            {cards(open, 'open-kop')}
          </>
        )}
        {handled.length === 0 ? null : (
          <>
            <Heading id="afgehandeld-kop" level={2}>
              Afgehandeld ({formatNumber(handled.length)})
            </Heading>
            {cards(handled, 'afgehandeld-kop')}
          </>
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** One message: which form and when, what was sent along, the text and the buttons. */
function MessageCard({ confirming, message }: { confirming: boolean; message: ReaderMessage }) {
  const { email, form, handledAt, id, link, name, note, pageName, pagePath, sentAt, subject } = message
  // Every button and field says which message it belongs to.
  const which = <Text as="span" className="hf-visually-hidden">{`, bericht ${id} van ${sentMoment(sentAt)}`}</Text>
  const facts = [
    ['Nummer', id],
    ...(form === 'help'
      ? [['Pagina', pageText(pageName, pagePath)]]
      : [
          ['Onderwerp', subject ?? 'onbekend'],
          ['Link', link ?? '(niet ingevuld)'],
        ]),
    ['Naam', name ?? '(niet ingevuld)'],
    ['E-mailadres', email ?? '(niet ingevuld)'],
    ...(handledAt === null ? [] : [['Afgehandeld op', sentMoment(handledAt)]]),
  ]
  const hint = `Wat is er met het bericht gedaan? Hoogstens ${formatNumber(readerMessageNoteMaxLength)} tekens.`

  return (
    <Card>
      <Heading level={3}>{`${formLabels[form]} · ${sentMoment(sentAt)}`}</Heading>
      <DescriptionList className={roomy} stacked>
        {facts.map(([term, value]) => (
          <DescriptionList.Item key={term} term={term}>
            <Text style={breaks}>{value}</Text>
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      <StoryQuote className={roomy} style={asTyped}>
        {message.message}
      </StoryQuote>
      {confirming ? (
        <>
          <Notice id={`bevestig-${id}`} tabIndex={-1}>
            {`Verwijder je bericht ${id} met zijn notitie? Dat kan niet terug.`}
          </Notice>
          <FocusOnLoad id={`bevestig-${id}`} />
          <Form action={removeReaderMessage.bind(null, id)}>
            <Form.Actions>
              <Button appearance="danger" icon="trash" type="submit">
                Verwijderen{which}
              </Button>
              <Text>
                <Link href={cancelPath(id)}>Annuleren{which}</Link>
              </Text>
            </Form.Actions>
          </Form>
        </>
      ) : (
        <Form action={saveMessageNote.bind(null, id)}>
          <Field
            hideOptional
            hint={handledAt === null ? `${hint} Afhandelen bewaart de notitie ook.` : hint}
            id={`notitie-${id}`}
            label={<>Notitie{which}</>}
            required={false}
          >
            <Textarea defaultValue={note} key={note} maxLength={readerMessageNoteMaxLength} name="notitie" rows={2} />
          </Field>
          <Form.Actions>
            <Button appearance="soft" icon="save" type="submit">
              Opslaan{which}
            </Button>
            {handledAt === null ? (
              <Button formAction={markMessageHandled.bind(null, id)} icon="check" type="submit">
                Afhandelen{which}
              </Button>
            ) : null}
            <Button appearance="danger" formAction={askToRemoveMessage.bind(null, id)} icon="trash" type="submit">
              Verwijderen{which}
            </Button>
          </Form.Actions>
        </Form>
      )}
    </Card>
  )
}
