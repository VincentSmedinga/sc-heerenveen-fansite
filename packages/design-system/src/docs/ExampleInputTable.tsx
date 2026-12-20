import {
  InputTable,
  type InputTableColumn,
  type InputTableProps,
  type InputTableRow,
} from '../components/input-table/InputTable'
import { Input } from '../components/input/Input'
import { RadioGroup } from '../components/radio-group/RadioGroup'
import { Select } from '../components/select/Select'

/** The columns of the example: minute, added time and kind of goal, then team and player. */
export const exampleColumns: InputTableColumn[] = [
  { name: 'Minuut', width: 'narrow' },
  { hideOptional: true, name: 'Blessuretijd', required: false, width: 'narrow' },
  { name: 'Soort', width: 'natural' },
  { line: 2, name: 'Team', width: 'natural' },
  { line: 2, name: 'Speler' },
]

// Made-up goals of a made-up match.
const goals = [
  { kind: 'gewoon', minute: '23', player: 'Sem de Vries', team: 'thuis' },
  { kind: 'strafschop', minute: '58', player: 'Pim Bakker', team: 'thuis' },
  { kind: 'gewoon', minute: '90', player: '', team: 'uit' },
] as const

const goalRow = (goal: (typeof goals)[number], index: number, errors: boolean): InputTableRow => {
  const number = index + 1

  return {
    fields: [
      {
        control: <Input defaultValue={goal.minute} inputMode="numeric" name={`minuut-${number}`} />,
        id: `minuut-${number}`,
      },
      {
        control: <Input inputMode="numeric" name={`blessuretijd-${number}`} />,
        id: `blessuretijd-${number}`,
      },
      {
        control: (
          <Select defaultValue={goal.kind} name={`soort-${number}`} width="natural">
            <Select.Option value="gewoon">Gewoon</Select.Option>
            <Select.Option value="strafschop">Strafschop</Select.Option>
            <Select.Option value="eigen">Eigen doelpunt</Select.Option>
          </Select>
        ),
        id: `soort-${number}`,
      },
      {
        error: errors && goal.minute === '90' ? 'Kies het team.' : undefined,
        group: (legend, errorId) => (
          <RadioGroup
            error={errorId === undefined && errors && goal.minute === '90' ? 'Kies het team.' : undefined}
            errorId={errorId}
            id={`team-${number}`}
            legend={legend}
            name={`team-${number}`}
            options={[
              { label: 'Testclub', value: 'thuis' },
              { label: 'FC Voorbeeld', value: 'uit' },
            ]}
            value={goal.team}
          />
        ),
        id: `team-${number}`,
      },
      {
        control: <Input defaultValue={goal.player} name={`speler-${number}`} />,
        error: errors && goal.player === '' ? 'Vul de naam van de speler in.' : undefined,
        id: `speler-${number}`,
      },
    ],
    header: `Doelpunt ${number}`,
    mark: String(number),
    remove: { name: 'actie', value: `weghalen-${number}` },
  }
}

/** The goals of a made-up match, as the table to fill in holds them. */
export const exampleGoals = (errors = false): InputTableRow[] =>
  goals.map((goal, index) => goalRow(goal, index, errors))

/** A table to fill in with three goals: the example of the InputTable and of a wide page. */
export const ExampleInputTable = ({ rows = exampleGoals(), ...props }: Partial<InputTableProps>) => (
  <InputTable
    add={{ label: 'Doelpunt toevoegen', name: 'actie', value: 'toevoegen' }}
    caption="Doelpunten"
    columns={exampleColumns}
    rows={rows}
    {...props}
  />
)

/** The columns of a line-up: the number and the other name stand under the list of players. */
export const exampleLineUpColumns: InputTableColumn[] = [
  { name: 'Speler' },
  { hideOptional: true, name: 'Nr.', required: false, shared: true, spoken: '(rugnummer)', width: 'digits' },
  { hideOptional: true, name: 'Naam', required: false, shared: true, spoken: 'van de andere speler' },
  { name: 'Rol', width: 'compact' },
]

// Made-up players; the last one is not in the list.
const players = [
  { name: '1', role: 'aanvoerder' },
  { name: '2', role: 'basis' },
  { name: 'ander', role: 'basis' },
  { name: '', role: 'bank' },
] as const

/** A made-up line-up, with an other player with a long name and a row without a player. */
export const exampleLineUp = (): InputTableRow[] =>
  players.map((player, index) => {
    const number = index + 1
    const other = player.name === 'ander'

    return {
      fields: [
        {
          control: (
            <Select defaultValue={player.name} name={`speler-${number}`}>
              <Select.Option value="">Kies een speler</Select.Option>
              <Select.Option value="1">1 Sem de Vries</Select.Option>
              <Select.Option value="2">2 Pim Bakker</Select.Option>
              <Select.Option value="ander">Andere speler</Select.Option>
            </Select>
          ),
          error: player.name === '' ? 'Kies een speler.' : undefined,
          id: `speler-${number}`,
        },
        {
          control: <Input defaultValue={other ? '99' : ''} inputMode="numeric" name={`rugnummer-${number}`} />,
          hidden: !other,
          id: `rugnummer-${number}`,
        },
        {
          control: (
            <Input
              defaultValue={other ? 'Maximiliaan-Alexander van der Voorbeeldhuizen' : ''}
              name={`naam-${number}`}
            />
          ),
          hidden: !other,
          id: `naam-${number}`,
        },
        {
          control: (
            <Select defaultValue={player.role} name={`rol-${number}`} width="natural">
              <Select.Option value="basis">Basis</Select.Option>
              <Select.Option value="aanvoerder">Aanvoerder</Select.Option>
              <Select.Option value="bank">Bank</Select.Option>
            </Select>
          ),
          id: `rol-${number}`,
        },
      ],
      header: `Speler ${number}`,
      mark: String(number),
      move: {
        ...(index > 0 ? { up: { id: `omhoog-${number}`, name: 'actie', value: `omhoog-${number}` } } : {}),
        ...(index < players.length - 1
          ? { down: { id: `omlaag-${number}`, name: 'actie', value: `omlaag-${number}` } }
          : {}),
      },
      remove: { name: 'actie', value: `weghalen-${number}` },
    }
  })
