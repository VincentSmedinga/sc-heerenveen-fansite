// The written reports of the old fansite (issue 2871): the part of
// `pnpm export:old-site` that turns the text columns of `wedstrijd_vsg` into plain text. The
// writer (`fm`) is never read. The texts are old and untrusted: every forum code goes, and a
// link keeps only its visible words.
import type { OldSiteMatchReport } from './old-site-file.ts'

/**
 * The matches whose report itself names a source outside the Fansite, as `season/code`. None of
 * their parts is taken over, the summary neither.
 */
export const excludedReports: ReadonlySet<string> = new Set([
  '0001/rkcwaalwijk.thuis',
  '0102/fcbasel.thuis',
  '0102/nac.thuis',
  '0304/fcgroningen.thuis',
  '9192/vvrozenburg.bekeruit',
  '9596/fctwente.thuis',
  '9596/fctwente.uit',
  '9798/fctwente.thuis',
  '9900/sparta.uit',
])

/**
 * Matches before 1997/98 whose summary, their only part, reads like newspaper copy while
 * nothing shows where it comes from, as `season/code` (issue 2884). We don't risk showing
 * another's text.
 */
export const unsourcedReports: ReadonlySet<string> = new Set([
  '9293/ajax.bekeruit',
  '9394/ajax.bekeruit',
  '9495/feyenoord.bekerthuis',
  '9495/rkcwaalwijk.thuis',
  '9495/rkcwaalwijk.uit',
  '9596/rkcwaalwijk.uit',
  '9697/lillestrom.thuis',
])

/** The text columns of a row of `wedstrijd_vsg`, by the part of the file they become. */
export const reportColumns = {
  conclusion: 'conclusies',
  firstHalf: 'eerstehelft',
  reactions: 'reacties',
  secondHalf: 'tweedehelft',
  summary: 'kort',
} as const

export type ReportRow = { [Column in (typeof reportColumns)[keyof typeof reportColumns]]?: null | string } & {
  wsd_code: string
  wsd_seizoen: string
}

/** A text that is nothing but an address: a link without a visible word. */
const onlyAddress = /^(?:(?:https?:\/\/|www\.)\S+\s*)+$/u

/**
 * One text of the old fansite as plain text: images go with their address and caption, a link
 * keeps the words between its codes, any other code between square brackets goes, and line
 * breaks stay (never more than one empty line). An empty text, or one that is only an address,
 * is null.
 */
export function cleanReportText(value: null | string | undefined): null | string {
  const text = (value ?? '')
    .replace(/\r\n?/gu, '\n')
    .replace(/\[image\b[^\]]*\][\s\S]*?\[\/image\]/giu, '')
    .replace(/\[\/?[a-z*]+(?:[ =][^\]\n]*)?\]/giu, '')
    // Control characters other than the line break, and the no-break space.
    .replace(/[^\S\n]|(?!\n)\p{Cc}/gu, ' ')
    .split('\n')
    .map((line) => line.replace(/ {2,}/gu, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim()

  return text === '' || onlyAddress.test(text) ? null : text
}

/**
 * Matches whose summary is nothing but the name of the referee, as `season/code`. That is no
 * report, so the summary is left out. The referee has no column of its own for these matches.
 */
const refereeOnlySummaries: ReadonlySet<string> = new Set(['9596/nec.uit'])

/** The report of one row, or null when the row has no text or is one we don't take over. */
export function reportOfRow(row: ReportRow): null | OldSiteMatchReport {
  const key = `${row.wsd_seizoen}/${row.wsd_code}`

  if (excludedReports.has(key) || unsourcedReports.has(key)) {
    return null
  }

  const parts = Object.entries(reportColumns).flatMap(([part, column]) => {
    const text = cleanReportText(row[column])

    return text === null || (part === 'summary' && refereeOnlySummaries.has(key)) ? [] : [[part, text] as const]
  })

  return parts.length === 0 ? null : { ...Object.fromEntries(parts), matchCode: row.wsd_code }
}
