// The daily Lighthouse check of the site (.github/workflows/lighthouse.yml, #803). It measures
// the pages in .github/lighthouse.json with the Lighthouse CLI, three runs per page and device,
// keeps the middle run, writes a summary for the run with the last seven runs beside it, and
// fails the run when a fixed check fails. The method is the one of docs/prestaties.md (#798).
// A run in which a measurement got the wait page of the host against bots keeps no reports and
// no metrics, and says only that (#1737). It passes with a warning, unless it is the third run
// in a row with the wait page or later: then it fails (#3032). It counts them with the small
// file lighthouse-wait-page.json that such a run leaves. It does nothing to get past that page.
//
//   node scripts/lighthouse.js run       measures, writes the reports to lighthouse-reports/;
//                                        on the wait page it leaves only the small file, and
//                                        exits 1 from the third run in a row
//   node scripts/lighthouse.js summary   reads the reports and the metrics of earlier runs from
//                                        lighthouse-history/, writes the summary and the
//                                        metrics of this run, and exits 1 on a fixed failure;
//                                        after the wait page it does nothing
//   node scripts/lighthouse.js response-time
//                                        splits the response time of the host from this
//                                        runner (#1596), adds the table to the summary, and
//                                        never fails the run
//
// What decides something is a function without side effects, exported for the tests. The
// address and every other setting come from the configuration file, and nothing from outside
// reaches a command: the CLI is started with an argument list and no shell.
import { spawnSync } from 'node:child_process'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { errorAnnotation, logLine, warningAnnotation } from '../apps/design-system-mcp/scripts/log-line.js'
import { isWaitPage } from '../apps/design-system-mcp/scripts/wait-page.js'
import { measurePath, smallFile, tableWithNote } from './response-time.js'

export const configFile = '.github/lighthouse.json'
export const reportsDir = 'lighthouse-reports'
export const historyDir = 'lighthouse-history'
export const devices = ['mobile', 'desktop']

/** What a run that got the wait page leaves, here and as an artifact for the runs after it. */
export const waitPageFile = 'lighthouse-wait-page.json'

/** From this many runs in a row with the wait page, such a run fails. */
export const waitPageLimit = 3

/** How many earlier runs the summary shows. */
export const historyLength = 7

/** The headers a run adds to every request: `DNT: 1`, which asks not to be tracked. */
export const extraHeaders = { DNT: '1' }

const kib = (bytes) => Math.round((bytes / 1024) * 10) / 10

const fileName = (index, device, run) => `p${index + 1}-${device}-${run}.json`

const deviceName = (device) => (device === 'mobile' ? 'mobiel' : 'bureaublad')

/** A moment as "2026-11-29 14:19:05", in UTC. */
const utc = (date) => date.toISOString().slice(0, 19).replace('T', ' ')

/** The file in which the CLI keeps what it gathered, with the HTML it got for the page. */
const artifactsFile = 'artifacts.json'

/** The arguments of one run of the CLI, as a list, so nothing is read as a shell command. */
export function cliArguments({ address, artifactsPath, chrome, device, outputPath, path, version }) {
  return [
    '--yes',
    `lighthouse@${version}`,
    `${address}${path}`,
    ...(device === 'desktop' ? ['--preset=desktop'] : []),
    '--output=json',
    `--output-path=${outputPath}`,
    // Gathers and audits in one go, as without these two, and keeps what it gathered.
    `--gather-mode=${artifactsPath}`,
    `--audit-mode=${artifactsPath}`,
    `--chrome-flags=${chrome}`,
    `--extra-headers=${JSON.stringify(extraHeaders)}`,
    '--quiet',
  ]
}

/**
 * The fixed checks: what fails the run. The score of SEO does not count while the environment
 * sends `noindex`. A page without a baseline is a failure, so a new page cannot slip in
 * unchecked.
 */
export function fixedProblems(row, fixed) {
  const problems = []
  const where = `${row.name} (${row.device})`
  const baseline = fixed.baselineKiB[row.path]

  if (row.scores.accessibility < fixed.accessibility) {
    problems.push(`${where}: toegankelijkheid ${row.scores.accessibility}, minimaal ${fixed.accessibility}`)
  }

  if (row.scores.bestPractices < fixed.bestPractices) {
    problems.push(`${where}: best practices ${row.scores.bestPractices}, minimaal ${fixed.bestPractices}`)
  }

  if (row.thirdParty > fixed.thirdPartyRequests) {
    problems.push(`${where}: ${row.thirdParty} verzoeken naar derden, maximaal ${fixed.thirdPartyRequests}`)
  }

  if (baseline === undefined) {
    problems.push(`${where}: de pagina heeft geen basiswaarde in ${configFile}`)

    return problems
  }

  for (const [key, label] of [
    ['weight', 'gewicht'],
    ['javascript', 'JavaScript'],
    ['fonts', 'lettertypes'],
  ]) {
    const limit = sizeLimit(baseline[key], fixed.sizeMarginPercent)

    if (row[key] > limit) {
      problems.push(`${where}: ${label} ${row[key]} KiB, maximaal ${limit} KiB`)
    }
  }

  return problems
}

/** The middle run: by performance score, and with equal scores by LCP. */
export function medianRun(runs) {
  const sorted = [...runs].sort((a, b) => a.scores.performance - b.scores.performance || b.lcp - a.lcp)

  return sorted[Math.floor(sorted.length / 2)]
}

/** The numbers of one report that the summary and the budgets use. */
export function metricsOf(report, address) {
  const audits = report.audits
  const summary = Object.fromEntries(audits['resource-summary'].details.items.map((item) => [item.resourceType, item]))
  const host = new URL(address).host
  const thirdParty = audits['network-requests'].details.items.filter((request) => {
    try {
      const url = new URL(request.url)

      return ['http:', 'https:'].includes(url.protocol) && url.host !== host
    } catch {
      return false
    }
  })

  return {
    cls: Math.round(audits['cumulative-layout-shift'].numericValue * 1000) / 1000,
    fonts: kib(summary.font?.transferSize ?? 0),
    javascript: kib(summary.script?.transferSize ?? 0),
    lcp: Math.round(audits['largest-contentful-paint'].numericValue),
    scores: {
      accessibility: Math.round(report.categories.accessibility.score * 100),
      bestPractices: Math.round(report.categories['best-practices'].score * 100),
      performance: Math.round(report.categories.performance.score * 100),
      seo: Math.round(report.categories.seo.score * 100),
    },
    tbt: Math.round(audits['total-blocking-time'].numericValue),
    thirdParty: thirdParty.length,
    ttfb: Math.round(audits['server-response-time'].numericValue),
    weight: kib(audits['total-byte-weight'].numericValue),
  }
}

/**
 * The result of a run in a few figures, for the notice that the importer reads for Site › Stand
 * in the admin (#3065): the pages, whether the fixed checks passed, and on a phone the median
 * LCP and the lowest performance score.
 */
export function outcomeOf({ date, rows }, fixedFailures) {
  const phone = rows.filter((row) => row.device === 'mobile')
  const times = phone.map((row) => row.lcp).sort((a, b) => a - b)
  const middle = times.length / 2

  return {
    fixedPassed: fixedFailures.length === 0,
    lcp: Math.round((times[Math.floor(middle)] + times[Math.ceil(middle) - 1]) / 2),
    measuredAt: date,
    pages: phone.length,
    score: Math.min(...phone.map((row) => row.scores.performance)),
  }
}

/**
 * The HTML that a measurement got for the page, from what the CLI kept in `artifactsPath`.
 * Undefined when there is none, such as after a status that the CLI refuses.
 */
export function pageContentOf(artifactsPath) {
  try {
    const content = JSON.parse(readFileSync(join(artifactsPath, artifactsFile), 'utf8')).MainDocumentContent

    return typeof content === 'string' ? content : undefined
  } catch {
    return undefined
  }
}

/** How often a failed measurement is tried again (Lighthouse sometimes loses its trace). */
export const maxRetries = 2

/**
 * Starts a measurement with `attempt()`, which returns the exit status of the CLI, and tries
 * it again after a failure, at most `retries` times. It returns the last status and how often
 * it retried, so a failure that keeps coming back still fails the run. When `isFinal()` says
 * so after an attempt, there is no next one.
 */
export function measureWithRetries(attempt, retries = maxRetries, isFinal = () => false) {
  let status = attempt()
  let retried = 0

  while (status !== 0 && retried < retries && !isFinal()) {
    retried++
    status = attempt()
  }

  return { retried, status }
}

/**
 * The limit of a size: the baseline in `.github/lighthouse.json` plus the margin, rounded up.
 */
export function sizeLimit(baseline, marginPercent) {
  return Math.ceil(baseline * (1 + marginPercent / 100) * 10) / 10
}

/** The timing checks: they report until the owner sets `enforce`, then they fail the run. */
export function timingProblems(row, timing) {
  const budget = timing.budgets[row.device]
  const where = `${row.name} (${row.device})`
  const problems = []

  if (row.scores.performance < budget.performanceMin) {
    problems.push(`${where}: prestaties ${row.scores.performance}, minimaal ${budget.performanceMin}`)
  }

  for (const [key, label, unit] of [
    ['lcp', 'LCP', 'ms'],
    ['tbt', 'TBT', 'ms'],
    ['ttfb', 'TTFB', 'ms'],
    ['cls', 'CLS', ''],
  ]) {
    const limit = budget[key === 'cls' ? 'cls' : `${key}Ms`]

    if (row[key] > limit) {
      problems.push(
        `${where}: ${label} ${row[key]}${unit ? ` ${unit}` : ''}, maximaal ${limit}${unit ? ` ${unit}` : ''}`,
      )
    }
  }

  return problems
}

const number = (value, decimals = 0) => value.toFixed(decimals).replace('.', ',')

const rowLine = (row) =>
  `| ${row.name} | ${deviceName(row.device)} | ${row.scores.performance} / ${row.scores.accessibility} / ${row.scores.bestPractices} / ${row.scores.seo} | ${number(row.lcp / 1000, 2)} | ${number(row.cls, 3)} | ${row.tbt} | ${row.ttfb} | ${number(row.weight, 1)} | ${number(row.javascript, 1)} | ${number(row.fonts, 1)} | ${row.thirdParty} |`

/** The earlier runs, the newest first, at most `historyLength` of them. */
export function recentRuns(history) {
  return [...history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, historyLength)
}

/** The metrics of the reports of this run, one row per page and device. */
export function rowsOf(config, readReport) {
  return config.pages.flatMap((page, index) =>
    devices.map((device) => {
      const runs = Array.from({ length: config.runsPerPage }, (_, run) =>
        metricsOf(readReport(fileName(index, device, run + 1)), config.address),
      )

      return { device, name: page.name, path: page.path, ...medianRun(runs) }
    }),
  )
}

/**
 * The summary of a run in Markdown: this run per page and device, the earlier runs beside it
 * (the performance score and the LCP of each), and what failed or is reported.
 */
export function summaryOf({ address, fixedFailures, history, metrics, timing, timingFailures }) {
  const lines = [
    '## Lighthouse',
    '',
    `${address}, ${metrics.date}. De middelste van drie runs per pagina en apparaat.`,
    'Scores: prestaties / toegankelijkheid / best practices / SEO (SEO telt niet mee zolang de omgeving `noindex` stuurt).',
    'LCP in seconden, TBT en TTFB in milliseconden, gewicht, JavaScript en lettertypes in KiB.',
    '',
    '| Pagina | Apparaat | Scores | LCP | CLS | TBT | TTFB | Gewicht | JavaScript | Lettertypes | Derden |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...metrics.rows.map(rowLine),
    '',
  ]
  const earlier = recentRuns(history)

  if (earlier.length > 0) {
    lines.push(
      `### De laatste ${earlier.length === 1 ? 'run' : `${earlier.length} runs`} ernaast`,
      '',
      'Per pagina en apparaat de prestatiescore en de LCP in seconden, de nieuwste eerst.',
      '',
      `| Pagina | Apparaat | ${earlier.map((run) => run.date.slice(0, 10)).join(' | ')} |`,
      `| --- | --- | ${earlier.map(() => '---').join(' | ')} |`,
    )

    for (const row of metrics.rows) {
      const cells = earlier.map((run) => {
        const found = run.rows.find((other) => other.path === row.path && other.device === row.device)

        return found === undefined ? '–' : `${found.scores.performance} / ${number(found.lcp / 1000, 2)}`
      })

      lines.push(`| ${row.name} | ${deviceName(row.device)} | ${cells.join(' | ')} |`)
    }

    lines.push('')
  }

  lines.push(
    '### Vaste controles',
    '',
    ...(fixedFailures.length === 0 ? ['Geslaagd.'] : fixedFailures.map((problem) => `- ${problem}`)),
    '',
    `### Tijdcontroles (${timing.enforce ? 'laten de run falen' : `melden alleen, tot de eigenaar de budgetten vaststelt op ${timing.decideOn}`})`,
    '',
    ...(timingFailures.length === 0 ? ['Binnen de budgetten.'] : timingFailures.map((problem) => `- ${problem}`)),
    '',
  )

  return lines.join('\n')
}

/** What the summary and the annotation of a run say when the host sent its wait page. */
export const waitPageSentence = 'De host stuurde zijn wachtpagina tegen bots ("One moment, please...")'

/**
 * Which run in a row with the wait page this one is. `earlier` holds what earlier runs left:
 * their metrics, and the small file of a run with the wait page, which has a `count`. Only the
 * newest counts, so a run that measured the site starts again, and a run that left neither,
 * such as after another failure, changes nothing.
 */
export function waitPageCountOf(earlier) {
  const newest = [...earlier].sort((a, b) => b.date.localeCompare(a.date))[0]

  return (newest?.count ?? 0) + 1
}

const notMeasured = (count) => `De site is ${count} runs na elkaar niet gemeten`

/** The one annotation of such a run: where and when, per page and device that got the page. */
export function waitPageMessageOf(blocked, count) {
  const where = blocked.map(({ at, device, name }) => `${name} (${deviceName(device)}, ${utc(at)} UTC)`)
  const failed = count >= waitPageLimit ? ` ${notMeasured(count)}.` : ''

  return `${waitPageSentence}: de site is niet gemeten en de run bewaart geen cijfers. Bij: ${where.join('; ')}.${failed}`
}

/** The summary of such a run: where and when, and no numbers. */
export function waitPageSummaryOf({ address, blocked, count }) {
  return [
    '## Lighthouse',
    '',
    `**Waarschuwing: de site is niet gemeten.** ${waitPageSentence}.`,
    ...(count >= waitPageLimit ? [`**${notMeasured(count)}.**`] : []),
    `Deze run bewaart geen cijfers van ${address}.`,
    'Wat je dan doet, staat in `docs/prestaties.md`, onder _Als de host zijn wachtpagina stuurt_.',
    '',
    '| Pagina | Apparaat | Tijd (UTC) |',
    '| --- | --- | --- |',
    ...blocked.map(({ at, device, name }) => `| ${name} | ${deviceName(device)} | ${utc(at)} |`),
    '',
  ].join('\n')
}

/** What earlier runs left in historyDir: their metrics and their wait page files. */
function earlierRuns() {
  const found = { metrics: [], waitPages: [] }

  if (!existsSync(historyDir)) {
    return found
  }

  for (const entry of readdirSync(historyDir, { recursive: true })) {
    const name = String(entry)
    const list = name.endsWith('metrics.json') ? found.metrics : name.endsWith(waitPageFile) ? found.waitPages : null

    if (list === null) {
      continue
    }

    try {
      const content = JSON.parse(readFileSync(join(historyDir, name), 'utf8'))

      if (typeof content.date === 'string') {
        list.push(content)
      }
    } catch {
      // A damaged file of an earlier run only costs that run its place.
    }
  }

  return found
}

function measure() {
  const config = readConfig()
  // Outside the folder of the reports, because a run doesn't keep this.
  const artifactsPath = mkdtempSync(join(tmpdir(), 'lighthouse-artifacts-'))
  // The first measurement of each page and device that got the wait page of the host.
  const blocked = new Map()
  // A measurement that failed for another reason after the wait page had already shown up.
  let failed = false

  rmSync(waitPageFile, { force: true })
  mkdirSync(reportsDir, { recursive: true })

  // Runs one after the other: runs next to each other make each other slower.
  for (const device of devices) {
    for (let run = 1; run <= config.runsPerPage; run++) {
      for (const [index, page] of config.pages.entries()) {
        const key = `${index} ${device}`

        // The run keeps nothing now, and asking again would be trying to get past the page.
        if (blocked.has(key)) {
          continue
        }

        const outputPath = join(reportsDir, fileName(index, device, run))
        const where = `${config.address}${page.path} (${device}, run ${run})`
        // The CLI passed, but kept no HTML, so nobody can say which page it measured.
        let unchecked = false
        const { retried, status } = measureWithRetries(
          () => {
            const at = new Date()

            rmSync(join(artifactsPath, artifactsFile), { force: true })

            const status = runCli(
              cliArguments({
                address: config.address,
                artifactsPath,
                chrome: '--headless=new --no-sandbox',
                device,
                outputPath,
                path: page.path,
                version: config.cliVersion,
              }),
            )
            const content = pageContentOf(artifactsPath)

            if (content === undefined) {
              unchecked = status === 0

              return unchecked ? 1 : status
            }

            // The CLI keeps the HTML of the page it measured, so the content type is given.
            if (isWaitPage('text/html', content)) {
              blocked.set(key, { at, device, name: page.name })
            }

            return status
          },
          maxRetries,
          () => unchecked || blocked.has(key),
        )

        if (blocked.has(key)) {
          continue
        }

        if (retried > 0) {
          console.log(
            `::warning::Lighthouse probeerde ${where} ${retried} keer opnieuw${status === 0 ? '' : ' zonder succes'}`,
          )
        }

        if (status !== 0) {
          console.error(
            unchecked
              ? `::error::Lighthouse bewaarde de HTML van ${where} niet, dus de run kan niet controleren welke pagina hij mat`
              : `::error::Lighthouse faalde op ${where}`,
          )

          // After the wait page the run goes on, so it can name every page that got it.
          if (blocked.size === 0) {
            rmSync(artifactsPath, { force: true, recursive: true })
            process.exit(1)
          }

          failed = true
        }
      }
    }
  }

  rmSync(artifactsPath, { force: true, recursive: true })

  if (blocked.size > 0) {
    const found = [...blocked.values()]
    const { metrics, waitPages } = earlierRuns()
    const count = waitPageCountOf([...metrics, ...waitPages])
    const red = count >= waitPageLimit
    const annotation = red ? errorAnnotation : warningAnnotation

    // Without the reports the workflow has nothing to keep, and no metrics.
    rmSync(reportsDir, { force: true, recursive: true })
    writeFileSync(waitPageFile, `${JSON.stringify({ count, date: new Date().toISOString() })}\n`)
    writeSummary(waitPageSummaryOf({ address: config.address, blocked: found, count }))
    console.log(annotation('Wachtpagina van de host', waitPageMessageOf(found, count)))
    process.exitCode = red || failed ? 1 : 0

    return
  }

  console.log(`${config.pages.length * devices.length * config.runsPerPage} runs gemeten`)
}

/**
 * Runs the CLI and returns its exit status. What it says can hold text of the host, such as an
 * error of the page, so each line goes to the log through logLine().
 */
function runCli(args) {
  const { status, stderr, stdout } = spawnSync('npx', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  for (const line of `${stdout ?? ''}\n${stderr ?? ''}`.split(/\r?\n/)) {
    if (line !== '') {
      console.log(logLine(line))
    }
  }

  return status
}

function writeSummary(summary) {
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  } else {
    console.log(summary)
  }
}

/** Runs per path of the response time: enough for a median, and done in a minute or two. */
export const responseTimeRuns = 10

/** The measurement stops after this long, so a silent host shows in the summary. */
export const responseTimeDeadlineMs = 150_000

/** The small file first, then the pages of the measurement, each once, in file order. */
export function responseTimePaths(config) {
  return [smallFile, ...new Set(config.pages.map((page) => page.path))]
}

/**
 * The part of the summary with the response time seen from this runner. `problem` is what went
 * wrong when the measurement failed: the run then still gets a summary that says so.
 */
export function responseTimeSummaryOf({ address, problem, results, runs }) {
  const lines = [
    '',
    '## Antwoordtijd van de host, gezien vanaf deze runner',
    '',
    `Gemeten op ${address}, ${runs} runs per pad, milliseconden, mediaan, vanaf dezelfde runner als Lighthouse.`,
    'Een runner van GitHub staat niet in Nederland: een deel van het verschil met een thuisverbinding is afstand.',
    '',
  ]

  if (problem !== undefined) {
    return [...lines, `De meting is mislukt: ${problem}`, ''].join('\n')
  }

  return [...lines, tableWithNote(results), ''].join('\n')
}

function readConfig() {
  return JSON.parse(readFileSync(configFile, 'utf8'))
}

async function responseTime() {
  const config = readConfig()
  const runs = responseTimeRuns
  let summary

  let timer

  try {
    const results = []
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`geen antwoord binnen ${responseTimeDeadlineMs / 1000} seconden`)),
        responseTimeDeadlineMs,
      )
    })
    const measuring = (async () => {
      for (const path of responseTimePaths(config)) {
        results.push(await measurePath(config.address, path, runs))
      }
    })()

    measuring.catch(() => {})
    await Promise.race([measuring, deadline])
    summary = responseTimeSummaryOf({ address: config.address, results, runs })

    const blocked = results.filter((result) => result.waitPage).map((result) => result.path)

    if (blocked.length > 0) {
      console.log(
        warningAnnotation(
          'Wachtpagina van de host',
          `${waitPageSentence} bij ${blocked.join(', ')}. Daarvoor zijn er geen tijden.`,
        ),
      )
    }
  } catch (error) {
    const problem = error instanceof Error ? error.message || error.code || String(error) : String(error)

    console.log(warningAnnotation('Antwoordtijd', `De antwoordtijd is niet gemeten: ${problem}`))
    summary = responseTimeSummaryOf({ address: config.address, problem, runs })
  } finally {
    clearTimeout(timer)
  }

  writeSummary(summary)
}

function summarise() {
  // The run got the wait page: there are no reports, and nothing to check.
  if (existsSync(waitPageFile)) {
    console.log('De site is niet gemeten, dus er is niets te controleren')

    return
  }

  const config = readConfig()
  const rows = rowsOf(config, (name) => JSON.parse(readFileSync(join(reportsDir, name), 'utf8')))
  const metrics = {
    address: config.address,
    cliVersion: config.cliVersion,
    date: new Date().toISOString(),
    rows,
    runId: process.env.GITHUB_RUN_ID ?? '',
  }
  const history = earlierRuns().metrics

  const fixedFailures = rows.flatMap((row) => fixedProblems(row, config.fixed))
  const timingFailures = rows.flatMap((row) => timingProblems(row, config.timing))
  const summary = summaryOf({
    address: config.address,
    fixedFailures,
    history,
    metrics,
    timing: config.timing,
    timingFailures,
  })

  writeFileSync(join(reportsDir, 'metrics.json'), `${JSON.stringify(metrics, null, 2)}\n`)
  writeSummary(summary)
  // First, because GitHub keeps only ten notices of a step.
  console.log(`::notice title=Lighthouse-uitkomst::${JSON.stringify(outcomeOf(metrics, fixedFailures))}`)

  for (const problem of timingFailures) {
    console.log(`::${config.timing.enforce ? 'error' : 'warning'}::${problem}`)
  }

  if (!config.timing.enforce && new Date() >= new Date(config.timing.decideOn)) {
    console.log(
      `::notice::De tijdcontroles melden nog alleen: stel de budgetten vast (${configFile}, "decideOn" ${config.timing.decideOn})`,
    )
  }

  for (const problem of fixedFailures) {
    console.error(`::error::${problem}`)
  }

  if (fixedFailures.length > 0 || (config.timing.enforce && timingFailures.length > 0)) {
    process.exit(1)
  }
}

// `import.meta.main` only exists from Node 24.2, and engines allows 24.0 and 24.1 too, so
// compare the paths ourselves.
if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === import.meta.filename) {
  const mode = process.argv[2]

  if (mode === 'run') {
    measure()
  } else if (mode === 'summary') {
    summarise()
  } else if (mode === 'response-time') {
    // Whatever goes wrong inside is reported in the summary and never fails the run.
    await responseTime().catch((error) => console.log(warningAnnotation('Antwoordtijd', error)))
    // A request that is still waiting must not keep the step open after the summary is written.
    process.exit(0)
  } else {
    console.error('Gebruik: node scripts/lighthouse.js run|summary|response-time')
    process.exit(1)
  }
}
