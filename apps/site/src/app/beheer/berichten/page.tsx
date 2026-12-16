import type { Database } from '@fansite/db/client'
import type { ItemRelevance } from '@fansite/db/schema'
import type { Metadata } from 'next'

import { editorRoles } from '@fansite/db/schema'
import {
  Button,
  Card,
  CheckboxGroup,
  Disclosure,
  ErrorSummary,
  Field,
  Form,
  Heading,
  Input,
  Link,
  List,
  NewsItem,
  Page,
  Pagination,
  Text,
  Time,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { toolbarAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { type HideReasonError, hideReasonErrors, otherReasonKey } from '#src/beheer/hide-reasons'
import {
  type ItemGroup,
  notOnSiteValue,
  parseEditorsOnly,
  parseGroup,
  parseItemId,
  parsePage,
  parseSearch,
  searchMaxLength,
} from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import {
  countStories,
  findStoryItems,
  isItemOnSite,
  listLength,
  listStories,
  type Story,
  type Version,
} from '#src/beheer/stories'
import { getDatabase } from '#src/database'
import { dateTimeOf, formatNewsTime } from '#src/news'
import { SwitchLinks } from '#src/SwitchLinks'

import { submitApprove, submitHide, submitShow, submitUnapprove } from './actions'
import { HideForm } from './HideForm'
import { itemsPath, type ListView } from './paths'

// Render on each request: who is logged in and which items are hidden are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Berichten' }

type SearchParams = Record<string, string | string[] | undefined>

/**
 * What the address says went wrong with the last action: `reden-kies`, `reden-anders` or
 * `reden-lang`: a `HideReasonError` with `reden-` before it. Anything else is no error.
 */
const fieldErrors = {
  'reden-anders': hideReasonErrors.anders,
  'reden-kies': hideReasonErrors.kies,
  'reden-lang': hideReasonErrors.lang,
} as const satisfies Record<`reden-${HideReasonError}`, string>

const isFieldError = (value: string | string[] | undefined): value is keyof typeof fieldErrors =>
  typeof value === 'string' && Object.hasOwn(fieldErrors, value)

const summaryId = 'fouten'

/**
 * The words that say which group the list shows, after "verhalen" (or "verhaal" for one):
 * "op de site", or the stories that are not, of which the box keeps the ones editors hid.
 */
function groupWords({ editorsOnly, group }: Pick<ListView, 'editorsOnly' | 'group'>, plural: boolean) {
  if (group === 'on-site') {
    return 'op de site'
  }

  if (editorsOnly) {
    return plural ? 'die door de redactie zijn verborgen' : 'dat door de redactie is verborgen'
  }

  return plural ? 'die niet op de site staan' : 'dat niet op de site staat'
}

/**
 * The line above the list: how many stories it holds in all, which group and search it is of,
 * and, when there is more than a page, the page.
 */
function listSummary(view: ListView, total: number, pages: number) {
  const { page, search } = view
  const quoted = search === '' ? '' : ` met “${search}”`

  if (total === 0) {
    return search === ''
      ? `Er zijn geen verhalen ${groupWords(view, true)}.`
      : `Geen verhalen gevonden${quoted} ${groupWords(view, true)}.`
  }

  const which = pages > 1 ? ` Je ziet pagina ${formatNumber(page)} van ${formatNumber(pages)}.` : ''

  return `${formatNumber(total)} ${total === 1 ? 'verhaal' : 'verhalen'} ${groupWords(view, total !== 1)}${quoted}.${which}`
}

/** The notice after an action: its heading and what happens to the story on the site. */
const noticeTexts = {
  approved: {
    heading: 'Op de site gezet',
    text: 'Staat binnen vijf minuten op de site, tenzij het verhaal verborgen is.',
  },
  // Approved, and not on the site yet because its time is to come.
  approvedLater: {
    heading: 'Op de site gezet',
    text: 'Staat nog niet op de site: dat gebeurt pas op de tijd van het bericht.',
  },
  hidden: { heading: 'Verborgen', text: 'Staat binnen vijf minuten niet meer op de site.' },
  shown: { heading: 'Weer getoond', text: 'Staat binnen vijf minuten weer op de site.' },
  // Shown again, and still not on the site: the filter keeps it off, or its time is to come.
  shownOffSite: { heading: 'Weer getoond', text: 'Is niet meer verborgen, maar staat niet op de site.' },
  unapproved: {
    heading: 'Terug naar het oordeel van het filter',
    text: 'Staat binnen vijf minuten niet meer op de site, tenzij het filter het verhaal goed vindt.',
  },
} as const

/** What an action did, as the address says it. */
type ActionKind = Exclude<NoticeKind, 'approvedLater' | 'shownOffSite'>

type NoticeKind = keyof typeof noticeTexts

/**
 * What the list says of a story the importer did not find about the club. A story with a
 * `relevant` item has nothing to say. These are not on the site until an editor puts them
 * there.
 */
const relevanceDetails = {
  doubtful: ['twijfelgeval, niet op de site'],
  irrelevant: ['niet over de club, niet op de site'],
  relevant: [],
} as const satisfies Record<ItemRelevance, readonly string[]>

/** What a version of a story is, in the words of the fold "Alle versies". */
const versionStates = {
  doubtful: 'twijfelgeval',
  hidden: 'verborgen',
  irrelevant: 'niet over de club',
  relevant: 'relevant',
} as const satisfies Record<Version['state'], string>

// The list of the stories that an editor hides and shows, one line for each, with every
// action for all versions of the story (see `stories.ts`). The search is a form with method
// GET, and each action a form that posts, so the page works without JavaScript. An action
// ends on this page again: an error is in the address, and the notice that it worked is
// written from what the database says now, so a made-up address can't claim an action that
// never happened.
export default async function ItemsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(...editorRoles)

  const {
    bericht,
    fout,
    getoond,
    keuze,
    opgenomen,
    pagina,
    q: rawSearch,
    redactie,
    teruggezet,
    toon,
    verborgen,
  } = await searchParams
  const search = parseSearch(rawSearch)
  const group: ItemGroup = parseGroup(toon)
  const editorsOnly = parseEditorsOnly(redactie, group)
  const { db } = getDatabase()
  const now = new Date()
  // A page beyond the last shows the last one.
  const total = await countStories(db, search, { editorsOnly, group, now })
  const pages = Math.max(1, Math.ceil(total / listLength))
  const page = Math.min(parsePage(pagina), pages)
  const view: ListView = { editorsOnly, group, page, search }
  const found = await listStories(db, search, { editorsOnly, group, now, offset: (page - 1) * listLength })

  const failedId = parseItemId(bericht)
  const fieldError = isFieldError(fout) ? fieldErrors[fout] : undefined
  // The number of the address can be of any item of the story: a newer one can have taken its
  // place in the line since the form was sent.
  const failed = found.find((story) => failedId !== undefined && story.itemIds.includes(failedId) && canHide(story))
  // An error about a field that the list doesn't show, such as one the new items pushed out, is
  // still told, without a link.
  const loneError = fieldError !== undefined && failed === undefined ? fieldError : undefined
  const gone = fout === 'weg'

  const done =
    (await noticeFor(db, verborgen, 'hidden', now)) ??
    (await noticeFor(db, getoond, 'shown', now)) ??
    (await noticeFor(db, opgenomen, 'approved', now)) ??
    (await noticeFor(db, teruggezet, 'unapproved', now))

  return (
    <Page.Main areas={toolbarAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Berichten</Heading>
        <Text appearance="intro">
          Elke regel is een verhaal: alles wat de site één keer toont. Verberg, Toon weer, Op de site zetten en
          Herstellen gelden voor alle versies van het verhaal.
        </Text>
        <Text>
          Verberg een verhaal dat niet op de site hoort, met een reden. Het staat binnen vijf minuten niet meer op de
          site. Komt er later een nieuwe versie van het verhaal binnen, dan verbergt de import die ook.
        </Text>
        <Text>
          Kies bij het verbergen de reden uit de lijst. Past geen enkele reden, kies dan Anders en schrijf kort wat er
          mis is.
        </Text>
      </Page.Cell>
      <Page.Toolbar>
        <SwitchLinks
          label="Welke berichten"
          options={[
            {
              href: itemsPath({ ...view, editorsOnly: false, group: 'on-site', page: 1 }),
              label: 'Op de site',
              value: 'on-site',
            },
            {
              href: itemsPath({ ...view, group: 'not-on-site', page: 1 }),
              label: 'Niet op de site',
              value: 'not-on-site',
            },
          ]}
          size="small"
          value={group}
        />
        <Form action="/beheer/berichten" inline method="get">
          <Field hint="Een deel van de kop of van de link." id="zoek" label="Zoeken" required={false}>
            <Input autoCorrect="off" defaultValue={search} maxLength={searchMaxLength} name="q" type="search" />
          </Field>
          {group === 'not-on-site' ? (
            <CheckboxGroup
              legend="Filter"
              name="redactie"
              options={[{ label: 'Alleen door de redactie verborgen', value: '1' }]}
              value={editorsOnly ? ['1'] : []}
            />
          ) : null}
          {/* The button sends the group: the design system has no hidden field. */}
          <Button
            name={group === 'not-on-site' ? 'toon' : undefined}
            type="submit"
            value={group === 'not-on-site' ? notOnSiteValue : undefined}
          >
            Zoeken
          </Button>
        </Form>
      </Page.Toolbar>
      <Page.Cell area="main">
        <ErrorSummary
          errors={
            fieldError !== undefined && failed !== undefined
              ? [{ id: failedFieldId(failed.id, fout), message: fieldError }]
              : []
          }
          id={summaryId}
          level={2}
        />
        {done === undefined ? null : (
          <Card aria-labelledby="gedaan-kop" surface="soft">
            <Heading id="gedaan-kop" level={2}>
              {noticeTexts[done.notice].heading}
            </Heading>
            <Text>
              {done.title}. {noticeTexts[done.notice].text}
            </Text>
          </Card>
        )}
        {loneError === undefined ? null : (
          <Card aria-labelledby="fout-kop" surface="soft">
            <Heading id="fout-kop" level={2}>
              Het verbergen is niet gelukt
            </Heading>
            <Text>{loneError}</Text>
          </Card>
        )}
        {gone ? (
          <Card aria-labelledby="weg-kop" surface="soft">
            <Heading id="weg-kop" level={2}>
              Dit verhaal bestaat niet meer
            </Heading>
            <Text>Er is niets veranderd. Zoek het verhaal hieronder opnieuw.</Text>
          </Card>
        ) : null}
        <Card as="div">
          <Text appearance="meta">
            {listSummary(view, total, pages)}
            {search === '' ? null : (
              <>
                {' '}
                <Link href={itemsPath({ ...view, search: '' })}>Toon alle verhalen</Link>
              </>
            )}
          </Text>
          {found.length === 0 ? null : (
            <List role="list">
              {found.map((story) => {
                const hidden = !story.onSite && story.hiddenAt !== null
                const approved = story.approvedAt !== null
                const error = story.id === failed?.id ? fieldError : undefined

                return (
                  <List.Item key={story.id}>
                    <NewsItem
                      dateTime={dateTimeOf(story.publishedAt)}
                      details={[
                        ...(hidden ? ['verborgen'] : []),
                        ...(approved ? ['door de redactie op de site gezet'] : relevanceDetails[story.relevance]),
                        ...(story.waiting ? ['nog niet gepubliceerd, niet op de site'] : []),
                      ]}
                      headline={story.title}
                      href={story.url}
                      paywalled={story.paywalled}
                      source={story.sources.join(', ')}
                      time={formatNewsTime(story.publishedAt, now)}
                    />
                    {story.count > 1 ? <Versions now={now} story={story} /> : null}
                    {canHide(story) ? (
                      <HideForm
                        action={submitHide.bind(null, story.id, view)}
                        chosen={error === undefined || keuze !== otherReasonKey ? undefined : otherReasonKey}
                        errors={{
                          choice: fout === 'reden-kies' ? error : undefined,
                          note: fout === 'reden-kies' ? undefined : error,
                        }}
                        itemId={story.id}
                        title={story.title}
                      />
                    ) : null}
                    {story.canApprove ? (
                      <Form action={submitApprove.bind(null, story.id, view)}>
                        <Button aria-label={`Op de site zetten: ${story.title}`} type="submit">
                          Op de site zetten
                        </Button>
                      </Form>
                    ) : null}
                    {story.approvedAt === null ? null : (
                      <>
                        <Text>
                          Door de redactie op de site gezet op{' '}
                          <Time dateTime={dateTimeOf(story.approvedAt)}>{formatNewsTime(story.approvedAt, now)}</Time>{' '}
                          door {story.approvedByName ?? 'een verwijderd account'}.
                        </Text>
                        <Form action={submitUnapprove.bind(null, story.id, view)}>
                          <Button
                            appearance="soft"
                            aria-label={`Herstellen, terug naar het oordeel van het filter: ${story.title}`}
                            type="submit"
                          >
                            Herstellen
                          </Button>
                        </Form>
                      </>
                    )}
                    {story.onSite || story.hiddenAt === null ? null : (
                      <>
                        <Text>
                          Verborgen op{' '}
                          <Time dateTime={dateTimeOf(story.hiddenAt)}>{formatNewsTime(story.hiddenAt, now)}</Time> door{' '}
                          {story.hiddenByName ?? 'een verwijderd account'}. Reden: {story.hiddenReason}
                        </Text>
                        {story.staysHidden ? <Text>Nieuwe versies van dit verhaal verbergt de import ook.</Text> : null}
                        <Form action={submitShow.bind(null, story.id, view)}>
                          <Button appearance="soft" aria-label={`Toon weer: ${story.title}`} type="submit">
                            Toon weer
                          </Button>
                        </Form>
                      </>
                    )}
                  </List.Item>
                )
              })}
            </List>
          )}
        </Card>
        {pages === 1 ? null : (
          <Pagination
            current={page}
            label="Pagina’s van de lijst"
            nextHref={page < pages ? itemsPath({ ...view, page: page + 1 }) : undefined}
            previousHref={page > 1 ? itemsPath({ ...view, page: page - 1 }) : undefined}
            total={pages}
          />
        )}
        <Text>
          <Link href="/beheer">Terug naar het beheer</Link>
        </Text>
      </Page.Cell>
    </Page.Main>
  )
}

/**
 * Whether "Verberg" does something for a story: it is on the site, or an item of it will be
 * once its time has come. Hiding what the filter keeps off the site does nothing.
 */
function canHide({ onSite, waiting }: Story) {
  return onSite || waiting
}

/**
 * The id of the field that has the error, which the summary links to: the list of reasons for
 * no choice, and the text field for "Anders" without a text or with one that is too long.
 */
function failedFieldId(itemId: number, error: string | string[] | undefined) {
  return error === 'reden-kies' ? `reden-${itemId}` : `toelichting-${itemId}`
}

/**
 * The notice for the story of an item, when the story is in the state the notice says: every
 * item hidden, none hidden any more, one approved, or none approved. Undefined for no number,
 * for a number that is no item, and for a story that is not in that state, so the page tells
 * only what is true. A story that is approved or shown again can still be off the site, and the
 * notice then says so (see `noticeOf`).
 */
async function noticeFor(db: Database, value: string | string[] | undefined, kind: ActionKind, now: Date) {
  const id = parseItemId(value)
  const found = id === undefined ? [] : await findStoryItems(db, id)
  const item = found.find((member) => member.id === id)

  if (item === undefined) {
    return undefined
  }

  const inState = {
    approved: found.some((member) => member.approvedAt !== null),
    hidden: found.every((member) => member.hiddenAt !== null),
    shown: found.every((member) => member.hiddenAt === null),
    unapproved: found.every((member) => member.approvedAt === null),
  }[kind]

  return inState ? { notice: noticeOf(kind, found, now), title: item.title } : undefined
}

/**
 * The words for an action that the database confirms. A story that was approved or shown again
 * can still be off the site, and the notice then says so.
 */
function noticeOf(kind: ActionKind, found: Awaited<ReturnType<typeof findStoryItems>>, now: Date): NoticeKind {
  if (found.some((member) => isItemOnSite(member, now))) {
    return kind
  }

  if (kind === 'shown') {
    return 'shownOffSite'
  }

  // With every visible item of it hidden, the text of `approved` names that exception itself.
  const waits = found.some(
    (member) => member.hiddenAt === null && (member.approvedAt !== null || member.relevance === 'relevant'),
  )

  return kind === 'approved' && waits ? 'approvedLater' : kind
}

/**
 * How many items and sources a story has, with its headlines behind "Alle versies": each once,
 * the newest first, with its sources, its time and what it is. There are no buttons: an action
 * is for the whole story.
 */
function Versions({ now, story }: { now: Date; story: Story }) {
  const sources = story.sources.length

  return (
    <>
      <Text>
        {formatNumber(story.count)} berichten van {formatNumber(sources)} {sources === 1 ? 'bron' : 'bronnen'}
      </Text>
      <Disclosure
        summary={
          <>
            Alle versies{' '}
            <Text as="span" className="hf-visually-hidden">
              van “{story.title}”
            </Text>
          </>
        }
      >
        <List role="list">
          {story.versions.map((version) => (
            <List.Item key={version.title}>
              <NewsItem
                dateTime={dateTimeOf(version.publishedAt)}
                details={[versionStates[version.state]]}
                headline={version.title}
                href={version.url}
                paywalled={version.paywalled}
                source={version.sources.join(', ')}
                time={formatNewsTime(version.publishedAt, now)}
              />
            </List.Item>
          ))}
        </List>
      </Disclosure>
    </>
  )
}
