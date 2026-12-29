// The corrections of spelling and names in the written reports of the old fansite (issue 2875).
// They are apart from the texts in `data/report-corrections/`, one file per season, so that
// `pnpm export:old-site` can apply them again to what it reads from the old database.
import { readdir, readFile } from 'node:fs/promises'
import * as z from 'zod'

import { type OldSiteMatchReport } from './old-site-file.ts'
import { reportColumns } from './old-site-reports-export.ts'

export const reportCorrectionsFolder = new URL('../data/report-corrections/', import.meta.url)

const partNames = Object.keys(reportColumns) as (keyof typeof reportColumns)[]

const correctionSchema = z
  .strictObject({
    /** How often `from` is in the part; each of them is corrected. Once when left out. */
    count: z.number().int().min(2).optional(),
    /** The text as it was, with enough around it to be found where it is meant. */
    from: z.string().min(1),
    matchCode: z.string().min(1),
    part: z.enum(partNames),
    /** The same text, corrected. */
    to: z.string().min(1),
  })
  .refine(({ from, to }) => from !== to, { message: 'A correction changes something.' })

export const reportCorrectionsFileSchema = z.strictObject({
  corrections: z.array(correctionSchema),
  season: z.string().regex(/^\d{4}$/),
})

export type ReportCorrection = z.output<typeof correctionSchema> & { season: string }

/**
 * Applies the corrections of one season to its reports, in their order. A correction fits when
 * its text is in the part as often as it says; one that doesn't fit changes nothing and comes
 * back, so that the export can name it.
 */
export function applyReportCorrections(
  reports: OldSiteMatchReport[],
  corrections: ReportCorrection[],
): { reports: OldSiteMatchReport[]; unfit: ReportCorrection[] } {
  const corrected = new Map(reports.map((report) => [report.matchCode, { ...report }]))
  const unfit: ReportCorrection[] = []

  for (const correction of corrections) {
    const { count = 1, from, matchCode, part, to } = correction
    const report = corrected.get(matchCode)
    const pieces = report?.[part]?.split(from)

    if (report === undefined || pieces === undefined || pieces.length - 1 !== count) {
      unfit.push(correction)
    } else {
      report[part] = pieces.join(to)
    }
  }

  return { reports: [...corrected.values()], unfit }
}

/** The corrections of every file in the folder, in the order of the files. */
export async function readReportCorrections(folder = reportCorrectionsFolder): Promise<ReportCorrection[]> {
  const names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort()
  const files = await Promise.all(
    names.map(async (name) =>
      reportCorrectionsFileSchema.parse(JSON.parse(await readFile(new URL(name, folder), 'utf8'))),
    ),
  )

  return files.flatMap(({ corrections, season }) => corrections.map((one) => ({ ...one, season })))
}
