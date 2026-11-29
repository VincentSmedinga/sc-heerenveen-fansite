// Tests what the daily Lighthouse check does when the host sends its wait page against bots
// (#1737). The whole script runs, in a folder of its own, with a stand-in for `npx` that plays
// the CLI: it leaves a report and the HTML it got, as the CLI does, and no request leaves this
// computer. The wait page is made up here, with the title of the real one.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'

const script = new URL('lighthouse.js', import.meta.url).pathname
const workflow = readFileSync(new URL('../.github/workflows/lighthouse.yml', import.meta.url), 'utf8')

const waitPage = '<!DOCTYPE html><html><head><title>One moment, please...</title></head><body>Please wait</body></html>'
const ours = '<!DOCTYPE html><html><head><title>Nieuws</title></head><body>One moment, please...</body></html>'
const notFound = '<!DOCTYPE html><html><head><title>404 Not Found</title></head><body></body></html>'

const pages = [
  { name: 'Homepage', path: '/' },
  { name: 'Archief, pagina 1', path: '/nieuws' },
]

// Reads what it must do per "<path> <device>" or per "<path>" from behaviour.json, and writes
// each call to calls.log. Without a word on a page, it measures our own page.
const standIn = `#!${process.execPath}
const fs = require('node:fs')
const args = process.argv.slice(2)
const option = (name) => args.find((arg) => arg.startsWith(name + '='))?.slice(name.length + 1)
const path = new URL(args[2]).pathname
const device = args.includes('--preset=desktop') ? 'desktop' : 'mobile'
const behaviour = JSON.parse(fs.readFileSync('behaviour.json', 'utf8'))
const { content = ${JSON.stringify(ours)}, exit = 0, says } = behaviour[path + ' ' + device] ?? behaviour[path] ?? {}
const gathered = option('--gather-mode')

fs.appendFileSync('calls.log', path + ' ' + device + '\\n')

if (says !== undefined) {
  process.stderr.write(says + '\\n')
  process.stdout.write(says + '\\n')
}

if (content !== null && gathered !== undefined && option('--audit-mode') === gathered) {
  fs.mkdirSync(gathered, { recursive: true })
  fs.writeFileSync(gathered + '/artifacts.json', JSON.stringify({ MainDocumentContent: content }))
}

fs.writeFileSync(option('--output-path'), '{}')
process.exit(exit)
`

/** A folder with a configuration and the stand-in for npx, removed after the test. */
function folder(context, { address = 'https://acc.sc.heerenveen.org', behaviour = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'lighthouse-test-'))

  context.after(() => rmSync(root, { force: true, recursive: true }))
  mkdirSync(join(root, '.github'))
  mkdirSync(join(root, 'bin'))
  writeFileSync(
    join(root, '.github/lighthouse.json'),
    JSON.stringify({ address, cliVersion: '13.6.0', pages, runsPerPage: 3 }),
  )
  writeFileSync(join(root, 'behaviour.json'), JSON.stringify(behaviour))
  writeFileSync(join(root, 'bin/npx'), standIn)
  chmodSync(join(root, 'bin/npx'), 0o755)

  return root
}

/** Runs the script in `root`, and gives its exit status, its output and its summary. */
function run(root, mode) {
  const summaryFile = join(root, 'summary.md')
  const env = {
    ...process.env,
    GITHUB_STEP_SUMMARY: summaryFile,
    PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}`,
  }

  return new Promise((resolve) => {
    execFile(process.execPath, [script, mode], { cwd: root, env }, (error, stdout, stderr) => {
      resolve({
        code: error === null ? 0 : error.code,
        output: `${stdout}${stderr}`,
        summary: existsSync(summaryFile) ? readFileSync(summaryFile, 'utf8') : '',
      })
    })
  })
}

const calls = (root) => readFileSync(join(root, 'calls.log'), 'utf8').trim().split('\n')
const times = (root, call) => calls(root).filter((line) => line === call).length
const commands = (output) => output.split('\n').filter((line) => line.startsWith('::'))
const moment = String.raw`\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}`

test('a run of our own pages passes the measurement and keeps its reports', async (context) => {
  const root = folder(context)
  const { code, output, summary } = await run(root, 'run')

  assert.equal(code, 0, output)
  assert.equal(readdirSync(join(root, 'lighthouse-reports')).length, 12)
  assert.equal(calls(root).length, 12)
  assert.doesNotMatch(`${output}${summary}`, /wachtpagina/)
})

test('one measurement with the wait page makes the run red, with where and when, and nothing kept', async (context) => {
  const root = folder(context, { behaviour: { '/nieuws desktop': { content: waitPage } } })
  const { code, output, summary } = await run(root, 'run')

  assert.equal(code, 1, output)
  assert.equal(existsSync(join(root, 'lighthouse-reports')), false)
  assert.match(summary, /De host stuurde zijn wachtpagina tegen bots \("One moment, please\.\.\."\)/)
  assert.match(summary, /bewaart geen cijfers/)
  assert.match(summary, new RegExp(String.raw`\| Archief, pagina 1 \| bureaublad \| ${moment} \|`))
  assert.doesNotMatch(summary, /\| Homepage \||\| mobiel \|/)
  assert.equal(commands(output).length, 1, output)
  assert.match(
    commands(output)[0],
    new RegExp(
      String.raw`^::error title=Wachtpagina van de host::De host stuurde zijn wachtpagina tegen bots .* Bij: Archief, pagina 1 \(bureaublad, ${moment} UTC\)\.$`,
    ),
  )
})

test('a page that got the wait page is not measured again on that device', async (context) => {
  const root = folder(context, { behaviour: { '/nieuws desktop': { content: waitPage } } })

  await run(root, 'run')

  assert.equal(times(root, '/nieuws desktop'), 1)
  assert.equal(times(root, '/nieuws mobile'), 3)
  assert.equal(times(root, '/ desktop'), 3)
})

test('the run names each page and device that got the wait page', async (context) => {
  const root = folder(context, { behaviour: { '/': { content: waitPage }, '/nieuws': { content: waitPage } } })
  const { output, summary } = await run(root, 'run')

  for (const where of [
    'Homepage \\| mobiel',
    'Homepage \\| bureaublad',
    'pagina 1 \\| mobiel',
    'pagina 1 \\| bureaublad',
  ]) {
    assert.match(summary, new RegExp(where))
  }

  assert.equal(calls(root).length, 4)
  assert.equal(commands(output).length, 1, output)
})

test('a measurement that fails on the wait page is not tried again', async (context) => {
  const root = folder(context, { behaviour: { '/ mobile': { content: waitPage, exit: 1 } } })
  const { code, output } = await run(root, 'run')

  assert.equal(code, 1)
  assert.equal(times(root, '/ mobile'), 1)
  assert.equal(commands(output).length, 1, output)
  assert.match(commands(output)[0], /wachtpagina/)
})

test('after the wait page, another failure adds no second reason', async (context) => {
  const root = folder(context, {
    behaviour: { '/ mobile': { content: waitPage }, '/nieuws desktop': { content: null, exit: 1 } },
  })
  const { code, output } = await run(root, 'run')
  const errors = commands(output).filter((line) => line.startsWith('::error'))

  assert.equal(code, 1)
  assert.equal(errors.length, 1, output)
  assert.match(errors[0], /wachtpagina/)
  assert.doesNotMatch(output, /faalde/)
  assert.equal(existsSync(join(root, 'lighthouse-reports')), false)
})

test('another wrong page, and a measurement that fails, get no word on the wait page', async (context) => {
  const wrong = folder(context, { behaviour: { '/': { content: notFound } } })
  const failed = folder(context, { behaviour: { '/ mobile': { content: null, exit: 1 } } })
  const passed = await run(wrong, 'run')
  const stopped = await run(failed, 'run')

  assert.equal(passed.code, 0, passed.output)
  assert.equal(stopped.code, 1)
  assert.equal(times(failed, '/ mobile'), 3)
  assert.match(stopped.output, /::error::Lighthouse faalde op https:\/\/acc\.sc\.heerenveen\.org\/ \(mobile, run 1\)/)
  assert.doesNotMatch(`${passed.output}${stopped.output}${passed.summary}${stopped.summary}`, /wachtpagina/)
})

test('a measurement that keeps no HTML fails the run at once, because nothing says which page it was', async (context) => {
  const root = folder(context, { behaviour: { '/ mobile': { content: null } } })
  const { code, output } = await run(root, 'run')

  assert.equal(code, 1)
  assert.equal(times(root, '/ mobile'), 1)
  assert.match(output, /::error::Lighthouse bewaarde de HTML van .* niet/)
})

test('what the CLI says cannot become a command to GitHub Actions', async (context) => {
  const says = '::error::from the host\n  ##[error]from the host\r::add-mask::x'
  const root = folder(context, { behaviour: { '/ mobile': { says } } })
  const { code, output } = await run(root, 'run')

  assert.equal(code, 0, output)
  assert.match(output, /from the host/)
  assert.deepEqual(commands(output.replace(/^[ \t]+/gm, '')), [])
  assert.doesNotMatch(output, /##\[/)
})

test('the steps after the measurement run only when it passed, so the wait page leaves no metrics', () => {
  for (const name of ['Measure', 'Fetch the metrics of earlier runs', 'Summarise and check']) {
    const step = workflow.split(`- name: ${name}\n`)[1].split('- name:')[0]

    assert.doesNotMatch(step, /\bif:|continue-on-error/, name)
  }
})

test('the response time says which paths got the wait page, and does not fail the run', async (context) => {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end(waitPage)
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  context.after(() => server.close())

  const root = folder(context, { address: `http://127.0.0.1:${server.address().port}` })
  const { code, output, summary } = await run(root, 'response-time')

  assert.equal(code, 0, output)
  assert.match(summary, /wachtpagina tegen bots .* bij `\/theme\.js`, `\/`, `\/nieuws`\. Daarvoor staan er geen tijden/)
  assert.doesNotMatch(summary, /\| Pad \|/)
  assert.deepEqual(commands(output), [
    '::warning title=Wachtpagina van de host::De host stuurde zijn wachtpagina tegen bots ("One moment, please...") bij /theme.js, /, /nieuws. Daarvoor zijn er geen tijden.',
  ])
})
