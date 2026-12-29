import type { MatchChange, MatchPart } from '@fansite/db/schema'

import { conflictColumns, conflictRows } from '@fansite/db/conflict-rows'
import { oldSiteGoalsReason, partLabels } from '@fansite/db/match-conflicts'
import { DataTable, Heading, List, Text } from '@fansite/design-system'

import type { DifferenceWords } from './difference-words'

type Props = {
  difference: Pick<MatchChange, 'newValue' | 'oldValue' | 'proposal' | 'reason'> & { part: MatchPart }
  words: Pick<DifferenceWords, 'ours' | 'theirs'>
}

/**
 * What differs on the card of a difference (#2854): the same rows as the mail (`conflictRows`),
 * with for the goals and the facts the full lines under them. The kept goals of the old Fansite
 * are no difference with Wikipedia, so they stay two full lines.
 */
export function DifferenceTable({ difference, words }: Props) {
  if (difference.reason === oldSiteGoalsReason) {
    return <FullLines entry={difference.oldValue} other={difference.newValue} words={words} />
  }

  const { lines, rows } = conflictRows(difference)

  return (
    <>
      <DataTable
        appearance="text"
        caption={`Wat er verschilt bij de ${partLabels[difference.part]}`}
        columns={[conflictColumns[0], words.ours, words.theirs]}
        // Two rows can say the same, such as two goals that are missing.
        rows={rows.map(([what, entry, other], index) => ({ cells: [entry, other], header: what, id: String(index) }))}
        sortable={false}
      />
      {lines === undefined ? null : (
        <>
          <Heading level={3}>Alle {partLabels[difference.part]}</Heading>
          <FullLines entry={lines.entry} other={lines.wikipedia} words={words} />
        </>
      )}
    </>
  )
}

function FullLines({ entry, other, words }: { entry: string; other: null | string; words: Props['words'] }) {
  return (
    <List role="list">
      <List.Item>
        <Text>
          {words.ours}: {entry}
        </Text>
      </List.Item>
      <List.Item>
        <Text>
          {words.theirs}: {other}
        </Text>
      </List.Item>
    </List>
  )
}
