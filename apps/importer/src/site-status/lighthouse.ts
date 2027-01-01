// The result of the daily Lighthouse run for Site › Stand (issue 3065). The run puts it in a
// notice (scripts/lighthouse.js), which GitHub shows to anyone, so no file has to be fetched.
import { lighthouseResultSchema, lighthouseSchema, type LighthouseValue } from '@fansite/db/site-status'
import { readGitHubToken } from '@fansite/shared/report-env'
import * as z from 'zod'

import type { StatusContext, StatusReader } from './reader.ts'

import { askGitHub, isFresh } from '../github.ts'

/** The title of the notice, as scripts/lighthouse.js writes it. */
export const noticeTitle = 'Lighthouse-uitkomst'

const runsSchema = z.object({ workflow_runs: z.array(z.object({ id: z.number() })) })
const jobsSchema = z.object({ jobs: z.array(z.object({ id: z.number() })) })
const annotationsSchema = z.array(z.object({ message: z.string(), title: z.string().nullable() }))

export async function readLighthouseValue({ env, failed, now, previous }: StatusContext): Promise<LighthouseValue> {
  const token = readGitHubToken(env)
  const stored = lighthouseSchema.safeParse(previous).data

  if (stored && isFresh(token, failed, stored.checkedAt, now)) return stored

  const { workflow_runs: runs } = await askGitHub(
    token,
    'actions/workflows/lighthouse.yml/runs?branch=main&status=completed&per_page=1',
    runsSchema,
  )
  const runId = runs[0]?.id ?? null
  const checkedAt = now.toISOString()

  if (runId === null || runId === stored?.runId) {
    return { checkedAt, result: stored?.result ?? null, runId: stored?.runId ?? null }
  }

  // A run without a notice, such as one that got the wait page of the host, leaves the result
  // of the run before it.
  return { checkedAt, result: (await resultOf(token, runId)) ?? stored?.result ?? null, runId }
}

/** The result in the notice of a run, or nothing when the run has none. */
async function resultOf(token: string | undefined, runId: number) {
  const { jobs } = await askGitHub(token, `actions/runs/${runId}/jobs`, jobsSchema)

  for (const { id } of jobs) {
    const annotations = await askGitHub(token, `check-runs/${id}/annotations?per_page=100`, annotationsSchema)
    const notice = annotations.find(({ title }) => title === noticeTitle)

    if (notice) return lighthouseResultSchema.parse(JSON.parse(notice.message))
  }

  return undefined
}

export const lighthouseReader: StatusReader = { read: readLighthouseValue, subject: 'lighthouse' }
