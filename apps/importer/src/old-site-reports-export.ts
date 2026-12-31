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

export type ReportRow = {
  /** The line-up talk, which the export reads for the matches of `inLineupText` only. */
  opstellingen?: null | string
  wsd_code: string
  wsd_seizoen: string
} & { [Column in (typeof reportColumns)[keyof typeof reportColumns]]?: null | string }

type Parts = Partial<Record<keyof typeof reportColumns, string>>

/**
 * The two matches whose missing report is in the column `opstellingen` (issue 2893), as
 * `season/code`. For every other match that column is mostly line-up talk, some of it from
 * newspapers.
 */
const inLineupText: Readonly<Record<string, (parts: Parts, text: string) => Parts>> = {
  // Roda JC at home: the column is the whole match, with its opening for the summary.
  '0304/rodajc.thuis': (parts, text) => {
    const [opening = '', ...rest] = paragraphsOf(text)

    return {
      ...splitHalves(parts, rest, 'De tweede helft kon lange tijd niet boeien'),
      summary: [parts.summary, opening].filter(Boolean).join('\n\n'),
    }
  },
  // FC Utrecht away: the column is the first half.
  '9899/fcutrecht.uit': (parts, text) => ({ ...parts, firstHalf: text }),
}

/**
 * Matches whose first half holds the second one too, with the words the second half starts
 * with, as `season/code` (issue 2893).
 */
const secondHalfInFirst: Readonly<Record<string, string>> = {
  '0304/nac.uit': 'NAC maakte in de 92ste minuut',
}

function paragraphsOf(text: string) {
  return text.split(/\n{2,}/u)
}

/** The paragraphs as the two halves: the second starts at the one that begins with `start`. */
function splitHalves(parts: Parts, paragraphs: string[], start: string): Parts {
  const found = paragraphs.findIndex((paragraph) => paragraph.startsWith(start))
  const at = found === -1 ? paragraphs.length : found
  const firstHalf = paragraphs.slice(0, at).join('\n\n')
  const secondHalf = paragraphs.slice(at).join('\n\n')

  return { ...parts, ...(firstHalf && { firstHalf }), ...(secondHalf && { secondHalf }) }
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

  let parts: Parts = Object.fromEntries(
    Object.entries(reportColumns).flatMap(([part, column]) => {
      const text = cleanReportText(row[column])

      return text === null || (part === 'summary' && refereeOnlySummaries.has(key)) ? [] : [[part, text] as const]
    }),
  )
  const lineupText = cleanReportText(row.opstellingen)
  const secondHalfStart = secondHalfInFirst[key]

  if (lineupText !== null) {
    parts = inLineupText[key]?.(parts, lineupText) ?? parts
  }
  if (secondHalfStart !== undefined && parts.firstHalf !== undefined) {
    parts = splitHalves(parts, paragraphsOf(parts.firstHalf), secondHalfStart)
  }

  // In the order of the columns, so that a part that is added takes its own place in the file.
  const ordered = Object.keys(reportColumns).flatMap((part) => {
    const text = parts[part as keyof Parts]

    return text === undefined ? [] : [[part, text] as const]
  })

  return ordered.length === 0 ? null : { ...Object.fromEntries(ordered), matchCode: row.wsd_code }
}
