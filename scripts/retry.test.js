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

/** Runs retry.sh as a step does, under `bash -e`, for a command that fails `failures` times. */
function run(failures) {
  const folder = mkdtempSync(path.join(tmpdir(), 'retry-'))
  const stub = (name, body) => {
    writeFileSync(path.join(folder, name), `#!/bin/sh\n${body}\n`)
    chmodSync(path.join(folder, name), 0o755)
  }

  stub('sleep', `echo "$@" >> '${folder}/waits'`)
  stub('connect', `echo "$@" >> '${folder}/calls'\n[ "$(wc -l < '${folder}/calls')" -gt ${failures} ] || exit 255`)

  const result = spawnSync('bash', ['-e', '-c', `bash '${script}' connect 'two words' secret\necho next step`], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${folder}:${process.env.PATH}` },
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

test('a command that fails once succeeds on the second attempt, after 60 seconds', () => {
  const result = run(1)

  assert.equal(result.status, 0)
  assert.equal(result.calls.length, 2)
  assert.deepEqual(result.waits, ['60'])
  assert.match(result.stdout, /Attempt 1 of 3 failed with exit code 255/u)
  assert.match(result.stdout, /^next step$/mu)
})

test('a command that fails three times fails with its own exit code, and nothing after it runs', () => {
  const result = run(3)

  assert.equal(result.status, 255)
  assert.equal(result.calls.length, 3)
  assert.deepEqual(result.waits, ['60', '60'])

  for (const attempt of [1, 2, 3]) {
    assert.match(result.stdout, new RegExp(`Attempt ${attempt} of 3 failed`, 'u'))
  }

  assert.doesNotMatch(result.stdout, /next step|secret/u)
})

test('the deploy workflows put everything on the host through retry.sh, with a connect time-out of 30 seconds', () => {
  for (const [name, expected] of [
    ['acceptance.yml', ['rsync', 'rsync', 'ssh']],
    ['storybook.yml', ['rsync', 'rsync', 'ssh']],
  ]) {
    const workflow = readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8')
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

test('the Storybook workflow gets retry.sh on the runner and runs after a change to it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/storybook.yml', import.meta.url), 'utf8')

  assert.match(workflow, /\n {10}sparse-checkout: \|\n(?: {12}.+\n)* {12}scripts\n/u)
  assert.match(workflow, /\n {6}- scripts\/retry\.sh\n/u)
})
