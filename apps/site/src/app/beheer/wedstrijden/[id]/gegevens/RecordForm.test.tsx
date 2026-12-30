// @vitest-environment jsdom
import { formationChoices } from '@fansite/shared/match-record'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { readDraftText, saveDraft } from '#src/beheer/record-draft'
import {
  emptyRow,
  emptySide,
  noFormation,
  type RecordFormState,
  type RecordSquadPlayer,
  type RecordValues,
  type Row,
} from '#src/beheer/record-fields'

import { RecordDraftNotice, RecordFields, RecordFormProvider } from './RecordForm'

afterEach(() => {
  // Vitest has no globals here, so Testing Library doesn't clean up by itself.
  cleanup()
  localStorage.clear()
})

const squad = [1, 2, 3, 4, 5].map((id) => ({ id, name: `Speler ${id}`, shirtNumber: id }))
const row = (keuze: string, rol = 'basis'): Row => ({ ...emptyRow('speler'), keuze, rol })

// Players 1 and 2 are in the line-up, player 3 and an empty place are on the bench.
const values: RecordValues = {
  bron: '',
  formatie: { wij: noFormation(), zij: noFormation() },
  ruststand: { wij: '', zij: '' },
  status: 'bezig',
  tegenstander: 'nee',
  wij: { ...emptySide(), speler: [row('1'), row('2'), row('3', 'bank'), row('', 'bank')] },
  zij: emptySide(),
}
const initial: RecordFormState = { errors: {}, values, version: 0, warnings: {} }

const show = (players: readonly RecordSquadPlayer[] = squad) =>
  render(
    <RecordFormProvider
      action={() => Promise.resolve(initial)}
      choices={{
        home: true,
        matchHref: '/beheer/wedstrijden/7',
        opponent: 'Testclub',
        series: null,
        showDelay: 'binnen vijf minuten',
        squad: players,
      }}
      initial={initial}
      title="Dit is nog niet af"
    >
      <RecordFields />
    </RecordFormProvider>,
  )

/** What a screen reader hears as the description of a field: every text it is described by. */
const describedBy = (field: Element | null) =>
  (field?.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')

const select = (id: string) => document.getElementById(id) as HTMLSelectElement
const optionsOf = (id: string) => [...select(id).options].map((option) => option.value)
const choose = (id: string, value: string) => fireEvent.change(select(id), { target: { value } })

describe('the assist of a penalty and an own goal in the form of a record (#2842)', () => {
  const goal = (fields: Row = {}): Row => ({ ...emptyRow('doelpunt'), minuut: '12', ...fields })
  const withGoals: RecordValues = {
    ...values,
    wij: { ...values.wij, doelpunt: [goal({ assist: 'wij-2', speler: 'wij-1' }), goal({ assist: 'wij-2' })] },
    zij: { ...emptySide(), doelpunt: [goal({ assist: 'onbekend', naam: 'Sibbing' })] },
  }
  const penalty: RecordValues = {
    ...withGoals,
    wij: { ...withGoals.wij, doelpunt: [goal({ assist: 'geen', soort: 'strafschop', speler: 'wij-1' })] },
  }
  const form = (start: RecordValues = withGoals, matchId?: number) => {
    const state: RecordFormState = { errors: {}, values: start, version: 0, warnings: {} }

    return (
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          ...(matchId === undefined ? {} : { matchId }),
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={state}
        title="Dit is nog niet af"
      >
        <RecordDraftNotice />
        <RecordFields />
      </RecordFormProvider>
    )
  }
  const assist = (side: 'wij' | 'zij', number: number) => `doelpunt-${side}-${number}-assist`
  const kind = (side: 'wij' | 'zij', number: number) => `doelpunt-${side}-${number}-soort`
  const said = () => screen.getAllByRole('status').map((status) => status.textContent)

  it.each(['strafschop', 'eigen'])('leaves "Geen assist" as the only choice with the kind %s', (soort) => {
    render(form())
    select(kind('wij', 1)).focus()

    choose(kind('wij', 1), soort)

    expect(select(assist('wij', 1)).value).toBe('geen')
    expect(optionsOf(assist('wij', 1))).toEqual(['geen'])
    expect(said()).toContain('Doelpunt 1 van sc Heerenveen: Assist staat op Geen assist.')
    expect(document.activeElement).toBe(select(kind('wij', 1)))
    // The other goal is as it was.
    expect(select(assist('wij', 2)).value).toBe('wij-2')
  })

  it('goes back to "Kies…" with every choice for a normal goal, without the player of before', () => {
    render(form())
    const before = optionsOf(assist('wij', 1))

    choose(kind('wij', 1), 'strafschop')
    choose(kind('wij', 1), 'gewoon')

    expect(select(assist('wij', 1)).value).toBe('')
    expect(optionsOf(assist('wij', 1))).toEqual(before)
    expect(said()).toContain('Doelpunt 1 van sc Heerenveen: Assist staat op Kies…')
  })

  it('names the team of the opponent, and says nothing when the assist stays as it is', () => {
    render(form())

    choose(kind('zij', 1), 'eigen')

    expect(said()).toContain('Doelpunt 1 van Testclub: Assist staat op Geen assist.')

    choose(kind('zij', 1), 'strafschop')

    expect(said().join(' ')).not.toContain('Assist staat op')
    expect(select(assist('zij', 1)).value).toBe('geen')
  })

  it('shows "Geen assist" as the only choice of a saved penalty, and all choices of a normal goal', () => {
    render(form(penalty))

    expect(optionsOf(assist('wij', 1))).toEqual(['geen'])
    expect(optionsOf(assist('zij', 1)).length).toBeGreaterThan(1)
  })

  it('shows "Geen assist" after Herstel of input that was kept with another assist', () => {
    const kept = { ...withGoals, wij: { ...withGoals.wij, doelpunt: [goal({ assist: 'wij-2', soort: 'eigen' })] } }

    saveDraft(7, kept, withGoals)
    render(form(withGoals, 7))

    fireEvent.click(screen.getByRole('button', { name: 'Herstel' }))

    expect(select(assist('wij', 1)).value).toBe('geen')
    expect(optionsOf(assist('wij', 1))).toEqual(['geen'])
  })

  it('keeps every choice without JavaScript', () => {
    const page = new DOMParser().parseFromString(renderToStaticMarkup(form(penalty)), 'text/html')
    const options = [...page.querySelectorAll<HTMLOptionElement>(`#${assist('wij', 1)} option`)]

    expect(options.map((option) => option.value)).toEqual(expect.arrayContaining(['', 'geen', 'onbekend', 'wij-1']))
  })

  it('explains it at Doelpunten of both teams', () => {
    render(form())

    expect(document.body.textContent?.match(/is de assist altijd "Geen assist"/gu)).toHaveLength(2)
  })
})

describe('the names of the opponent in the form of a record (#1542)', () => {
  const withNames = (opponentNames?: string[]) => {
    const own: RecordValues = {
      ...values,
      zij: { ...emptySide(), speler: [{ ...emptyRow('speler'), naam: 'Een Eigen Naam' }] },
    }
    const state: RecordFormState = { errors: {}, values: own, version: 0, warnings: {} }

    return render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          opponentNames,
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={state}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
  }

  it('offers the names of the club to the name of a player of the opponent, and not to ours', () => {
    withNames(['Jan Jansen', 'Piet Bakker'])

    const field = document.querySelector<HTMLInputElement>('input[name="speler-zij-1-naam"]')

    expect(field?.getAttribute('list')).toBe('namen-tegenstander')
    expect(field?.value).toBe('Een Eigen Naam')
    expect(
      [...document.querySelectorAll('datalist#namen-tegenstander option')].map((option) =>
        option.getAttribute('value'),
      ),
    ).toEqual(['Jan Jansen', 'Piet Bakker'])
    expect(describedBy(field)).toContain('Begin te typen voor een naam van Testclub')
    expect(describedBy(field)).toContain('Dat geldt ook voor de naam bij een doelpunt van deze club.')
    expect(document.querySelector('input[name="speler-wij-1-rugnummer"]')?.hasAttribute('list')).toBe(false)
  })

  it('keeps the browser from correcting the name of a player, and from touching a shirt number', () => {
    withNames(undefined)

    const name = document.querySelector('input[name="speler-zij-1-naam"]')
    const number = document.querySelector('input[name="speler-wij-1-rugnummer"]')

    expect(name?.getAttribute('autocorrect')).toBe('off')
    expect(name?.getAttribute('spellcheck')).toBe('false')
    expect(name?.closest('form')?.getAttribute('autocomplete')).toBe('off')
    expect(number?.hasAttribute('autocorrect')).toBe(false)
    expect(number?.hasAttribute('spellcheck')).toBe(false)
  })

  it('keeps the browser from correcting our names and "Andere naam" of a goal, and not a minute', () => {
    const own: RecordValues = {
      ...values,
      wij: {
        ...values.wij,
        doelpunt: [emptyRow('doelpunt')],
        speler: [{ ...emptyRow('speler'), keuze: 'andere', naam: 'Iemand Anders' }],
      },
    }

    render(
      <RecordFormProvider
        action={() => Promise.resolve({ ...initial, values: own })}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={{ ...initial, values: own }}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    for (const name of ['speler-wij-1-naam', 'doelpunt-wij-1-naam']) {
      const field = document.querySelector(`input[name="${name}"]`)

      expect(field?.getAttribute('autocorrect')).toBe('off')
      expect(field?.getAttribute('spellcheck')).toBe('false')
    }

    const minute = document.querySelector('input[name="doelpunt-wij-1-minuut"]')

    expect(minute).not.toBeNull()
    expect(minute?.hasAttribute('autocorrect')).toBe(false)
    expect(minute?.hasAttribute('spellcheck')).toBe(false)
  })

  it('has a plain field when there are no names', () => {
    withNames(undefined)

    expect(document.querySelector('datalist')).toBeNull()
    expect(document.querySelector('input[name="speler-zij-1-naam"]')?.hasAttribute('list')).toBe(false)
  })
})

describe('the score at half-time in the form of a record', () => {
  const input = (label: string) => screen.getByRole('textbox', { name: new RegExp(`^${label}`) }) as HTMLInputElement

  it('has a field with a label for each team, home first, and the stored score in them', () => {
    const stored: RecordFormState = { ...initial, values: { ...values, ruststand: { wij: '2', zij: '1' } } }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(stored)}
        choices={{
          home: false,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={stored}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    const fields = [...document.querySelectorAll('input[name^="ruststand-"]')] as HTMLInputElement[]

    expect(fields.map((field) => field.name)).toEqual(['ruststand-zij', 'ruststand-wij'])
    expect(input('Testclub').value).toBe('1')
    expect(input('sc Heerenveen').value).toBe('2')
    expect(screen.getByRole('group', { name: /Ruststand/ })).toBeTruthy()
  })

  it('shows the error of a team at its own field', () => {
    const wrong: RecordFormState = {
      ...initial,
      errors: { 'ruststand-wij': 'Ruststand van sc Heerenveen: hoger dan de eindstand (2).' },
    }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(wrong)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={wrong}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    expect(input('sc Heerenveen').getAttribute('aria-invalid')).toBe('true')
    expect(input('Testclub').getAttribute('aria-invalid')).not.toBe('true')
  })
})

describe('the buttons that move a player in the form of a record', () => {
  const valueOf = (value: string) => document.querySelector(`button[value="${value}"]`)

  it('gives every player but the first a button up and every player but the last a button down, with his name', () => {
    show()

    expect(valueOf('speler-wij-omhoog-1')).toBeNull()
    expect(valueOf('speler-wij-omlaag-4')).toBeNull()
    expect(valueOf('speler-wij-omhoog-2')?.getAttribute('aria-label')).toBe('Speler 2 omhoog')
    expect(valueOf('speler-wij-omlaag-1')?.getAttribute('aria-label')).toBe('Speler 1 omlaag')
    expect(valueOf('speler-wij-omlaag-1')?.getAttribute('type')).toBe('submit')
    expect(valueOf('speler-wij-omlaag-1')?.getAttribute('id')).toBe('speler-wij-omlaag-1-knop')
  })

  it('gives no such buttons to the rows of a list where the order does not matter', () => {
    show()

    expect(document.querySelector('button[value^="wissel-"][value*="omhoog"]')).toBeNull()
    expect(document.querySelector('button[value*="doelpunt"][value*="omlaag"]')).toBeNull()
  })

  it('says where a player stands after he moved, in the notice of his team', () => {
    const moved: RecordFormState = {
      ...initial,
      moved: { side: 'wij', text: 'Speler 3 staat nu op plaats 2.' },
      version: 1,
    }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={moved}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    const notices = [...document.querySelectorAll('[role="status"]')].map((notice) => notice.textContent)

    expect(notices.filter((text) => text === 'Speler 3 staat nu op plaats 2.')).toHaveLength(1)
  })
})

describe('the places of the line-up and the bench in the form of a record', () => {
  it('gives the places of the bench the players who are not in the line-up', () => {
    show()

    expect(optionsOf('speler-wij-3-keuze')).toEqual(['', '3', '4', '5', 'andere'])
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '4', '5', 'andere'])
  })

  it('changes the list of the bench with the line-up: who comes into it leaves the list, who leaves it comes in', () => {
    show()
    choose('speler-wij-1-keuze', '4')

    // Player 4 is in the line-up now, and player 1 is not.
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '1', '5', 'andere'])
    expect(optionsOf('speler-wij-3-keuze')).toEqual(['', '1', '3', '5', 'andere'])
  })

  it('empties the place on the bench of a player who is chosen for the line-up, so no place keeps him twice', () => {
    show()
    choose('speler-wij-1-keuze', '3')

    expect(select('speler-wij-1-keuze').value).toBe('3')
    expect(select('speler-wij-3-keuze').value).toBe('')
    // A screen reader is told what the form did by itself.
    expect(document.querySelector('[role="status"]')?.textContent).toBe(
      '3 Speler 3 staat nu in de opstelling. Zijn andere plaats in de gegevens is leeg gemaakt.',
    )
    // The bench has him no more, the line-up has him once, and player 1 is free again.
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '1', '4', '5', 'andere'])
    expect(optionsOf('speler-wij-2-keuze')).toEqual(['', '1', '2', '4', '5', 'andere'])
  })

  it('says nothing when a choice takes nobody from another place', () => {
    show()
    choose('speler-wij-4-keuze', '5')

    expect(document.querySelector('[role="status"]')?.textContent).toBe('')
  })

  it('does not offer a player of the bench in two places of the bench', () => {
    show()
    choose('speler-wij-4-keuze', '5')

    expect(optionsOf('speler-wij-3-keuze')).toEqual(['', '3', '4', 'andere'])
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '4', '5', 'andere'])
  })

  it('lets a place of the line-up be changed to the bench, and the list follows the role', () => {
    show()
    choose('speler-wij-2-rol', 'bank')

    // Player 2 is now on the bench: the line-up has only player 1, the places of the line-up
    // can take him, and the bench lists only players who are not in the line-up.
    expect(optionsOf('speler-wij-2-keuze')).toEqual(['', '2', '4', '5', 'andere'])
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '4', '5', 'andere'])
  })
})

describe('a player who left the squad in the form of a record (#1997)', () => {
  // Player 2 is in the line-up and player 4 is free; both left the squad.
  const left = squad.map((player) => ({ ...player, inSquad: player.id !== 2 && player.id !== 4 }))

  it('keeps him in the list of the row that has him, and offers him nowhere else', () => {
    show(left)

    expect(optionsOf('speler-wij-2-keuze')).toEqual(['', '2', '3', '5', 'andere'])
    expect(optionsOf('speler-wij-4-keuze')).toEqual(['', '5', 'andere'])
  })

  it('says above the line-up that he is under Andere speler, with his name', () => {
    show(left)

    expect(document.body.textContent).toContain(
      'Kies een speler uit de selectie, of Andere speler als hij er niet in staat of de selectie heeft verlaten, en typ dan zijn naam.',
    )
  })
})

describe('the formation in the form of a record', () => {
  const withFormation = (
    wij: { eigen: string; keuze: string },
    errors: RecordFormState['errors'] = {},
  ): RecordFormState => ({ ...initial, errors, values: { ...values, formatie: { wij, zij: noFormation() } } })
  const showWith = (state: RecordFormState) =>
    render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={state}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
  const ownField = (side: string) =>
    document.getElementById(`formatie-${side}-eigen`)?.closest('.hf-field') as HTMLElement

  it('has a list for each team with no formation, the usual ones and Anders, with a label', () => {
    showWith(initial)

    for (const side of ['wij', 'zij']) {
      expect(optionsOf(`formatie-${side}`)).toEqual(['', ...formationChoices, 'anders'])
      expect(select(`formatie-${side}`).name).toBe(`formatie-${side}`)
    }

    expect(document.querySelector('label[for="formatie-wij"]')?.textContent).toBe('Formatie van sc Heerenveen')
    expect(document.querySelector('label[for="formatie-zij"]')?.textContent).toBe('Formatie van Testclub')
    expect(select('formatie-wij').value).toBe('')
  })

  it('shows the formation that was chosen, and the formation of his own in Anders with its text', () => {
    showWith(withFormation({ eigen: '', keuze: '4-3-3' }))
    expect(select('formatie-wij').value).toBe('4-3-3')
    cleanup()

    showWith(withFormation({ eigen: '4-1-2-1-2', keuze: 'anders' }))
    expect(select('formatie-wij').value).toBe('anders')
    expect((document.getElementById('formatie-wij-eigen') as HTMLInputElement).value).toBe('4-1-2-1-2')
  })

  it('has a field for a formation of his own, with a label, an explanation and a name of its own', () => {
    showWith(initial)

    const input = document.getElementById('formatie-wij-eigen') as HTMLInputElement

    expect(input.name).toBe('formatie-wij-eigen')
    expect(document.querySelector('label[for="formatie-wij-eigen"]')?.textContent).toBe(
      'Eigen formatie van sc Heerenveen',
    )
    expect(input.getAttribute('aria-describedby')).toBe('formatie-wij-eigen-hint')
    expect(document.getElementById('formatie-wij-eigen-hint')?.textContent).toContain('zoals 4-1-2-1-2')
    expect(document.getElementById('formatie-wij-eigen-hint')?.textContent).toContain('Samen zijn het er tien')
  })

  it('shows the field of his own with the choice Anders only, and keeps the text when he changes his mind', () => {
    showWith(initial)

    expect(ownField('wij').hidden).toBe(true)
    choose('formatie-wij', 'anders')
    expect(ownField('wij').hidden).toBe(false)
    choose('formatie-wij', '4-3-3')
    expect(ownField('wij').hidden).toBe(true)
    expect(ownField('zij').hidden).toBe(true)
  })

  it('shows the field of his own before the page is live, so a page without JavaScript can use it', () => {
    const html = renderToStaticMarkup(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={initial}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
    const field = /<div class="hf-field"[^>]*>(?:(?!<div class="hf-field").)*?id="formatie-wij-eigen"/su.exec(html)?.[0]

    expect(field).toBeDefined()
    expect(field).not.toContain('hidden')
  })

  it('gives each of the two fields its own error, tied to the field and in words', () => {
    showWith(
      withFormation(
        { eigen: '4-3-4', keuze: 'anders' },
        {
          'formatie-wij': 'Formatie van sc Heerenveen: Kies een formatie uit de lijst, Anders, of niets.',
          'formatie-wij-eigen': 'Formatie van sc Heerenveen: De getallen van de formatie tellen op tot 11.',
        },
      ),
    )

    expect(document.getElementById('formatie-wij-error')?.textContent).toContain('Kies een formatie uit de lijst')
    expect(document.getElementById('formatie-wij-eigen-error')?.textContent).toContain('tellen op tot 11')
    expect(document.getElementById('formatie-wij-eigen')?.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById('formatie-wij-eigen')?.getAttribute('aria-describedby')).toBe(
      'formatie-wij-eigen-hint formatie-wij-eigen-error',
    )
  })

  it('puts the formation in the card of the line-up of its team, above the table', () => {
    showWith(initial)

    const card = document.getElementById('formatie-wij')?.closest('section')

    expect(card?.getAttribute('aria-labelledby')).toBe('speler-wij')
    expect(card?.querySelector('table')).not.toBeNull()
    expect(card?.querySelector('#formatie-wij')?.compareDocumentPosition(card.querySelector('table')!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })
})

describe('the list Erin of a substitution in the form of a record', () => {
  const named = (naam: string, rol: string): Row => ({ ...emptyRow('speler'), naam, rol })
  const substitution = (): Row => emptyRow('wissel')
  // Ours: players 1 and 2 in the line-up and player 3 on the bench. Theirs: typed names, two in
  // the line-up and two on the bench. Each team has one substitution to fill in.
  const withSubstitutions: RecordFormState = {
    ...initial,
    values: {
      ...values,
      wij: { ...values.wij, speler: [row('1'), row('2'), row('3', 'bank')], wissel: [substitution()] },
      zij: {
        ...emptySide(),
        speler: [
          named('Aanvaller', 'basis'),
          named('Keeper', 'aanvoerder'),
          named('Invaller', 'bank'),
          named('Reserve', 'bank'),
        ],
        wissel: [substitution()],
      },
    },
  }
  const props = {
    choices: {
      home: true,
      matchHref: '/beheer/wedstrijden/7',
      opponent: 'Testclub',
      series: null,
      showDelay: 'binnen vijf minuten',
      squad,
    },
    title: 'Dit is nog niet af',
  }
  const showWith = (state: RecordFormState) =>
    render(
      <RecordFormProvider action={() => Promise.resolve(state)} initial={state} {...props}>
        <RecordFields />
      </RecordFormProvider>,
    )
  const labelsOf = (id: string) => [...select(id).options].map((option) => option.text)
  const withoutBench = (state: RecordFormState): RecordFormState => ({
    ...state,
    values: {
      ...state.values,
      wij: { ...state.values.wij, speler: [row('1'), row('2'), row('', 'bank')] },
      zij: { ...state.values.zij, speler: [named('Aanvaller', 'basis'), named('', 'bank')] },
    },
  })

  it('lists the players with the role Bank of each team, ours by the squad and theirs by the typed name', () => {
    showWith(withSubstitutions)

    expect(labelsOf('wissel-wij-1-erin')).toEqual(['Kies een speler', '3 Speler 3'])
    expect(labelsOf('wissel-zij-1-erin')).toEqual(['Kies een speler', 'Invaller', 'Reserve'])
    expect(optionsOf('wissel-zij-1-erin')).toEqual(['', '3', '4'])
  })

  it('lists them without JavaScript too, as the server makes the page', () => {
    const html = renderToStaticMarkup(
      <RecordFormProvider action={() => Promise.resolve(withSubstitutions)} initial={withSubstitutions} {...props}>
        <RecordFields />
      </RecordFormProvider>,
    )
    const optionsIn = (id: string) =>
      [
        ...(new RegExp(`<select[^>]*id="${id}"[^>]*>(.*?)</select>`, 's').exec(html)?.[1] ?? '').matchAll(
          /<option value="([^"]*)"/g,
        ),
      ].map(([, value]) => value)

    expect(optionsIn('wissel-wij-1-erin')).toEqual(['', '3'])
    expect(optionsIn('wissel-zij-1-erin')).toEqual(['', '3', '4'])
    expect(html).not.toContain('de lijst Erin is leeg')
  })

  it('fills the list as the bench is filled in, for each team, before anything is saved', () => {
    showWith(withoutBench(withSubstitutions))
    expect(labelsOf('wissel-wij-1-erin')).toEqual(['Niemand op de bank'])
    expect(labelsOf('wissel-zij-1-erin')).toEqual(['Niemand op de bank'])

    choose('speler-wij-3-keuze', '4')
    fireEvent.change(document.getElementById('speler-zij-2-naam') as HTMLInputElement, {
      target: { value: 'Invaller' },
    })

    expect(labelsOf('wissel-wij-1-erin')).toEqual(['Kies een speler', '4 Speler 4'])
    expect(labelsOf('wissel-zij-1-erin')).toEqual(['Kies een speler', 'Invaller'])
  })

  it('follows a role that changes to Bank, and leaves the line-up out', () => {
    showWith(withoutBench(withSubstitutions))
    choose('speler-wij-2-rol', 'bank')
    choose('speler-zij-1-rol', 'bank')

    expect(labelsOf('wissel-wij-1-erin')).toEqual(['Kies een speler', '2 Speler 2'])
    expect(labelsOf('wissel-zij-1-erin')).toEqual(['Kies een speler', 'Aanvaller'])
  })

  it('says why the list is empty when nobody is on the bench, with a link to the places of the bench', () => {
    showWith(withoutBench(withSubstitutions))

    for (const [side, club] of [
      ['wij', 'sc Heerenveen'],
      ['zij', 'Testclub'],
    ] as const) {
      const card = document.getElementById(`wissel-${side}`)?.closest('.hf-card') as HTMLElement
      const link = card.querySelector('a[href]') as HTMLAnchorElement

      expect(card.textContent).toContain(`Bij ${club} staat niemand met de rol Bank, dus de lijst Erin is leeg.`)
      expect(link.getAttribute('href')).toBe(`#speler-${side}`)
      expect(document.getElementById(`speler-${side}`)?.tabIndex).toBe(-1)
    }
  })

  it('says it without JavaScript too, and says nothing when there is a bench or no substitution', () => {
    const html = (state: RecordFormState) =>
      renderToStaticMarkup(
        <RecordFormProvider action={() => Promise.resolve(state)} initial={state} {...props}>
          <RecordFields />
        </RecordFormProvider>,
      )

    expect(html(withoutBench(withSubstitutions))).toContain('Bij Testclub staat niemand met de rol Bank')
    expect(html(withSubstitutions)).not.toContain('staat niemand met de rol Bank')
    expect(html(withoutBench(initial))).not.toContain('staat niemand met de rol Bank')
  })

  it('keeps the rules of the bench: the line-up is not on it, and a player stays on it once', () => {
    showWith(withSubstitutions)
    choose('speler-wij-1-keuze', '3')

    // Player 3 is in the line-up now, and his place on the bench is empty.
    expect(labelsOf('wissel-wij-1-erin')).toEqual(['Niemand op de bank'])
  })
})

describe('the shoot-out in the form of a record', () => {
  const kick = (fields: Row): Row => ({ ...emptyRow('serie'), ...fields })
  const withSeries = (
    series: null | { against: number; for: number },
    overrides: Partial<RecordValues> = {},
    errors: RecordFormState['errors'] = {},
  ) => {
    const state: RecordFormState = { errors, values: { ...values, ...overrides }, version: 0, warnings: {} }

    return render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={state}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
  }
  const headings = () => [...document.querySelectorAll('h2')].map((heading) => heading.textContent)

  it('has a list for each team under the missed penalties when the match has a result of the series', () => {
    withSeries({ against: 3, for: 4 })

    expect(headings().filter((heading) => heading?.startsWith('Strafschoppenserie'))).toEqual([
      'Strafschoppenserie sc Heerenveen',
      'Strafschoppenserie Testclub',
    ])
    // The kicks of both teams stand after the missed penalties of both.
    expect(headings().indexOf('Strafschoppenserie sc Heerenveen')).toBe(
      headings().indexOf('Gemiste strafschoppen Testclub') + 1,
    )
    expect(document.body.textContent).toContain('moet de uitslag van de serie geven: 4–3')
    expect(document.querySelector('button[value="serie-wij-toevoegen"]')?.textContent).toContain('Schot toevoegen')
    expect(document.querySelector('button[value="serie-zij-toevoegen"]')).not.toBeNull()
  })

  it('says where to fill in the result when the match has none, instead of a list', () => {
    withSeries(null)

    expect(headings().filter((heading) => heading?.startsWith('Strafschoppenserie'))).toEqual(['Strafschoppenserie'])
    expect(document.querySelector('button[value="serie-wij-toevoegen"]')).toBeNull()
    expect(document.body.textContent).toContain('Deze wedstrijd heeft geen uitslag van een strafschoppenserie.')
    expect(document.querySelector('a[href="/beheer/wedstrijden/7"]')?.textContent).toBe(
      'Vul die uitslag in bij de wedstrijd',
    )
  })

  it('keeps the list when the record holds kicks and the match has no result, so they can be taken away', () => {
    withSeries(null, { wij: { ...values.wij, serie: [kick({ speler: '1', uitkomst: 'raak' })] } })

    expect(document.querySelector('button[value="serie-wij-weghalen-1"]')).not.toBeNull()
    expect(document.body.textContent).not.toContain('Deze wedstrijd heeft geen uitslag')
  })

  it('offers the players of the record for sc Heerenveen, and an unknown player for a side that is not complete', () => {
    withSeries(
      { against: 3, for: 4 },
      {
        wij: { ...values.wij, serie: [kick({ speler: '2', uitkomst: 'naast' })] },
        zij: { ...emptySide(), serie: [kick({ uitkomst: 'raak' })] },
      },
    )

    expect(optionsOf('serie-wij-1-speler')).toEqual(['', '1', '2', '3'])
    expect(select('serie-wij-1-speler').value).toBe('2')
    expect([...select('serie-wij-1-speler').options].map((option) => option.text)[0]).toBe('Kies een speler')
    expect([...select('serie-zij-1-speler').options].map((option) => option.text)).toEqual(['Onbekende speler'])
    expect([...select('serie-wij-1-uitkomst').options].map((option) => option.text)).toEqual([
      'Kies de uitkomst',
      'Raak',
      'Naast',
      'Gestopt',
    ])
    expect(select('serie-wij-1-uitkomst').value).toBe('naast')
  })

  it('wants a player for the opponent when his side is complete', () => {
    withSeries({ against: 3, for: 4 }, { tegenstander: 'ja', zij: { ...emptySide(), serie: [kick({})] } })

    expect([...select('serie-zij-1-speler').options].map((option) => option.text)[0]).toBe('Kies een speler')
  })

  it('puts the focus on the card that explains, when the last kick of a match without a result is removed', () => {
    const state: RecordFormState = { errors: {}, focus: 'serie-wij', values, version: 1, warnings: {} }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={state}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    expect(document.activeElement?.id).toBe('serie-uitleg')
  })

  it('shows the errors of the rules at the row and at the list', () => {
    withSeries(
      { against: 3, for: 4 },
      { wij: { ...values.wij, serie: [kick({ speler: '1', uitkomst: 'raak' })] } },
      {
        'serie-wij': 'De schoten van sc Heerenveen geven 1 raak en de uitslag van de serie is 4–3.',
        'serie-wij-1-speler': 'Schot 1 van sc Heerenveen: Speler 1 schiet twee keer in de strafschoppenserie.',
      },
    )

    expect(document.getElementById('serie-wij')?.closest('.hf-card')?.textContent).toContain('geven 1 raak')
    expect(document.getElementById('serie-wij-1-speler-error')?.textContent ?? document.body.textContent).toContain(
      'schiet twee keer',
    )
  })
})

describe('the field Rugnummer in the form of a record (#1996)', () => {
  // Player 6 is in the squad without a number, as in an old season.
  const withoutNumber = [...squad, { id: 6, name: 'Speler 6', shirtNumber: null }]
  // A player of the squad with a number, Andere speler, a player without a number and an
  // empty row.
  const rows: RecordValues = {
    ...values,
    wij: {
      ...emptySide(),
      speler: [
        { ...row('1'), rugnummer: '7' },
        { ...row('andere'), naam: 'Iemand Anders', rugnummer: '12' },
        row('6'),
        row('', 'bank'),
      ],
    },
    zij: { ...emptySide(), speler: [{ ...emptyRow('speler'), naam: 'Tegenstander Een', rol: 'basis' }] },
  }
  const state: RecordFormState = { errors: {}, values: rows, version: 0, warnings: {} }
  const form = (
    <RecordFormProvider
      action={() => Promise.resolve(state)}
      choices={{
        home: true,
        matchHref: '/beheer/wedstrijden/7',
        opponent: 'Testclub',
        series: null,
        showDelay: 'binnen vijf minuten',
        squad: withoutNumber,
      }}
      initial={state}
      title="Dit is nog niet af"
    >
      <RecordFields />
    </RecordFormProvider>
  )
  /** Whether the field is shown. A hidden field is in a hidden and disabled group: not sent. */
  const shown = (id: string) => {
    const group = document.getElementById(id)?.closest('fieldset')

    expect(group?.disabled).toBe(group?.hidden)

    return group?.hidden === false
  }

  it('has no field for a player of the squad with a number, whose list Speler shows the number', () => {
    render(form)

    expect(shown('speler-wij-1-rugnummer')).toBe(false)
    expect(select('speler-wij-1-keuze').selectedOptions[0]?.text).toBe('1 Speler 1')
    // A screen reader meets the field of the opponent's first row only.
    expect(
      screen
        .queryAllByRole('textbox', { name: 'Nr. (rugnummer), speler 1' })
        .map((field) => field.getAttribute('name')),
    ).toEqual(['speler-zij-1-rugnummer'])
  })

  it('shows short names, and a screen reader hears the whole word after each (#2227)', () => {
    render(form)

    const label = (id: string) => document.querySelector(`label[for="${id}"]`)!
    // The visible name starts the accessible name (WCAG 2.5.3).
    expect(label('speler-wij-2-rugnummer').firstChild?.textContent).toBe('Nr.')
    expect(label('speler-wij-2-naam').firstChild?.textContent).toBe('Naam')
    expect(screen.getByRole('textbox', { name: 'Nr. (rugnummer), speler 2' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Naam van de andere speler, speler 2' })).toBeTruthy()
  })

  it('goes with Tab from the list to the number, the name and the role, under one row (#2227)', () => {
    render(form)

    const row = document.getElementById('speler-wij-2-rol')!.closest('tr')!
    const fields = [...row.querySelectorAll('select, input')].map((field) => field.getAttribute('name'))

    expect(fields).toEqual(['speler-wij-2-keuze', 'speler-wij-2-rugnummer', 'speler-wij-2-naam', 'speler-wij-2-rol'])
    const second = row.querySelector('.hf-input-table-shared-line')!
    expect(second.querySelectorAll('input')).toHaveLength(2)
    // The opponent has its number beside its name, without a second line.
    expect(
      document.getElementById('speler-zij-1-rol')!.closest('tr')!.querySelector('.hf-input-table-shared-line'),
    ).toBeNull()
  })

  it('puts Erin and Eruit of a substitution on a second line, after the minute in Tab order (#2227)', () => {
    const one: RecordValues = { ...rows, wij: { ...rows.wij, wissel: [emptyRow('wissel')] } }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad: withoutNumber,
        }}
        initial={{ ...state, values: one }}
        title="Titel"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

    const row = document.getElementById('wissel-wij-1-erin')!.closest('tr')!

    expect([...row.querySelectorAll('select, input')].map((field) => field.getAttribute('name'))).toEqual([
      'wissel-wij-1-minuut',
      'wissel-wij-1-extra',
      'wissel-wij-1-erin',
      'wissel-wij-1-eruit',
    ])
    expect(row.querySelector('.hf-input-table-shared-line')!.querySelectorAll('select')).toHaveLength(2)
  })

  it('has the field for Andere speler and for a player without a number, with what was typed', () => {
    render(form)

    expect(shown('speler-wij-2-rugnummer')).toBe(true)
    expect((document.getElementById('speler-wij-2-rugnummer') as HTMLInputElement).value).toBe('12')
    expect(shown('speler-wij-3-rugnummer')).toBe(true)
  })

  it('has no field in a row without a player, and shows it as soon as one is chosen who needs it', () => {
    render(form)

    expect(shown('speler-wij-4-rugnummer')).toBe(false)
    choose('speler-wij-4-keuze', 'andere')
    expect(shown('speler-wij-4-rugnummer')).toBe(true)
    choose('speler-wij-4-keuze', '5')
    expect(shown('speler-wij-4-rugnummer')).toBe(false)
    choose('speler-wij-4-keuze', '')
    expect(shown('speler-wij-4-rugnummer')).toBe(false)
  })

  it('keeps the field in every row of the opponent', () => {
    render(form)

    expect(shown('speler-zij-1-rugnummer')).toBe(true)
  })

  it('leaves the field out before the page is live too, so a page without JavaScript sends no number', () => {
    const html = renderToStaticMarkup(form)
    const group = (id: string) => new RegExp(`<fieldset[^>]*>(?:(?!</fieldset>).)*id="${id}"`, 'su').exec(html)?.[0]

    expect(group('speler-wij-1-rugnummer')).toMatch(/^<fieldset[^>]* disabled="" hidden=""/u)
    expect(group('speler-wij-2-rugnummer')).not.toContain('hidden=""')
    expect(group('speler-zij-1-rugnummer')).not.toContain('hidden=""')
  })

  it('says above the line-up who gets the number of the squad and where the field is', () => {
    render(form)

    expect(document.body.textContent).toContain(
      'Een speler uit de selectie krijgt het rugnummer van de selectie. Het veld Nr. staat alleen bij Andere speler en bij een speler zonder nummer, en mag leeg blijven.',
    )
    expect(document.body.textContent).not.toContain('Laat het rugnummer leeg')
  })
})

describe('the choices of the substitutions and the roles in the form of a record', () => {
  const card = (soort: string, minuut: string, speler: string): Row => ({ ...emptyRow('kaart'), minuut, soort, speler })
  const moment = (minuut: string, fields: Row = {}): Row => ({ ...emptyRow('wissel'), minuut, ...fields })
  const stateOf = (wij: Partial<RecordValues['wij']>, speler = values.wij.speler): RecordFormState => ({
    ...initial,
    values: { ...values, wij: { ...values.wij, speler, ...wij } },
  })
  const choices = {
    home: true,
    matchHref: '/beheer/wedstrijden/7',
    opponent: 'Testclub',
    series: null,
    showDelay: 'binnen vijf minuten',
    squad,
  }
  const showState = (state: RecordFormState) =>
    render(
      <RecordFormProvider action={() => Promise.resolve(state)} choices={choices} initial={state} title="Titel">
        <RecordFields />
      </RecordFormProvider>,
    )
  const labelsOf = (id: string) => [...select(id).options].map((option) => option.text)

  it('has Erin before Eruit in the table of the substitutions', () => {
    showState(stateOf({ wissel: [moment('60')] }))

    expect(
      select('wissel-wij-1-erin').compareDocumentPosition(select('wissel-wij-1-eruit')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('lists in Eruit only who is on the pitch at that moment: a substitution and a red card change it', () => {
    const speler = [row('1'), row('2'), row('3'), row('4', 'bank')]

    showState(
      stateOf(
        {
          kaart: [card('rood', '20', '2')],
          wissel: [moment('30', { erin: '4', eruit: '1' }), moment('60')],
        },
        speler,
      ),
    )

    expect(optionsOf('wissel-wij-1-eruit')).toEqual(['', '1', '3'])
    expect(optionsOf('wissel-wij-2-eruit')).toEqual(['', '3', '4'])
  })

  it('lists in Erin only who is on the bench and comes on nowhere else and was not sent off by then', () => {
    const speler = [row('1'), row('2'), row('3', 'bank'), row('4', 'bank'), row('5', 'bank')]

    showState(
      stateOf(
        {
          kaart: [card('rood', '20', '5')],
          wissel: [moment('30', { erin: '3', eruit: '1' }), moment('60'), moment('10')],
        },
        speler,
      ),
    )

    // 3 comes on in row 1, and 5 was sent off at 20: row 2 offers 4 only.
    // At 10 the card is later.
    expect(optionsOf('wissel-wij-2-erin')).toEqual(['', '4'])
    expect(optionsOf('wissel-wij-3-erin')).toEqual(['', '4', '5'])
  })

  it('keeps the player the row has in Erin, with a note, when he does not sit on the bench then', () => {
    showState(
      stateOf({ wissel: [moment('30', { erin: '3', eruit: '1' }), moment('60', { erin: '3', eruit: '2' })] }, [
        row('1'),
        row('2'),
        row('3', 'bank'),
      ]),
    )

    expect(optionsOf('wissel-wij-2-erin')).toEqual(['', '3'])
    expect(labelsOf('wissel-wij-2-erin').at(-1)).toBe('3 Speler 3 (zit dan niet op de bank)')
  })

  it('leaves the list Eruit as it is while the minute is empty, in the order of the rows', () => {
    showState(
      stateOf({ wissel: [moment('', { erin: '3', eruit: '1' }), moment('')] }, [row('1'), row('2'), row('3', 'bank')]),
    )

    expect(optionsOf('wissel-wij-1-eruit')).toEqual(['', '1', '2'])
    expect(optionsOf('wissel-wij-2-eruit')).toEqual(['', '2', '3'])
  })

  it('keeps the player the row has, with a note, when he is not on the pitch', () => {
    showState(stateOf({ wissel: [moment('60', { eruit: '3' })] }, [row('1'), row('2'), row('3', 'bank')]))

    expect(optionsOf('wissel-wij-1-eruit')).toEqual(['', '1', '2', '3'])
    expect(labelsOf('wissel-wij-1-eruit').at(-1)).toBe('3 Speler 3 (staat dan niet op het veld)')
  })

  it('changes the list Eruit while the editor types the minute', () => {
    showState(
      stateOf({ wissel: [moment('60', { erin: '3', eruit: '1' }), moment('')] }, [
        row('1'),
        row('2'),
        row('4', 'bank'),
      ]),
    )

    expect(optionsOf('wissel-wij-2-eruit')).toEqual(['', '2', '3'])
    fireEvent.change(
      select('wissel-wij-1-erin').ownerDocument.getElementById('wissel-wij-2-minuut') as HTMLInputElement,
      {
        target: { value: '50' },
      },
    )

    expect(optionsOf('wissel-wij-2-eruit')).toEqual(['', '1', '2'])
  })

  it('shows every player in Eruit and every role without JavaScript, where the server does the checking', () => {
    const html = renderToStaticMarkup(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={choices}
        initial={stateOf({ wissel: [moment('60', { erin: '3' })] }, [
          row('1'),
          row('2', 'aanvoerder'),
          row('3', 'bank'),
        ])}
        title="Titel"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
    const eruit = /<select[^>]*name="wissel-wij-1-eruit"[^>]*>(.*?)<\/select>/u.exec(html)?.[1] ?? ''
    const role = /<select[^>]*name="speler-wij-1-rol"[^>]*>(.*?)<\/select>/u.exec(html)?.[1] ?? ''

    expect(eruit.match(/<option/gu)).toHaveLength(4)
    expect(role).toContain('value="aanvoerder"')
  })

  it('takes the captain out of the list Rol of the other players, and gives it back when he gives it up', () => {
    showState(stateOf({}, [row('1'), row('2', 'aanvoerder'), row('3', 'bank')]))

    expect(optionsOf('speler-wij-1-rol')).toEqual(['basis', 'bank'])
    expect(optionsOf('speler-wij-2-rol')).toEqual(['basis', 'aanvoerder', 'bank'])

    choose('speler-wij-2-rol', 'basis')

    expect(optionsOf('speler-wij-1-rol')).toEqual(['basis', 'aanvoerder', 'bank'])
  })

  it('puts the lists of players in the order of the shirt numbers and the names', () => {
    showState(
      stateOf({ wissel: [moment('60')] }, [
        { ...emptyRow('speler'), keuze: 'andere', naam: 'Zonder', rugnummer: '' },
        { ...emptyRow('speler'), keuze: 'andere', naam: 'Negen', rugnummer: '9' },
        { ...emptyRow('speler'), keuze: 'andere', naam: 'Twee', rugnummer: '2' },
      ]),
    )

    expect(labelsOf('wissel-wij-1-eruit')).toEqual(['Kies een speler', '2 Twee', '9 Negen', 'Zonder'])
  })

  it('tells what Eruit and Rol show, tied to the lists with aria-describedby', () => {
    showState(stateOf({ wissel: [moment('60')] }))

    for (const [id, hint] of [
      ['wissel-wij-1-eruit', 'eruit-hint-wij'],
      ['speler-wij-1-rol', 'rol-hint-wij'],
    ] as const) {
      expect(select(id).getAttribute('aria-describedby')).toBe(hint)
      expect(document.getElementById(hint)?.textContent).not.toBe('')
    }

    expect(select('wissel-wij-1-erin').getAttribute('aria-describedby')).toBe('eruit-hint-wij')
    expect(document.getElementById('eruit-hint-wij')?.textContent).toContain('op dat moment op het veld')
  })

  it('keeps the error of a field next to the hint it is tied to', () => {
    showState({
      ...stateOf({ wissel: [moment('60', { eruit: '3' })] }, [row('1'), row('2'), row('3', 'bank')]),
      errors: { 'wissel-wij-1-eruit': 'Speler 3 staat dan niet op het veld.' },
    })

    expect(select('wissel-wij-1-eruit').getAttribute('aria-describedby')).toBe(
      'eruit-hint-wij wissel-wij-1-eruit-error',
    )
  })
})

describe('the input that the browser keeps for the form of a record', () => {
  const withoutMatch = {
    home: true,
    matchHref: '/beheer/wedstrijden/7',
    opponent: 'Testclub',
    series: null,
    showDelay: 'binnen vijf minuten',
    squad,
  }
  const choices = { ...withoutMatch, matchId: 7 }
  const typed: RecordValues = { ...values, bron: 'Wedstrijdformulier' }
  const keep = (draft: RecordValues = typed) => saveDraft(7, draft, values, Date.now())
  const open = (more: { noMatch?: boolean; savedAt?: number } = {}) =>
    render(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={more.noMatch === true ? withoutMatch : choices}
        initial={initial}
        title="Titel"
      >
        <RecordDraftNotice savedAt={more.savedAt} />
        <RecordFields />
      </RecordFormProvider>,
    )
  const notice = () => document.getElementById('bewaarde-invoer') as HTMLElement
  const bron = () => document.getElementById('bron') as HTMLInputElement
  const button = (name: string) =>
    [...document.querySelectorAll('button')].find((candidate) => candidate.textContent === name)

  it('shows nothing when there is no input kept, and when it is the same as the server has', () => {
    open()

    expect(notice().textContent).toBe('')
    expect(button('Herstel')).toBeUndefined()
    cleanup()

    localStorage.setItem('fansite-wedstrijdgegevens-7', JSON.stringify({ savedAt: Date.now(), values }))
    open()

    expect(notice().textContent).toBe('')
  })

  it('keeps the input when a field is left, under the key of the match, and only when it changed', () => {
    open()
    fireEvent.change(bron(), { target: { value: 'Uitzending' } })

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).toBeNull()

    fireEvent.blur(bron())

    const stored = JSON.parse(localStorage.getItem('fansite-wedstrijdgegevens-7') ?? '{}') as {
      savedAt: number
      values: RecordValues
    }

    expect(stored.values.bron).toBe('Uitzending')
    expect(typeof stored.savedAt).toBe('number')
    expect(Object.keys(stored)).toEqual(['savedAt', 'values'])

    fireEvent.blur(bron())

    expect(
      (JSON.parse(localStorage.getItem('fansite-wedstrijdgegevens-7') ?? '{}') as { savedAt: number }).savedAt,
    ).toBe(stored.savedAt)
  })

  it('keeps nothing when a field of a stored record is left without a change (#1996)', () => {
    // As `valuesOfRecord` reads a stored record: no number for a player of the squad with one,
    // whose row has no field, and the stored number for a player without one.
    const players = [...squad, { id: 6, name: 'Speler 6', shirtNumber: null }]
    const stored: RecordValues = {
      ...values,
      wij: { ...values.wij, speler: [...values.wij.speler, { ...row('6', 'bank'), rugnummer: '7' }] },
    }
    const state: RecordFormState = { errors: {}, values: stored, version: 0, warnings: {} }

    render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{ ...choices, squad: players }}
        initial={state}
        title="Titel"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
    fireEvent.blur(bron())

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).toBeNull()
  })

  it('says nothing about the input it keeps while the editor types on the same page', () => {
    open()
    fireEvent.change(bron(), { target: { value: 'Uitzending' } })
    fireEvent.blur(bron())

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).not.toBeNull()
    expect(notice().textContent).toBe('')
    expect(button('Herstel')).toBeUndefined()
  })

  it('keeps nothing for a screen without a match number', () => {
    open({ noMatch: true })
    fireEvent.change(bron(), { target: { value: 'Uitzending' } })
    fireEvent.blur(bron())

    expect(localStorage.length).toBe(0)
  })

  it('says it holds input that differs, as a status, with Herstel and Weggooien, and does not take the focus', () => {
    keep()
    open()

    expect(notice().getAttribute('role')).toBe('status')
    expect(notice().textContent).toContain('bewaarde invoer')
    // The moment it was kept, as the site writes a time: "… om 14:05".
    expect(notice().textContent).toMatch(/invoer van \d{1,2} \p{L}+ \d{4} om \d{2}:\d{2} die/u)
    expect(button('Herstel')).toBeDefined()
    expect(button('Weggooien')).toBeDefined()
    expect(document.activeElement).toBe(document.body)
    expect(bron().value).toBe('')
  })

  it('puts the input in the form with Herstel, and changes nothing before', () => {
    keep()
    open()

    expect(bron().value).toBe('')

    fireEvent.click(button('Herstel') as HTMLElement)

    expect(bron().value).toBe('Wedstrijdformulier')
    expect(notice().textContent).toContain('staat weer in het formulier')
    expect(button('Herstel')).toBeUndefined()
    expect(document.activeElement).toBe(notice())
  })

  it('takes the input away with Weggooien, and leaves the form as it is', () => {
    keep()
    open()
    fireEvent.click(button('Weggooien') as HTMLElement)

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).toBeNull()
    expect(bron().value).toBe('')
    expect(notice().textContent).toContain('weggegooid')
    expect(document.activeElement).toBe(notice())
  })

  it('takes the input away on the page after a save that worked, and shows nothing', () => {
    keep()
    open({ savedAt: 1000 })

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).toBeNull()
    expect(notice().textContent).toBe('')
  })

  it('leaves input typed after that save alone when the page opens again at the same address', () => {
    keep()
    open({ savedAt: 1000 })
    cleanup()

    // Typing on, then a save that fails: the page opens again at the same address.
    keep({ ...typed, bron: 'Verder getypt' })
    open({ savedAt: 1000 })

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).not.toBeNull()
    expect(notice().textContent).toContain('bewaarde invoer')
    expect(button('Herstel')).toBeDefined()
    cleanup()

    // The next save has its own moment, and takes the input away again.
    open({ savedAt: 2000 })

    expect(localStorage.getItem('fansite-wedstrijdgegevens-7')).toBeNull()
  })

  it('works as it did when the text is broken or the storage is blocked', () => {
    localStorage.setItem('fansite-wedstrijdgegevens-7', 'geen json')

    expect(() => open()).not.toThrow()
    expect(notice().textContent).toBe('')
    cleanup()

    const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(() => open()).not.toThrow()
    expect(notice().textContent).toBe('')
    expect(() => fireEvent.blur(bron())).not.toThrow()
    blocked.mockRestore()
  })

  it('is not there without JavaScript: the notice draws an empty status and nothing else', () => {
    keep()

    const html = renderToStaticMarkup(
      <RecordFormProvider action={() => Promise.resolve(initial)} choices={choices} initial={initial} title="Titel">
        <RecordDraftNotice />
      </RecordFormProvider>,
    )

    expect(html).not.toContain('Herstel')
  })
})

describe('the button for the line-up of the opponent of the previous meeting (#1543)', () => {
  const choices = {
    home: true,
    matchHref: '/beheer/wedstrijden/7',
    matchId: 7,
    opponent: 'Testclub',
    previousOpponentLineUp: 'Testclub, 3 november 2025',
    series: null,
    showDelay: 'binnen vijf minuten',
    squad,
  }
  const blank: RecordFormState = {
    errors: {},
    values: { ...values, zij: { ...values.zij, speler: [] } },
    version: 0,
    warnings: {},
  }
  const open = (state: RecordFormState, more: { previousOpponentLineUp?: string | undefined } = {}) =>
    render(
      <RecordFormProvider
        action={() => Promise.resolve(state)}
        choices={{ ...choices, ...more }}
        initial={state}
        title="Titel"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
  const takeOver = () =>
    [...document.querySelectorAll('button')].find((button) => button.value === 'opstelling-vorige-tegenstander')

  it('is a submit button of the form with its own value, there while the line-up of the opponent is empty', () => {
    open(blank)

    expect(takeOver()?.textContent).toBe('Opstelling van de vorige ontmoeting overnemen')
    expect(takeOver()?.getAttribute('name')).toBe('knop')
    expect(takeOver()?.getAttribute('type')).toBe('submit')
    expect(takeOver()?.closest('form')?.id).toBe('gegevens')
    // Not the button of our own line-up.
    expect([...document.querySelectorAll('button')].some((button) => button.value === 'opstelling-vorige')).toBe(false)
  })

  it('is not there without a previous meeting, or when the opponent has a player or a formation', () => {
    open(blank, { previousOpponentLineUp: undefined })

    expect(takeOver()).toBeUndefined()
    cleanup()

    open({
      ...blank,
      values: { ...blank.values, zij: { ...blank.values.zij, speler: [{ ...emptyRow('speler'), naam: 'Gast' }] } },
    })

    expect(takeOver()).toBeUndefined()
    cleanup()

    open({
      ...blank,
      values: { ...blank.values, formatie: { ...blank.values.formatie, zij: { eigen: '', keuze: '4-4-2' } } },
    })

    expect(takeOver()).toBeUndefined()
  })

  it('says from which meeting the line-up was taken', () => {
    open({ ...blank, takenFromOpponent: 'Testclub, 3 november 2025' })

    expect(document.body.textContent).toContain('Opstelling overgenomen van Testclub, 3 november 2025.')
  })
})

describe('the button for the line-up of the previous match in the form of a record', () => {
  const choices = {
    home: true,
    matchHref: '/beheer/wedstrijden/7',
    matchId: 7,
    opponent: 'Testclub',
    previousLineUp: 'Vorige Tegenstander, 24 oktober 2026',
    series: null,
    showDelay: 'binnen vijf minuten',
    squad,
  }
  const blank: RecordValues = {
    ...values,
    wij: { ...values.wij, speler: Array.from({ length: 11 }, (_nothing, index) => emptyRow('speler', index)) },
  }
  const filledIn: RecordValues = {
    ...values,
    formatie: { ...values.formatie, wij: { eigen: '', keuze: '4-3-3' } },
    wij: { ...values.wij, speler: [row('1'), row('2'), row('3', 'bank')] },
  }
  const openWith = (
    state: RecordFormState,
    action: (previous: RecordFormState, formData: FormData) => Promise<RecordFormState> = () => Promise.resolve(state),
    more: Partial<typeof choices> = {},
  ) =>
    render(
      <RecordFormProvider action={action} choices={{ ...choices, ...more }} initial={state} title="Titel">
        <RecordDraftNotice />
        <RecordFields />
      </RecordFormProvider>,
    )
  const takeOver = () => [...document.querySelectorAll('button')].find((button) => button.value === 'opstelling-vorige')
  const empty: RecordFormState = { errors: {}, values: blank, version: 0, warnings: {} }

  it('is there with an empty line-up of ours, with a name that says what it does, and posts its own value', () => {
    openWith(empty)

    expect(takeOver()?.textContent).toBe('Opstelling van de vorige wedstrijd overnemen')
    expect(takeOver()?.getAttribute('name')).toBe('knop')
    expect(takeOver()?.getAttribute('type')).toBe('submit')
    expect(takeOver()?.closest('form')?.id).toBe('gegevens')
  })

  it('is not there when there is no previous match, or when something is filled in', () => {
    const without = { ...choices, previousLineUp: undefined }

    render(
      <RecordFormProvider action={() => Promise.resolve(empty)} choices={without} initial={empty} title="Titel">
        <RecordFields />
      </RecordFormProvider>,
    )

    expect(takeOver()).toBeUndefined()
    cleanup()

    openWith({ ...empty, values: filledIn })

    expect(takeOver()).toBeUndefined()
  })

  it('goes away as soon as the editor fills in a place of the line-up, so it never writes over anything', () => {
    openWith(empty)
    expect(takeOver()).toBeDefined()

    choose('speler-wij-1-keuze', '1')

    expect(takeOver()).toBeUndefined()
  })

  it('is only in the card of our side, and the status of the card is empty until the line-up is taken over', () => {
    openWith(empty)

    expect(document.querySelectorAll('button[value="opstelling-vorige"]')).toHaveLength(1)

    const heading = document.getElementById('speler-wij') as HTMLElement
    const notice = heading.closest('section, div')?.querySelector('[role="status"]')

    expect(notice?.textContent ?? '').toBe('')
  })

  it('says which match the line-up came from, in a status in the card, and keeps it like typed input without a note', async () => {
    const taken: RecordFormState = {
      errors: {},
      focus: 'speler-wij',
      takenFrom: 'Vorige Tegenstander, 24 oktober 2026',
      values: filledIn,
      version: 1,
      warnings: {},
    }

    openWith(empty, () => Promise.resolve(taken))
    await act(async () => {
      fireEvent.click(takeOver() as HTMLElement)
    })

    expect(document.body.textContent).toContain('Opstelling overgenomen van Vorige Tegenstander, 24 oktober 2026.')
    expect(document.activeElement?.id).toBe('speler-wij')
    expect(takeOver()).toBeUndefined()
    // What the server put in the form is kept in the browser like typed input ...
    expect(readDraftText(7)).not.toBeNull()
    // ... and says nothing on this page: the note is about what was there when it opened.
    expect(document.getElementById('bewaarde-invoer')?.textContent).toBe('')
    expect(document.querySelector('button[type="button"]')).toBeNull()
  })

  it('shows the note the next time the page opens with that input, as for typed input', async () => {
    saveDraft(7, filledIn, blank)
    openWith(empty)

    expect(document.getElementById('bewaarde-invoer')?.textContent).toContain('bewaarde invoer')
  })
})

describe('the record form on one page (#2218)', () => {
  const answered: RecordFormState = {
    errors: {
      'doelpunt-wij': 'Er staan meer doelpunten dan de uitslag.',
      'speler-wij-1-rol': 'Speler 1: kies een rol.',
      'speler-zij-1-naam': 'Speler 1: vul de naam in.',
      status: 'Kies een status.',
    },
    values: { ...values, zij: { ...emptySide(), speler: [emptyRow('speler')] } },
    version: 0,
    warnings: {},
  }
  const showErrors = () =>
    render(
      <RecordFormProvider
        action={() => Promise.resolve(answered)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={answered}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

  it('has a bar with a link to each part, with the number of errors of the part', () => {
    showErrors()

    const links = [
      ...screen.getByRole('navigation', { name: 'Onderdelen van de wedstrijdgegevens' }).querySelectorAll('a'),
    ]

    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Gegevens (1 fout)', '#gegevens-kop'],
      ['Opstellingen (2 fouten)', '#speler-wij'],
      ['Doelpunten (1 fout)', '#doelpunt-wij'],
      ['Wissels', '#wissel-wij'],
      ['Kaarten', '#kaart-wij'],
      ['Strafschoppen', '#strafschop-wij'],
    ])

    // Every link of the bar goes to a heading that can take the focus.
    for (const link of links) {
      const target = document.getElementById(link.getAttribute('href')!.slice(1))

      expect(target?.getAttribute('tabindex')).toBe('-1')
    }
  })

  it('has the explanation of each card behind "Uitleg", named after the card', () => {
    show()

    const summaries = [...document.querySelectorAll('summary')].map((summary) => summary.textContent)

    expect(summaries).toContain('Uitleg bij Gegevens')
    expect(summaries).toContain('Uitleg bij Wissels Testclub')
    expect(document.querySelectorAll('details').length).toBe(summaries.length)
  })

  it.each([
    ['bron', 'Schrijf de naam van wat je overtypt'],
    ['status', 'Klaar kan alleen als de regels geen fout vinden'],
    ['tegenstander', 'elf spelers, de bank en wie scoorde'],
    ['formatie-wij', 'Kies een van de gebruikelijke formaties'],
    ['speler-wij-1-rol', 'Een team heeft één aanvoerder'],
  ])('describes the field %s with its explanation behind "Uitleg"', (id, words) => {
    show()

    const field = document.getElementById(id)!
    const described = field.getAttribute('type') === 'radio' ? field.closest('fieldset') : field

    expect(describedBy(described)).toContain(words)
  })

  it('describes the score at half-time with its explanation', () => {
    show()

    expect(describedBy(document.getElementById('ruststand-wij')!.closest('fieldset'))).toContain(
      'Voor allebei de teams of voor geen van beide',
    )
  })

  /** The description and the text of the score at half-time, with this source and values. */
  const halfTime = (halfTimeSource?: 'doelpunten' | 'oude-fansite', ruststand = { wij: '1', zij: '0' }) => {
    cleanup()
    render(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={{
          halfTimeSource,
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={{ ...initial, values: { ...values, ruststand } }}
        title="Titel"
      >
        <RecordFields />
      </RecordFormProvider>,
    )
    const fields = document.getElementById('ruststand-wij')!.closest('fieldset')!

    return { description: describedBy(fields), text: fields.textContent }
  }

  it('says at the field of the score at half-time where it comes from, tied to the fields (#2352)', () => {
    for (const [source, line] of [
      ['doelpunten', 'Uit de doelpunten'],
      ['oude-fansite', 'Uit het archief van de Fansite'],
    ] as const) {
      const { description, text } = halfTime(source)

      expect(text).toContain(line)
      expect(description).toContain(line)
      // The explanation is whole sentences, without the source.
      expect(description).toContain(
        'Zonder ruststand volgt hij uit de doelpunten. Verander je hem, dan geldt jouw stand.',
      )
    }
  })

  it('says nothing about the source for a score of the editors or an empty one (#2352)', () => {
    for (const { description, text } of [halfTime(), halfTime('doelpunten', { wij: '', zij: '' })]) {
      expect(text).not.toContain('Uit de doelpunten')
      expect(description).not.toContain('Uit het archief')
      expect(description).not.toContain('Uit de doelpunten.')
    }
  })

  it('says once, with every line-up, that the order is the place on the pitch', () => {
    show()

    expect(document.body.textContent?.match(/De volgorde is de plek op het veld:/gu)).toHaveLength(2)
    expect(document.body.textContent).not.toContain('Zet de spelers van de opstelling in deze volgorde')
  })
})

describe('the field Assist of a goal in the form of a record (#2300)', () => {
  const goalRow = (fields: Row): Row => ({ ...emptyRow('doelpunt'), speler: 'wij-1', ...fields })
  const showGoals = (...goals: Row[]) =>
    render(
      <RecordFormProvider
        action={() => Promise.resolve(initial)}
        choices={{
          home: true,
          matchHref: '/beheer/wedstrijden/7',
          opponent: 'Testclub',
          series: null,
          showDelay: 'binnen vijf minuten',
          squad,
        }}
        initial={{ ...initial, values: { ...values, wij: { ...values.wij, doelpunt: goals } } }}
        title="Dit is nog niet af"
      >
        <RecordFields />
      </RecordFormProvider>,
    )

  it('has "Kies…", "Geen assist", "Onbekend" and the players, and keeps the choice it got', () => {
    showGoals(goalRow({}), goalRow({ assist: 'geen' }), goalRow({ assist: 'onbekend' }))

    expect([...select('doelpunt-wij-1-assist').options].slice(0, 3).map((option) => option.text)).toEqual([
      'Kies…',
      'Geen assist',
      'Onbekend',
    ])
    expect(optionsOf('doelpunt-wij-1-assist')).toContain('wij-2')
    expect(select('doelpunt-wij-1-assist').value).toBe('')
    expect(select('doelpunt-wij-2-assist').value).toBe('geen')
    expect(select('doelpunt-wij-3-assist').value).toBe('onbekend')
  })
})
