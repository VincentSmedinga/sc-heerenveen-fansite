import type { Pool, RowDataPacket } from 'mysql2/promise'

/** The rows of each table that has some, as texts that two databases can be compared by. */
export type DatabaseRows = Record<string, string[]>

/**
 * Every row of every table as a text without its own number and without the moments at which
 * something was written. A kick-off is data, so it stays. A number of another row is replaced
 * by the text of that row. So two databases are equal when they say the same, whatever numbers
 * their rows got. The rows are in the order of their text. A table in `leaveOut` is
 * left out.
 */
export async function readDatabaseRows(pool: Pool, leaveOut: readonly string[] = []): Promise<DatabaseRows> {
  const [columns] = await pool.query<RowDataPacket[]>(
    'select table_name as t, column_name as c, data_type as type, extra from information_schema.columns where table_schema = database() order by table_name, ordinal_position',
  )
  const [links] = await pool.query<RowDataPacket[]>(
    'select table_name as t, column_name as c, referenced_table_name as rt, referenced_column_name as rc from information_schema.key_column_usage where table_schema = database() and referenced_table_name is not null',
  )
  const tables = [...new Set(columns.map((one) => String(one['t'])))].filter(
    (table) => table !== '__drizzle_migrations',
  )
  const rowsOf = new Map<string, RowDataPacket[]>()
  const byKey = new Map<string, RowDataPacket>()
  const targets = new Map<string, { column: string; table: string }>()
  const numbered = new Set(
    columns.filter((one) => String(one['extra']).includes('auto_increment')).map((one) => `${one['t']}.${one['c']}`),
  )

  // A key can go over more columns, or to a column that refers to yet another table. Only the
  // number of a row points at one row, so each link is followed to that.
  for (const one of links) {
    let table = String(one['rt'])
    let column = String(one['rc'])

    while (!numbered.has(`${table}.${column}`)) {
      const next = links.find((link) => link['t'] === table && link['c'] === column)

      if (next === undefined) {
        break
      }
      table = String(next['rt'])
      column = String(next['rc'])
    }
    if (numbered.has(`${table}.${column}`)) {
      targets.set(`${one['t']}.${one['c']}`, { column, table })
    }
  }
  for (const table of tables) {
    const [rows] = await pool.query<RowDataPacket[]>('select * from ??', [table])

    rowsOf.set(table, rows)
    for (const { column, table: target } of targets.values()) {
      if (target === table) {
        for (const row of rows) {
          byKey.set(`${table}.${column}.${row[column]}`, row)
        }
      }
    }
  }

  const columnsOf = new Map(
    tables.map((table) => [
      table,
      columns.filter(
        (one) =>
          one['t'] === table &&
          (one['type'] !== 'datetime' || one['c'] === 'kickoff_at') &&
          !numbered.has(`${table}.${one['c']}`),
      ),
    ]),
  )
  const texts = new Map<RowDataPacket, string>()
  const textOf = (table: string, row: RowDataPacket): string => {
    const known = texts.get(row)

    if (known !== undefined) {
      return known
    }

    const text = JSON.stringify(
      Object.fromEntries(
        (columnsOf.get(table) ?? []).map(({ c }) => {
          const target = targets.get(`${table}.${c}`)
          const value: unknown = row[c]
          const other =
            target === undefined || value === null ? undefined : byKey.get(`${target.table}.${target.column}.${value}`)

          return [c, target === undefined || other === undefined ? value : JSON.parse(textOf(target.table, other))]
        }),
      ),
    )

    texts.set(row, text)

    return text
  }

  return Object.fromEntries(
    tables.flatMap((table) => {
      const rows = rowsOf.get(table) ?? []

      return rows.length === 0 || leaveOut.includes(table)
        ? []
        : [[table, rows.map((row) => textOf(table, row)).toSorted()]]
    }),
  )
}
