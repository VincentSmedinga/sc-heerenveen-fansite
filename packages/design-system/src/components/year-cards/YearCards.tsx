import { useId } from 'react'

import type { DataTableRow } from '../data-table/dataTableTypes'
import type { TableColumn } from '../table-columns'

import { CardColumns } from '../card-columns/CardColumns'
import { Card } from '../card/Card'
import { DataTable } from '../data-table/DataTable'
import { Heading } from '../heading/Heading'

/** One year of the cards: the year as the heading and a row for each month, newest first. */
export type YearCardItem = {
  /** The rows of the table: the month as the row header, with a link, and the figure. */
  rows: readonly DataTableRow[]
  /** The year, such as `2005`. It is the heading of the card and must be unique. */
  year: number | string
}

export type YearCardsProps = {
  /** The column of the figure, from `tableColumns`: its icon heads the column. */
  figure: TableColumn
  /** The header of the first column, such as `Maand`. */
  label: string
  /**
   * What the tables hold, which the caption of each one starts with, such as `Fankwis`: the
   * caption is then `Fankwis 2005`. Only a screen reader gets it.
   */
  name: string
  /** The cards, in the order they are given: the first on the left. */
  years: readonly YearCardItem[]
}

/**
 * A card for each year, side by side: three columns where there is room, two on a middle-sized
 * place and one under the other on a phone. Each card has the year as its heading and a small
 * table under it, with a row for each month and one figure, such as the average score. The
 * figure's column has an icon in its header, so the header stays small. The page says in one
 * sentence what the icon means.
 */
export const YearCards = ({ figure, label, name, years }: YearCardsProps) => {
  const prefix = useId()

  return (
    <CardColumns columns={3}>
      {years.map(({ rows, year }) => {
        const id = `${prefix}-${year}`

        return (
          <Card aria-labelledby={id} key={year}>
            <Heading id={id} level={3}>
              {year}
            </Heading>
            <DataTable
              caption={`${name} ${year}`}
              columns={[label, figure]}
              // A month is only context beside the figure.
              contextRowHeaders
              rows={rows}
              sortable={false}
            />
          </Card>
        )
      })}
    </CardColumns>
  )
}
