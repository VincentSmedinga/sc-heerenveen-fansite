'use client'

import {
  Button,
  Card,
  CardColumns,
  Contents,
  Disclosure,
  ErrorSummary,
  Field,
  FieldGroup,
  Form,
  Heading,
  Input,
  InputSuggestions,
  InputTable,
  type InputTableColumn,
  type InputTableRow,
  JumpBar,
  Link,
  Notice,
  Page,
  RadioGroup,
  Select,
  Strong,
  Text,
} from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { formationChoices } from '@fansite/shared/match-record'
import { formatTime } from '@fansite/shared/time'
import {
  createContext,
  type ReactNode,
  use,
  useActionState,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { flushSync } from 'react-dom'

import { recordFormId } from '#src/beheer/form-ids'
import {
  canonicalValues,
  clearDraft,
  clearDraftAfterSave,
  draftDueAfterSave,
  parseDraft,
  readDraftText,
  saveDraft,
} from '#src/beheer/record-draft'
import {
  addButtonValue,
  assistChoices,
  cardKindChoices,
  clearTakenPlayers,
  type FieldName,
  formationId,
  formationOwnId,
  goalKindChoices,
  halfTimeId,
  hasNoAssist,
  incidentKindChoices,
  isEmptyLineUp,
  listId,
  moveButtonId,
  moveButtonValue,
  noAssistChoice,
  otherFormation,
  otherPlayer,
  playerChoices,
  playerLabel,
  playerOf,
  previousLineUpButtonValue,
  previousOpponentLineUpButtonValue,
  readRecordValues,
  type RecordFormState,
  type RecordSquadPlayer,
  type RecordValues,
  removeButtonValue,
  roleChoices,
  roleChoicesForRow,
  type Row,
  rowFieldId,
  type RowKind,
  rowNames,
  shootoutOutcomeChoices,
  showsShirtNumber,
  type Side,
  sides,
  squadChoicesForRow,
  squadOnRows,
  statusChoices,
} from '#src/beheer/record-fields'
import { cardOrder, errorOrder } from '#src/beheer/record-form'
import { type ChangedRow, changedRowOf, type RecordPreviewMatch } from '#src/beheer/record-preview'

const summaryId = 'fouten'

const savedDayFormat = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'Europe/Amsterdam' })

/** When the browser kept the input, in Dutch time: "25 oktober 2026 om 14:05". */
const savedMoment = (savedAt: number) => `${savedDayFormat.format(savedAt)} om ${formatTime(savedAt)}`

/** The `id` of the hint under the list Rol, and under the list Eruit, of a team. */
const roleHintId = (side: Side) => `rol-hint-${side}`
const outHintId = (side: Side) => `eruit-hint-${side}`

/** The `id` of the list of names of the opponent, and of the hints that say it is there. */
const opponentNamesId = 'namen-tegenstander'
const opponentNamesHintId = 'namen-tegenstander-hint'
const goalNamesHintId = 'namen-tegenstander-doelpunt-hint'

/** The `id` of an explanation behind "Uitleg", which its field is described by. */
const explanationId = (field: string) => `uitleg-${field}`

/** The `id` of the form, which the buttons in the toolbar name in their `form`. */
const formId = recordFormId

/** What the form needs to know of the match to word its choices. */
export type RecordChoices = {
  /**
   * Where the score at half-time that the form shows comes from (#2360): `doelpunten` or
   * `oude-fansite`, which the form says next to the field. Leave it out for a score of the
   * editors, or when there is none.
   */
  halfTimeSource?: 'doelpunten' | 'oude-fansite' | undefined
  /** Whether sc Heerenveen plays at home: the score at half-time is written home first. */
  home: boolean
  /** The address of the form of the match, where the result of the shoot-out is filled in. */
  matchHref: string
  /**
   * The number of the match, for the input the browser keeps (`record-draft.ts`). Leave it out
   * for a screen that keeps nothing, such as the one that reads a pasted text.
   */
  matchId?: number
  /** The name of the opponent, as the headings have it. */
  opponent: string
  /**
   * The names the fields for a player of the opponent offer (#1542): the squad of the club,
   * then the names from earlier records. Leave it out for a screen without them, and the
   * fields are plain fields.
   */
  opponentNames?: readonly string[] | undefined
  /**
   * What the preview needs of the match. Leave it out for a screen that has no preview, such as
   * the one that reads a pasted text.
   */
  preview?: RecordPreviewMatch
  /**
   * The match whose line-up of ours the button can take over, as `Opponent, 3 november 2025`.
   * Leave it out when there is none, and the button is not there.
   */
  previousLineUp?: string | undefined
  /**
   * The same for the line-up of the opponent (#1543): the previous meeting with the club whose
   * line-up the button can take over, as `Opponent, 3 november 2025`.
   */
  previousOpponentLineUp?: string | undefined
  /**
   * The result of the shoot-out of the match, from the form of the match: `null` when it has
   * none. The kicks of the series are only asked for with a result.
   */
  series: null | { against: number; for: number }
  /** How soon what is saved shows on the site, as "binnen vijf minuten". */
  showDelay: string
  squad: readonly RecordSquadPlayer[]
}

export type RecordView = 'formulier' | 'voorbeeld'

type RecordFormContext = {
  /**
   * The values the page opened with, which is what the server has. The input the browser keeps
   * is kept when it differs from them, and not when the server answered a button with it.
   */
  baseline: RecordValues
  /** The row of an event that the last change was in, for the frame in the preview. */
  changed: ChangedRow | undefined
  choices: RecordChoices
  /** The values as the form has them now, which may be more than the server has seen. */
  current: RecordValues
  formAction: (formData: FormData) => void
  /** What the form did by itself with the last change, for a screen reader. */
  notice: string
  onChange: (form: HTMLFormElement, target: EventTarget) => void
  pending: boolean
  /** Puts values in the form, as the server's answer does after a button. */
  restore: (values: RecordValues) => void
  /** How often values were put in the form, so it is made anew with them. */
  restored: number
  /** Shows the form or the preview (`RecordViewSwitch`). */
  show: (view: RecordView) => void
  state: RecordFormState
  title: string
  /** Which of the two is shown. An answer of the server shows the form again. */
  view: RecordView
}

const RecordFormContext = createContext<RecordFormContext | undefined>(undefined)

/** The list of the errors of the last save, which gets the focus when there are any. */
export function RecordErrorSummary() {
  const { show, title } = useRecordForm()
  const summary = useErrorList()

  return (
    <ErrorSummary
      errors={summary}
      id={summaryId}
      level={2}
      // A link of the list goes to a field, which is not there to go to while the preview is
      // shown: the form comes back before the browser follows the link.
      onClick={(event) => {
        if (event.target instanceof HTMLAnchorElement) {
          flushSync(() => show('formulier'))
        }
      }}
      tabIndex={-1}
      title={title}
    />
  )
}

/** The errors of the last save, in the order of the page. */
function useErrorList() {
  const { choices, current, state } = useRecordForm()

  return errorOrder(current, choices.home).flatMap((id) => {
    const message = state.errors[id]

    return message === undefined ? [] : [{ id, message }]
  })
}

const draftNoticeId = 'bewaarde-invoer'

/**
 * The note above the form when the browser holds input that the server does not have, such as
 * after a save that failed: Herstel puts it in the form, Weggooien takes it away, and nothing
 * changes without one of the two. It is a status, so a screen reader reads it without the focus
 * moving. The focus only moves, to the note, after a choice, since the button is gone then.
 * With `savedAt` (the page after a save that worked, with the moment of that save) the input is
 * taken away once for that save, and nothing shows until then.
 * Without JavaScript it draws nothing.
 */
export function RecordDraftNotice({ savedAt }: { savedAt?: number | undefined }) {
  const { baseline, choices, restore } = useRecordForm()
  const matchId = choices.matchId
  const [handled, setHandled] = useState<'discarded' | 'restored'>()
  // What the browser held when the page opened: the note is about that, not about what the
  // editor types on this page (which is kept for the next time). It shows after hydrating, so
  // the HTML of the server and the first render of the browser are the same.
  const [opened] = useState(() =>
    typeof window === 'undefined' ||
    matchId === undefined ||
    (savedAt !== undefined && draftDueAfterSave(matchId, savedAt))
      ? null
      : readDraftText(matchId),
  )
  const shown = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )
  const text = shown ? opened : null
  const draft = useMemo(() => parseDraft(text), [text])
  const differs = draft !== undefined && canonicalValues(draft.values) !== canonicalValues(baseline)

  useEffect(() => {
    if (savedAt !== undefined && matchId !== undefined) {
      clearDraftAfterSave(matchId, savedAt)
    }
  }, [matchId, savedAt])

  const choose = (choice: 'discarded' | 'restored') => {
    if (draft !== undefined && matchId !== undefined) {
      if (choice === 'restored') {
        restore(draft.values)
      } else {
        clearDraft(matchId)
      }

      setHandled(choice)
      document.getElementById(draftNoticeId)?.focus()
    }
  }
  const message =
    handled === 'restored'
      ? 'De bewaarde invoer staat weer in het formulier. Sla de gegevens op om hem te houden.'
      : handled === 'discarded'
        ? 'De bewaarde invoer is weggegooid.'
        : differs
          ? `Dit apparaat bewaarde invoer van ${savedMoment(draft.savedAt)} die niet is opgeslagen.`
          : ''

  return (
    <>
      <Notice id={draftNoticeId} tabIndex={-1}>
        {message}
      </Notice>
      {handled === undefined && differs ? (
        <>
          <Button onClick={() => choose('restored')} type="button">
            Herstel
          </Button>{' '}
          <Button appearance="soft" onClick={() => choose('discarded')} type="button">
            Weggooien
          </Button>
        </>
      ) : null}
    </>
  )
}

/**
 * The cards of the form, with the bar that jumps to their parts above it: the data of the
 * record, and for both teams the line-up and the bench, the goals, the substitutions, the
 * cards, the missed penalties and the shoot-out, our team first. The explanation of a card is
 * behind "Uitleg" beside its heading, and the fields it explains are described by it. The first
 * button in the form is a hidden "Opslaan", so the Enter key in a field saves, and never
 * removes the first row. Every list is a table of fields, and every field and button of it
 * names the row it belongs to.
 *
 * The lists of players in the substitutions, the goals, the cards and the penalties follow the
 * line-up as it is typed: with JavaScript they change as the names come in, and without it
 * the server makes them again after each button and each save.
 */
export function RecordFields() {
  const { baseline, choices, current, formAction, notice, onChange, restored, state } = useRecordForm()
  const { errors, warnings } = state
  const summary = useErrorList()
  // Whether the page is live in the browser: the server and a page without JavaScript say no.
  const live = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  )
  const club = (side: Side) => (side === 'wij' ? 'sc Heerenveen' : choices.opponent)
  const seriesShown = choices.series !== null || current.wij.serie.length + current.zij.serie.length > 0
  const players = (side: Side, prefix = false, bench = false) =>
    playerChoices(current, side, choices.squad, prefix, bench)
  const playerOptions = (
    list: readonly { label: string; value: string }[],
    selected = '',
    extra?: string,
    placeholder = 'Kies een speler',
    // Choices that stand between the placeholder and the players.
    first: readonly { label: string; value: string }[] = [],
  ) => (
    <>
      <Select.Option value="">{placeholder}</Select.Option>
      {fixed(first)}
      {list.map((player) => (
        <Select.Option key={player.value} value={player.value}>
          {player.label}
        </Select.Option>
      ))}
      {extra === undefined || [...first, ...list].some((player) => player.value === selected) ? null : (
        <Select.Option value={selected}>{extra}</Select.Option>
      )}
    </>
  )
  const offered = choices.opponentNames !== undefined && choices.opponentNames.length > 0
  // Where the score at half-time in the fields comes from (#2360): nothing for a score of the
  // editors and for an empty one.
  const halfTimeSourceText =
    choices.halfTimeSource === undefined || (current.ruststand.wij === '' && current.ruststand.zij === '')
      ? undefined
      : choices.halfTimeSource === 'doelpunten'
        ? 'Uit de doelpunten'
        : 'Uit het archief van de Fansite'
  const text = (
    kind: RowKind,
    side: Side,
    number: number,
    field: FieldName,
    row: Row,
    narrow = false,
    // The name of a player of the opponent offers the names of his club (#1542).
    opponent = false,
  ) => ({
    control: (
      <Input
        aria-describedby={opponent && offered ? `${opponentNamesHintId} ${goalNamesHintId}` : undefined}
        autoComplete="off"
        // A player's name is no word for the browser to correct.
        {...(narrow ? {} : { autoCorrect: 'off', spellCheck: false })}
        defaultValue={row[field] ?? ''}
        inputMode={narrow ? 'numeric' : undefined}
        list={opponent && offered ? opponentNamesId : undefined}
        name={rowFieldId(kind, side, number, field)}
      />
    ),
    error: errors[rowFieldId(kind, side, number, field)],
    id: rowFieldId(kind, side, number, field),
  })
  const choice = (
    kind: RowKind,
    side: Side,
    number: number,
    field: FieldName,
    row: Row,
    options: ReactNode,
    width: 'default' | 'natural' = 'default',
    describedBy?: string,
    // A change of this makes the list anew, with the value of the row chosen.
    remount?: string,
  ) => ({
    control: (
      <Select
        aria-describedby={describedBy}
        defaultValue={row[field] ?? ''}
        key={remount}
        name={rowFieldId(kind, side, number, field)}
        width={width}
      >
        {options}
      </Select>
    ),
    error: errors[rowFieldId(kind, side, number, field)],
    id: rowFieldId(kind, side, number, field),
  })
  const fixed = (list: readonly { label: string; value: string }[]) =>
    list.map((item) => (
      <Select.Option key={item.value} value={item.value}>
        {item.label}
      </Select.Option>
    ))
  const minutes: InputTableColumn[] = [
    { name: 'Min.', spoken: '(minuut)', width: 'digits' },
    { hideOptional: true, name: 'Extra', required: false, spoken: '(blessuretijd)', width: 'digits' },
  ]
  // Erin and Eruit stand on a second line under their row, so a name has the room to be read.
  const substitutionPlayers: InputTableColumn[] = [
    { line: 2, name: 'Erin', shared: true },
    { line: 2, name: 'Eruit', shared: true },
  ]
  const clock = (kind: RowKind, side: Side, number: number, row: Row) => [
    text(kind, side, number, 'minuut', row, true),
    text(kind, side, number, 'extra', row, true),
  ]

  const table = (
    kind: RowKind,
    side: Side,
    columns: InputTableColumn[],
    fieldsOf: (row: Row, number: number) => InputTableRow['fields'],
  ) => {
    const rows: InputTableRow[] = current[side][kind].map((row, index) => {
      const number = index + 1

      return {
        fields: fieldsOf(row, number),
        header: `${rowNames[kind]} ${number}`,
        mark: String(number),
        // Only the players have an order that matters: it is where they stand on the pitch.
        ...(kind === 'speler'
          ? {
              move: {
                ...(number > 1
                  ? {
                      up: {
                        id: moveButtonId(kind, side, number, 'up'),
                        name: 'knop',
                        value: moveButtonValue(kind, side, number, 'up'),
                      },
                    }
                  : {}),
                ...(number < current[side][kind].length
                  ? {
                      down: {
                        id: moveButtonId(kind, side, number, 'down'),
                        name: 'knop',
                        value: moveButtonValue(kind, side, number, 'down'),
                      },
                    }
                  : {}),
              },
            }
          : {}),
        remove: { name: 'knop', value: removeButtonValue(kind, side, number) },
      }
    })

    return (
      <InputTable
        add={{ label: `${rowNames[kind]} toevoegen`, name: 'knop', value: addButtonValue(kind, side) }}
        caption={`${listTitles[kind]} van ${club(side)}`}
        columns={columns}
        empty={<Text>{emptyTexts[kind]}</Text>}
        moveLabels={{ down: 'Omlaag', up: 'Omhoog' }}
        // A goal has six fields, so it needs more room to stand on one line.
        oneLine={kind === 'doelpunt' ? 'long' : 'short'}
        removeLabel="Weghalen"
        rows={rows}
      />
    )
  }

  // The field for a formation of his own is only shown with the choice Anders. Without
  // JavaScript the page can not change it, so before the page is live it is always there.
  const formationFields = (side: Side) => (
    <>
      <Field
        error={errors[formationId(side)]}
        hideOptional
        id={formationId(side)}
        label={`Formatie van ${club(side)}`}
        required={false}
      >
        <Select
          aria-describedby={explanationId(formationId(side))}
          defaultValue={current.formatie[side].keuze}
          name={formationId(side)}
          width="natural"
        >
          <Select.Option value="">Geen formatie</Select.Option>
          {formationChoices.map((formation) => (
            <Select.Option key={formation} value={formation}>
              {formation}
            </Select.Option>
          ))}
          <Select.Option value={otherFormation}>Anders</Select.Option>
        </Select>
      </Field>
      <Field
        error={errors[formationOwnId(side)]}
        hidden={live && current.formatie[side].keuze !== otherFormation}
        hideOptional
        hint="Getallen met een koppelteken ertussen, zoals 4-1-2-1-2. Samen zijn het er tien: de veldspelers, zonder de keeper. Dit veld telt alleen bij de keuze Anders."
        id={formationOwnId(side)}
        label={`Eigen formatie van ${club(side)}`}
        required={false}
      >
        <Input autoComplete="off" defaultValue={current.formatie[side].eigen} name={formationOwnId(side)} />
      </Field>
    </>
  )
  // The heading of a card with its explanation beside it.
  const cardHead = (id: string, title: string, explanation: ReactNode) => (
    <Page.Title>
      <Heading id={id} level={2} tabIndex={-1}>
        {title}
      </Heading>
      <Disclosure
        appearance="plain"
        summary={
          <>
            Uitleg
            <Text as="span" className="hf-visually-hidden">
              {' '}
              bij {title}
            </Text>
          </>
        }
      >
        {explanation}
      </Disclosure>
    </Page.Title>
  )
  const card = (kind: RowKind, side: Side, explanation: ReactNode, body: ReactNode) => (
    <Card aria-labelledby={listId(kind, side)} key={listId(kind, side)}>
      {cardHead(listId(kind, side), `${listTitles[kind]} ${club(side)}`, explanation)}
      {(warnings[listId(kind, side)] ?? []).map((warning) => (
        <Text key={warning}>
          <Text as="span" className="hf-visually-hidden">
            Let op:
          </Text>{' '}
          {warning}
        </Text>
      ))}
      {errors[listId(kind, side)] === undefined ? null : (
        <Text className="hf-field-error">{`Fout: ${errors[listId(kind, side)]}`}</Text>
      )}
      {body}
    </Card>
  )

  const cardsOf = (side: Side) => {
    const own = side === 'wij'
    const mine = players(side)
    const kickOutcomes = (
      <>
        <Select.Option value="">Kies de uitkomst</Select.Option>
        {fixed(shootoutOutcomeChoices)}
      </>
    )
    const seriesHint = (ours: boolean) =>
      choices.series === null
        ? 'Elk schot van de serie, in de volgorde van de rondes.'
        : `Elk schot van ${club(ours ? 'wij' : 'zij')} in de serie, in de volgorde van de rondes. Het aantal schoten dat raak is, moet de uitslag van de serie geven: ${homeFirst(choices.home, choices.series.for, choices.series.against).join('–')}.${ours ? '' : ' Laat de speler leeg als je hem niet kent en zijn kant niet af is.'}`
    // A substitute comes from the bench.
    const bench = players(side, false, true)

    return {
      doelpunt: card(
        'doelpunt',
        side,
        <Text appearance="meta">
          {own ? 'Kies bij Assist wie hem gaf, "Geen assist" of "Onbekend". ' : ''}
          {'Bij een strafschop of een eigen doelpunt is de assist altijd "Geen assist". '}
          {own
            ? 'Het team dat het doelpunt krijgt. Een eigen doelpunt van de tegenstander kies je bij de speler van de tegenstander. Staat de scorer niet in de lijst, schrijf dan zijn naam.'
            : 'Het team dat het doelpunt krijgt. Een eigen doelpunt van sc Heerenveen kies je bij de speler van sc Heerenveen. Staat de scorer niet in de lijst, schrijf dan zijn naam.'}
        </Text>,
        table(
          'doelpunt',
          side,
          [
            ...minutes,
            { name: 'Soort', width: 'natural' },
            { hideOptional: true, line: 2, name: 'Speler', required: false },
            { hideOptional: true, line: 2, name: 'Assist', required: false },
            { hideOptional: true, line: 2, name: 'Andere naam', required: false },
          ],
          (row, number) => {
            const scoring = row.soort === 'eigen' ? (side === 'wij' ? 'zij' : 'wij') : side
            // A scorer chosen on the other side stays a choice, so nothing is lost when the
            // kind of the goal changes.
            const named = (value: string) => {
              const [of, place] = value.split('-') as [Side, string]
              const found = sides.includes(of) ? current[of].speler[Number(place) - 1] : undefined
              const player = found === undefined ? undefined : playerOf(found, of, choices.squad)

              return player === undefined ? undefined : playerLabel(player)
            }
            const scorerSide: Side = (row.speler ?? '').startsWith('zij-')
              ? 'zij'
              : (row.speler ?? '').startsWith('wij-')
                ? 'wij'
                : scoring
            const assistList = players(scorerSide, true)
            // A penalty and an own goal have no assist (#2842). Without JavaScript the list
            // can not follow the kind, so it keeps every choice and the server sets it.
            const noAssist = live && hasNoAssist(row.soort)

            return [
              ...clock('doelpunt', side, number, row),
              choice('doelpunt', side, number, 'soort', row, fixed(goalKindChoices), 'natural'),
              choice(
                'doelpunt',
                side,
                number,
                'speler',
                row,
                playerOptions(players(scoring, true), row.speler, named(row.speler ?? '')),
              ),
              choice(
                'doelpunt',
                side,
                number,
                'assist',
                row,
                noAssist
                  ? fixed(assistChoices.filter((item) => item.value === noAssistChoice))
                  : playerOptions(assistList, row.assist, named(row.assist ?? ''), 'Kies…', assistChoices),
                'default',
                undefined,
                noAssist ? 'none' : 'all',
              ),
              text('doelpunt', side, number, 'naam', row, false, scoring === 'zij'),
            ]
          },
        ),
      ),
      kaart: card(
        'kaart',
        side,
        <Text appearance="meta">
          Een tweede gele kaart is een geel-rode kaart. Die komt na precies één gele kaart van dezelfde speler. Weet je
          de minuut niet, laat haar dan leeg.
        </Text>,
        table(
          'kaart',
          side,
          [...minutes, { name: 'Soort', width: 'natural' }, { line: 2, name: 'Speler' }],
          (row, number) => [
            ...clock('kaart', side, number, row),
            choice('kaart', side, number, 'soort', row, fixed(cardKindChoices), 'natural'),
            choice('kaart', side, number, 'speler', row, playerOptions(mine)),
          ],
        ),
      ),
      // Only a match with a result of the shoot-out has the list, or a record that already
      // holds kicks, so they can be taken away. The other match says where to fill it in.
      serie: seriesShown ? (
        card(
          'serie',
          side,
          <Text appearance="meta">{`${seriesHint(own)} De eerste rij is ronde 1.`}</Text>,
          table(
            'serie',
            side,
            [
              { hideOptional: true, name: 'Speler', required: own || current.tegenstander === 'ja' },
              { name: 'Uitkomst', width: 'natural' },
            ],
            (row, number) => [
              choice(
                'serie',
                side,
                number,
                'speler',
                row,
                playerOptions(
                  mine,
                  '',
                  undefined,
                  own || current.tegenstander === 'ja' ? 'Kies een speler' : 'Onbekende speler',
                ),
              ),
              choice('serie', side, number, 'uitkomst', row, kickOutcomes, 'natural'),
            ],
          ),
        )
      ) : own ? (
        <Card aria-labelledby="serie-uitleg" key="serie-uitleg">
          <Heading id="serie-uitleg" level={2} tabIndex={-1}>
            {listTitles.serie}
          </Heading>
          <Text>
            Deze wedstrijd heeft geen uitslag van een strafschoppenserie.{' '}
            <Link href={choices.matchHref}>Vul die uitslag in bij de wedstrijd</Link>, dan kun je hier de schoten
            invullen.
          </Text>
        </Card>
      ) : null,
      speler: card(
        'speler',
        side,
        <>
          <Text appearance="meta">
            {own
              ? 'Kies een speler uit de selectie, of Andere speler als hij er niet in staat of de selectie heeft verlaten, en typ dan zijn naam. Een speler uit de selectie krijgt het rugnummer van de selectie. Het veld Nr. staat alleen bij Andere speler en bij een speler zonder nummer, en mag leeg blijven.'
              : 'Schrijf de naam van de speler zoals de bron hem schrijft. Het rugnummer mag leeg blijven. Een kant die niet af is, mag leeg blijven.'}
          </Text>
          <Text appearance="meta" id={explanationId(formationId(side))}>
            <Strong>Formatie:</Strong> Kies een van de gebruikelijke formaties, of Anders voor een eigen formatie. Een
            formatie mag ontbreken.
          </Text>
          <Text appearance="meta" id={roleHintId(side)}>
            Een team heeft één aanvoerder. Zodra een speler Aanvoerder heeft, staat die keuze niet meer bij de anderen
            van {club(side)}.
          </Text>
          {!own && offered ? (
            <Text appearance="meta" id={goalNamesHintId}>
              Dat geldt ook voor de naam bij een doelpunt van deze club.
            </Text>
          ) : null}
        </>,
        <>
          {formationFields(side)}
          <Text appearance="meta">
            De volgorde is de plek op het veld: eerst de keeper, dan van achter naar voren, per rij van links naar
            rechts, gezien in de richting van de aanval.
          </Text>
          {own ? (
            <>
              {/* Empty until the line-up was taken over, then it names the match. */}
              <Notice>{state.takenFrom === undefined ? '' : `Opstelling overgenomen van ${state.takenFrom}.`}</Notice>
              {choices.previousLineUp !== undefined && isEmptyLineUp(current) ? (
                <Button appearance="soft" name="knop" type="submit" value={previousLineUpButtonValue}>
                  Opstelling van de vorige wedstrijd overnemen
                </Button>
              ) : null}
            </>
          ) : null}
          {!own ? (
            <>
              {/* Empty until the line-up was taken over, then it names the match. */}
              <Notice>
                {state.takenFromOpponent === undefined ? '' : `Opstelling overgenomen van ${state.takenFromOpponent}.`}
              </Notice>
              {choices.previousOpponentLineUp !== undefined && isEmptyLineUp(current, 'zij') ? (
                <Button appearance="soft" name="knop" type="submit" value={previousOpponentLineUpButtonValue}>
                  Opstelling van de vorige ontmoeting overnemen
                </Button>
              ) : null}
            </>
          ) : null}
          {/* Empty until a player was moved, then it says where he stands now. */}
          <Notice>{state.moved?.side === side ? state.moved.text : ''}</Notice>
          {!own && offered ? (
            <Text appearance="meta" id={opponentNamesHintId}>
              Begin te typen voor een naam van {choices.opponent}, of schrijf zelf een naam.
            </Text>
          ) : null}
          {table(
            'speler',
            side,
            [
              // Ours only have a number and a name for "Andere speler": they stand on a second
              // line under the list Speler, without a column of their own. The list comes first
              // for them, and the number for the opponent.
              ...(own ? [{ name: 'Speler' }] : []),
              {
                hideOptional: true,
                name: 'Nr.',
                required: false,
                shared: own,
                spoken: '(rugnummer)',
                width: 'digits' as const,
              },
              own
                ? { hideOptional: true, name: 'Naam', required: false, shared: true, spoken: 'van de andere speler' }
                : { name: 'Naam' },
              { name: 'Rol', width: 'compact' as const },
            ],
            (row, number) => [
              ...(own
                ? [
                    choice(
                      'speler',
                      side,
                      number,
                      'keuze',
                      row,
                      <>
                        <Select.Option value="">Kies een speler</Select.Option>
                        {squadChoicesForRow(current, number - 1, choices.squad).map((player) => (
                          <Select.Option key={player.id} value={String(player.id)}>
                            {playerLabel(player)}
                          </Select.Option>
                        ))}
                        <Select.Option value={otherPlayer}>Andere speler</Select.Option>
                      </>,
                    ),
                  ]
                : []),
              // A player of the squad with a number has no field: the list Speler shows his
              // number, and the record gives him that one (issue 1996).
              {
                ...text('speler', side, number, 'rugnummer', row, true),
                hidden: !showsShirtNumber(row, side, choices.squad),
              },
              own
                ? { ...text('speler', side, number, 'naam', row), hidden: row.keuze !== otherPlayer }
                : text('speler', side, number, 'naam', row, false, true),
              choice(
                'speler',
                side,
                number,
                'rol',
                row,
                // Without JavaScript every role is there: the server refuses a second captain.
                fixed(live ? roleChoicesForRow(current, side, number - 1) : roleChoices),
                'natural',
                roleHintId(side),
              ),
            ],
          )}
        </>,
      ),
      strafschop: card(
        'strafschop',
        side,
        <Text appearance="meta">Een strafschop die niet is gescoord. De speler is degene die hem nam.</Text>,
        table(
          'strafschop',
          side,
          [...minutes, { name: 'Soort', width: 'natural' }, { line: 2, name: 'Speler' }],
          (row, number) => [
            ...clock('strafschop', side, number, row),
            choice('strafschop', side, number, 'soort', row, fixed(incidentKindChoices), 'natural'),
            choice('strafschop', side, number, 'speler', row, playerOptions(mine)),
          ],
        ),
      ),
      wissel: card(
        'wissel',
        side,
        <>
          <Text appearance="meta">
            Bij 45+1 vul je 45 in als minuut en 1 bij Extra (blessuretijd). Wie erin komt, zit op de bank: zet hem eerst
            bij Opstelling en bank met de rol Bank. Wie eruit gaat, staat op het veld. Weet je de minuut niet, laat haar
            dan leeg.
          </Text>
          <Text appearance="meta" id={outHintId(side)}>
            {live
              ? 'Erin: alleen spelers van de bank die niet al in een andere wissel erin komen. Eruit: alleen spelers die op dat moment op het veld staan.'
              : 'Eruit: alle spelers staan in de lijst. Bij het opslaan controleert de site of de speler op het veld stond.'}
          </Text>
        </>,
        <>
          {bench.length === 0 && current[side].wissel.length > 0 ? (
            <Text>
              Bij {club(side)} staat niemand met de rol Bank, dus de lijst Erin is leeg.{' '}
              <Link href={`#${listId('speler', side)}`}>Zet eerst een speler op de bank</Link>, bij Opstelling en bank.
            </Text>
          ) : null}
          {table('wissel', side, [...minutes, ...substitutionPlayers], (row, number) => {
            // With JavaScript the list holds who is on the pitch at the moment of this row. The
            // player the row has now stays, with a note, so nothing disappears quietly.
            const squad = live ? squadOnRows(current, side, number - 1) : undefined
            const leaving = squad === undefined ? mine : mine.filter((player) => squad.onPitch.has(player.value))
            // Erin: who is on the bench, comes on nowhere else and was not sent off by then.
            const entering = squad === undefined ? bench : bench.filter((player) => squad.bench.has(player.value))
            const benched = mine.find((player) => player.value === row.erin)
            const chosen = mine.find((player) => player.value === row.eruit)

            return [
              ...clock('wissel', side, number, row),
              choice(
                'wissel',
                side,
                number,
                'erin',
                row,
                playerOptions(
                  entering,
                  row.erin,
                  benched === undefined ? undefined : `${benched.label} (zit dan niet op de bank)`,
                  bench.length === 0 ? 'Niemand op de bank' : undefined,
                ),
                'default',
                outHintId(side),
              ),
              choice(
                'wissel',
                side,
                number,
                'eruit',
                row,
                playerOptions(
                  leaving,
                  row.eruit,
                  chosen === undefined ? undefined : `${chosen.label} (staat dan niet op het veld)`,
                ),
                'default',
                outHintId(side),
              ),
            ]
          })}
        </>,
      ),
    }
  }

  const ours = cardsOf('wij')
  const theirs = cardsOf('zij')
  // How many errors each part of the page has, for the bar that jumps to them.
  const errorsIn = (...starts: string[]) =>
    summary.filter((error) => starts.some((start) => error.id.startsWith(start))).length
  const parts = [
    { errors: errorsIn('bron', 'status', 'ruststand-', 'tegenstander'), href: '#gegevens-kop', label: 'Gegevens' },
    { errors: errorsIn('formatie-', 'speler-'), href: `#${listId('speler', 'wij')}`, label: 'Opstellingen' },
    { errors: errorsIn('doelpunt-'), href: `#${listId('doelpunt', 'wij')}`, label: 'Doelpunten' },
    { errors: errorsIn('wissel-'), href: `#${listId('wissel', 'wij')}`, label: 'Wissels' },
    { errors: errorsIn('kaart-'), href: `#${listId('kaart', 'wij')}`, label: 'Kaarten' },
    { errors: errorsIn('strafschop-', 'serie-'), href: `#${listId('strafschop', 'wij')}`, label: 'Strafschoppen' },
  ]

  return (
    <>
      <JumpBar items={parts} label="Onderdelen van de wedstrijdgegevens" />
      <Form
        action={formAction}
        // Safari offered the names in the contacts of the editor to a field of a name, also
        // with `off` on the field itself, so the form says it too.
        autoComplete="off"
        id={formId}
        key={`${state.version}-${restored}`}
        onBlur={(event) => {
          // Leaving a field keeps the input in the browser, so a save that fails costs nothing.
          if (choices.matchId !== undefined) {
            saveDraft(choices.matchId, readRecordValues(new FormData(event.currentTarget)), baseline)
          }
        }}
        onChange={(event) => onChange(event.currentTarget, event.target)}
      >
        {/* The first button decides what Enter does: it saves. It is not on the screen. */}
        <Button
          aria-hidden="true"
          className="hf-visually-hidden"
          name="knop"
          tabIndex={-1}
          type="submit"
          value="opslaan"
        >
          Opslaan
        </Button>
        {offered ? <InputSuggestions id={opponentNamesId} suggestions={choices.opponentNames ?? []} /> : null}
        {/* A player chosen in a place leaves his other place: a screen reader is told. */}
        <Text className="hf-visually-hidden" role="status">
          {notice}
        </Text>
        <Card aria-labelledby="gegevens-kop">
          {cardHead(
            'gegevens-kop',
            'Gegevens',
            <>
              <Text appearance="meta" id={explanationId('bron')}>
                <Strong>Bron:</Strong> Schrijf de naam van wat je overtypt, zoals wedstrijdformulier of uitzending:
                nooit tekst van een verslag en geen hele tabellen van een site met statistieken.
              </Text>
              <Text appearance="meta" id={explanationId('status')}>
                <Strong>Status:</Strong> Klaar kan alleen als de regels geen fout vinden. Anders blijft de status bezig.
              </Text>
              <Text appearance="meta" id={explanationId('ruststand')}>
                <Strong>Ruststand:</Strong> Voor allebei de teams of voor geen van beide. De stand na de eerste helft
                van de reguliere speeltijd. Zonder ruststand volgt hij uit de doelpunten. Verander je hem, dan geldt
                jouw stand.
              </Text>
              <Text appearance="meta" id={explanationId('tegenstander')}>
                <Strong>Is de kant van de tegenstander ook af?</Strong> Dan telt alles van {choices.opponent} mee: elf
                spelers, de bank en wie scoorde.
              </Text>
            </>,
          )}
          <Form.Row>
            <Field error={errors.bron} hideOptional id="bron" label="Bron" required={false}>
              <Input
                aria-describedby={explanationId('bron')}
                autoComplete="off"
                defaultValue={current.bron}
                name="bron"
              />
            </Field>
            <Field error={errors.status} id="status" label="Status">
              <Select
                aria-describedby={explanationId('status')}
                defaultValue={current.status}
                name="status"
                width="natural"
              >
                {fixed(statusChoices)}
              </Select>
            </Field>
            <FieldGroup
              aria-describedby={explanationId('ruststand')}
              {...(halfTimeSourceText === undefined ? {} : { hint: halfTimeSourceText })}
              legend="Ruststand"
              separator="-"
            >
              {(choices.home ? sides : [...sides].reverse()).map((side) => (
                <Field
                  error={errors[halfTimeId(side)]}
                  hideOptional
                  id={halfTimeId(side)}
                  key={side}
                  label={club(side)}
                  required={false}
                >
                  <Input
                    autoComplete="off"
                    defaultValue={current.ruststand[side]}
                    inputMode="numeric"
                    name={halfTimeId(side)}
                    width="narrow"
                  />
                </Field>
              ))}
            </FieldGroup>
            <RadioGroup
              aria-describedby={explanationId('tegenstander')}
              error={errors.tegenstander}
              id="tegenstander"
              legend="Is de kant van de tegenstander ook af?"
              name="tegenstander"
              options={[
                { label: 'Nee', value: 'nee' },
                { label: 'Ja', value: 'ja' },
              ]}
              value={current.tegenstander}
            />
          </Form.Row>
        </Card>
        {cardOrder.map((kind) => {
          // The two teams side by side where there is room, ours first. The goals stay under
          // each other: a row of them has six fields.
          const pair = [ours[kind], theirs[kind]]

          return kind === 'doelpunt' || pair[1] === null ? (
            <Contents key={kind}>{pair}</Contents>
          ) : (
            <CardColumns key={kind} wide>
              {pair}
            </CardColumns>
          )
        })}
      </Form>
    </>
  )
}

/**
 * The state of the form of a record, shared by the three parts of the page: the list of errors
 * (`RecordErrorSummary`), the cards with the fields (`RecordFields`) and the save panel at its
 * end (`RecordSavePanel`). The page puts them in this provider, and the buttons in its toolbar
 * belong to the form by its `id` (the `form` attribute). The form is a plain POST that works
 * without JavaScript: the provider is a client component only to show what the server says.
 */
export function RecordFormProvider({
  action,
  children,
  choices,
  initial,
  title,
}: {
  action: (previous: RecordFormState, formData: FormData) => Promise<RecordFormState>
  children: ReactNode
  choices: RecordChoices
  initial: RecordFormState
  /** The title of the list of errors on the page as it opens. */
  title: string
}) {
  const [state, formAction, pending] = useActionState(action, initial)

  return (
    <RecordFormShell choices={choices} formAction={formAction} pending={pending} state={state} title={title}>
      {children}
    </RecordFormShell>
  )
}

/**
 * The same, for a screen that keeps the state of the form in a state of its own, such as the
 * screen that reads a pasted text: it has one action and one `useActionState`, so what the
 * server answers after a post without JavaScript reaches the form it belongs to. The shell
 * only shares what it is given.
 */
export function RecordFormShell({
  children,
  choices,
  formAction,
  pending,
  state,
  title,
}: {
  children: ReactNode
  choices: RecordChoices
  formAction: (formData: FormData) => void
  pending: boolean
  state: RecordFormState
  /** The title of the list of errors on the page as it opens. */
  title: string
}) {
  const [restored, setRestored] = useState(0)
  const [chosen, setChosen] = useState<{ state: RecordFormState; view: RecordView }>()
  // What the server answers (a save with errors, a row added or removed) shows the form again,
  // in the same render: the focus goes to a field or to the list of errors, and a part that is
  // not shown cannot take it.
  const view = chosen?.state === state ? chosen.view : 'formulier'
  const [baseline] = useState(state.values)
  const [live, setLive] = useState<{
    changed: ChangedRow | undefined
    for: RecordFormState
    notice: string
    values: RecordValues
  }>()
  // What the form said before the server answered is only good until the server answers.
  const current = live?.for === state ? live.values : state.values

  // What the server answers to a button is input that is not saved yet, such as a row that was
  // added or the line-up of the previous match, so the browser keeps it like typed input. The
  // note about input that was kept is about what was there when the page opened, so it does not
  // show for this.
  useEffect(() => {
    if (state.version > 0 && choices.matchId !== undefined) {
      saveDraft(choices.matchId, state.values, baseline)
    }
  }, [baseline, choices.matchId, state])

  // After a button the editor must land somewhere sensible. A save with errors goes to the list
  // of errors, and a row that is added or removed to the row that took its place. The page
  // as it opens keeps its errors in view without taking the focus.
  useEffect(() => {
    if (state.version === 0) {
      return
    }

    const target = state.focus ?? (Object.keys(state.errors).length > 0 ? summaryId : undefined)

    if (target !== undefined) {
      // The list of the kicks is gone when its last row was removed from a match without a
      // result of the series: the focus goes to the card that says where to fill it in.
      const found =
        document.getElementById(target) ??
        (target.startsWith('serie-') ? document.getElementById('serie-uitleg') : null)

      found?.focus()
    }
  }, [state])

  return (
    <RecordFormContext
      value={{
        baseline,
        changed: live?.for === state ? live.changed : undefined,
        choices,
        current,
        formAction,
        notice: live?.for === state ? live.notice : '',
        onChange: (form, target) => {
          // A player chosen in a place gives up the other place he held: he is in the record
          // once. The form says so before the server does, which does the same on a save.
          const chosen = target instanceof HTMLSelectElement ? /^speler-wij-(\d+)-keuze$/u.exec(target.name) : null

          let told = ''
          // The kind of a goal decides its assist (#2842): "Geen assist" for a penalty and an
          // own goal, and "Kies…" again for a normal goal that was one of those.
          const kindOfGoal =
            target instanceof HTMLSelectElement ? /^doelpunt-(wij|zij)-(\d+)-soort$/u.exec(target.name) : null
          let assist: undefined | { number: number; side: Side; value: string }

          if (kindOfGoal !== null && target instanceof HTMLSelectElement) {
            const side = kindOfGoal[1] as Side
            const number = Number(kindOfGoal[2])
            const before = current[side].doelpunt[number - 1]
            const field = form.elements.namedItem(rowFieldId('doelpunt', side, number, 'assist'))
            const value = hasNoAssist(target.value) ? noAssistChoice : hasNoAssist(before?.soort) ? '' : undefined

            if (value !== undefined) {
              assist = { number, side, value }

              if (field instanceof HTMLSelectElement && field.value !== value) {
                const team = side === 'wij' ? 'sc Heerenveen' : choices.opponent
                const state = value === '' ? 'Kies…' : 'Geen assist.'

                told = `Doelpunt ${number} van ${team}: Assist staat op ${state}`
              }
            }
          }

          if (chosen !== null) {
            const taken = clearTakenPlayers(readRecordValues(new FormData(form)), Number(chosen[1]))

            for (const number of taken) {
              const other = form.elements.namedItem(rowFieldId('speler', 'wij', number, 'keuze'))

              if (other instanceof HTMLSelectElement) {
                other.value = ''
              }
            }

            if (taken.length > 0 && target instanceof HTMLSelectElement) {
              const role = form.elements.namedItem(rowFieldId('speler', 'wij', Number(chosen[1]), 'rol'))
              const where =
                role instanceof HTMLSelectElement && role.value === 'bank' ? 'op de bank' : 'in de opstelling'
              const player = target.selectedOptions[0]?.text ?? 'De speler'

              told = `${player} staat nu ${where}. Zijn andere plaats in de gegevens is leeg gemaakt.`
            }
          }

          // Read after the places were emptied above.
          const values = readRecordValues(new FormData(form))
          const goal = assist === undefined ? undefined : values[assist.side].doelpunt[assist.number - 1]

          if (assist !== undefined && goal !== undefined) {
            goal.assist = assist.value
          }

          setLive({
            changed: target instanceof HTMLElement && 'name' in target ? changedRowOf(String(target.name)) : undefined,
            for: state,
            notice: told,
            values,
          })
        },
        pending,
        restore: (restoredValues) => {
          setLive({ changed: undefined, for: state, notice: '', values: restoredValues })
          setRestored((count) => count + 1)
        },
        restored,
        show: (next) => setChosen({ state, view: next }),
        // The headline of the errors is the one of the page as it opens, the plain one after.
        state,
        title: state.version === 0 ? title : 'Er is iets mis',
        view,
      }}
    >
      {children}
    </RecordFormContext>
  )
}

/**
 * The save panel at the end of the form: "Opslaan" in a card, and "Annuleren" in a cell of its
 * own under it. The page has the same buttons in its toolbar. The button belongs to the form of
 * the cards by its `id`, so it saves, with or without JavaScript.
 */
export function RecordSavePanel({ cancelHref }: { cancelHref: string }) {
  const { choices, pending } = useRecordForm()

  return (
    <>
      <Card aria-labelledby="opslaan-kop">
        <Heading id="opslaan-kop" level={2}>
          Opslaan
        </Heading>
        <Text appearance="meta">Staat {choices.showDelay} op de site.</Text>
        <Button disabled={pending} form={formId} icon="save" name="knop" type="submit" value="opslaan">
          Opslaan
        </Button>
      </Card>
      <Text>
        <Link href={cancelHref}>Annuleren</Link>
      </Text>
    </>
  )
}

const listTitles: Record<RowKind, string> = {
  doelpunt: 'Doelpunten',
  kaart: 'Kaarten',
  serie: 'Strafschoppenserie',
  speler: 'Opstelling en bank',
  strafschop: 'Gemiste strafschoppen',
  wissel: 'Wissels',
}

const emptyTexts: Record<RowKind, string> = {
  doelpunt: 'Geen doelpunten. Dat mag, ook bij een uitslag.',
  kaart: 'Geen kaarten.',
  serie: 'Geen schoten.',
  speler: 'Nog geen spelers.',
  strafschop: 'Geen gemiste strafschoppen.',
  wissel: 'Geen wissels.',
}

export function useRecordForm() {
  const context = use(RecordFormContext)

  if (context === undefined) {
    throw new Error('This part of the form of a record must be inside a RecordFormProvider.')
  }

  return context
}
