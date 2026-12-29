// Checks scripts/retry.sh, and that the deploy workflows use it for everything they put on the
// host. The script runs for real, with stubs on the PATH for the command and for sleep, so a
// test takes no minute.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

const script = path.join(import.meta.dirname, 'retry.sh')

/**
 * Runs retry.sh as a step does, under `bash -e`, for a command that fails `failures` times and
 * takes `seconds` for each attempt. The clock is a file that `date`, `sleep` and the command
 * move, so a test takes no minute.
 */
function run(failures, { env = {}, seconds = 0 } = {}) {
  const folder = mkdtempSync(path.join(tmpdir(), 'retry-'))
  const stub = (name, body) => {
    writeFileSync(path.join(folder, name), `#!/bin/sh\n${body}\n`)
    chmodSync(path.join(folder, name), 0o755)
  }

  writeFileSync(path.join(folder, 'now'), '1000')
  stub('date', `cat '${folder}/now'`)
  stub('sleep', `echo "$@" >> '${folder}/waits'\necho $(( $(cat '${folder}/now') + $1 )) > '${folder}/now'`)
  stub(
    'connect',
    `echo "$@" >> '${folder}/calls'\necho $(( $(cat '${folder}/now') + ${seconds} )) > '${folder}/now'\n[ "$(wc -l < '${folder}/calls')" -gt ${failures} ] || exit 255`,
  )

  const result = spawnSync('bash', ['-e', '-c', `bash '${script}' connect 'two words' secret\necho next step`], {
    encoding: 'utf8',
    env: { ...process.env, ...env, PATH: `${folder}:${process.env.PATH}` },
  })
  const lines = (name) => {
    try {
      return readFileSync(path.join(folder, name), 'utf8').trim().split('\n')
    } catch {
      return []
    }
  }
  const outcome = { ...result, calls: lines('calls'), waits: lines('waits') }

  rmSync(folder, { force: true, recursive: true })

  return outcome
}

test('a command that works runs once, without a wait or a line in the log', () => {
  const result = run(0)

  assert.equal(result.status, 0)
  assert.deepEqual(result.calls, ['two words secret'])
  assert.deepEqual(result.waits, [])
  assert.equal(result.stdout, 'next step\n')
})

test('a command that fails once succeeds on the second attempt, after 30 seconds', () => {
  const result = run(1)

  assert.equal(result.status, 0)
  assert.equal(result.calls.length, 2)
  assert.deepEqual(result.waits, ['30'])
  assert.match(result.stdout, /Attempt 1 failed with exit code 255\. Trying again in 30 seconds; 900 seconds left/u)
  assert.match(result.stdout, /^next step$/mu)
})

test('a command that fails for five minutes succeeds, where three attempts would have given up', () => {
  const result = run(10, { seconds: 1 })

  assert.equal(result.status, 0)
  assert.equal(result.calls.length, 11)
  assert.equal(result.waits.length, 10)
})

test('a command that keeps failing is tried until 15 minutes are over, then fails with its own exit code', () => {
  const result = run(1000, { seconds: 30 })

  // Each round takes 30 seconds for the attempt and 30 for the pause.
  assert.equal(result.status, 255)
  assert.equal(result.calls.length, 15)
  assert.equal(result.waits.length, 14)
  assert.match(result.stdout, /Attempt 14 failed with exit code 255\. Trying again in 30 seconds; 90 seconds left/u)
  assert.match(
    result.stdout,
    /::error title=Attempts used up::Attempt 15 failed with exit code 255, and the 900 seconds are over\./u,
  )
  assert.doesNotMatch(result.stdout, /next step/u)
})

test('the pause and the deadline come from the environment, and the log never names the command or its arguments', () => {
  const result = run(1000, { env: { RETRY_DEADLINE: '100', RETRY_PAUSE: '40' } })

  assert.equal(result.status, 255)
  assert.deepEqual(result.waits, ['40', '40'])
  assert.equal(result.calls.length, 3)
  assert.doesNotMatch(result.stdout, /secret|two words|connect/u)
})

test('the deploys put everything on the host through retry.sh, with a connect time-out of 30 seconds', () => {
  for (const [name, expected] of [
    // The steps of acceptance and production.
    ['actions/deploy/action.yml', ['rsync', 'rsync', 'rsync']],
    ['workflows/storybook.yml', ['rsync', 'rsync', 'ssh']],
  ]) {
    const workflow = readFileSync(new URL(`../.github/${name}`, import.meta.url), 'utf8')
    // Each command with the lines it goes on to after a backslash.
    const commands = workflow.replaceAll(/\\\n\s*/gu, '').split('\n')
    const copies = commands.filter(
      (line) => /^\s*(?:bash scripts\/retry\.sh )?rsync /u.test(line) || /^\s*(?:\S+ \S+ )?ssh .*&& touch /u.test(line),
    )

    assert.deepEqual(
      copies.map((line) => /^\s*bash scripts\/retry\.sh (rsync|ssh) /u.exec(line)?.[1]),
      expected,
      name,
    )

    for (const line of copies) {
      assert.match(line, / -o ConnectTimeout=30\b/u, name)
    }
  }
})

test('the swap of the folders goes through retry.sh, with a connect time-out of 30 seconds', () => {
  const script = readFileSync(new URL('swap-on-host.sh', import.meta.url), 'utf8').replaceAll(/\\\n\s*/gu, '')

  assert.match(script, /^bash "\$\(dirname "\$0"\)\/retry\.sh" ssh .* -o ConnectTimeout=30 /mu)
})

test('the deploy jobs stop in time, so they outlast their retries and a hung job lets go of the queue', () => {
  // The deploys of the site back up first and then retry three steps, Storybook only the steps
  // that put something on the host.
  for (const [name, job, minutes] of [
    ['acceptance.yml', 'deploy', 90],
    ['production.yml', 'deploy', 90],
    ['storybook.yml', 'deploy', 60],
  ]) {
    const workflow = readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8')
    const section = workflow.split(new RegExp(`^  ${job}:\\n`, 'mu'))[1]

    assert.match(section.split(/^ {2}\S/mu)[0], new RegExp(`^ {4}timeout-minutes: ${minutes}$`, 'mu'), name)
  }
})

test('the Storybook workflow gets retry.sh on the runner and runs after a change to it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/storybook.yml', import.meta.url), 'utf8')

  assert.match(workflow, /\n {10}sparse-checkout: \|\n(?: {12}.+\n)* {12}scripts\n/u)
  assert.match(workflow, /\n {6}- scripts\/retry\.sh\n/u)
})
