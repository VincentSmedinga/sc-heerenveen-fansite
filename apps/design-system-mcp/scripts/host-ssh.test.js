import { afterEach, describe, expect, it } from 'vitest'

import { fakeSsh, runnerAddress } from './fake-ssh.js'
import { failedAt, logRunnerAddress, run } from './host-ssh.js'

describe('the address of the runner in the log', () => {
  const fakes = []

  function fake(options) {
    const ssh = fakeSsh(options)

    fakes.push(ssh)

    return ssh
  }

  async function logged(env) {
    const lines = []

    await logRunnerAddress({ env, key: 'a_key', log: (line) => lines.push(line) })

    return lines
  }

  afterEach(() => {
    for (const ssh of fakes.splice(0)) {
      ssh.remove()
    }
  })

  it('is the one the host sees, asked over SSH as the steps of the workflows connect', async () => {
    const ssh = fake()

    await expect(logged(ssh.env)).resolves.toEqual([
      `The runner reaches the host over SSH from the address ${runnerAddress}.`,
    ])
    expect(ssh.calls()).toContain(
      [
        ...['-p', '26', '-i', `${ssh.env.HOME}/.ssh/a_key`, '-o', 'IdentitiesOnly=yes'],
        ...['-o', 'StrictHostKeyChecking=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10'],
        'acct1234@host.example',
      ].join('\n'),
    )
  })

  it('may be an IPv6 address, after other lines of the host', async () => {
    const ssh = fake({ lines: "echo 'Welcome'\necho '2001:db8::7 51000 2001:db8::1 26'\n" })

    await expect(logged(ssh.env)).resolves.toEqual([
      'The runner reaches the host over SSH from the address 2001:db8::7.',
    ])
  })

  it('is unknown when SSH fails, with the reason and without the account name or a command', async () => {
    const ssh = fake({
      lines: "printf '::add-mask::x\\nacct1234@host.example: ##[error] Set-Cookie: id=secret-value\\n' >&2\nexit 255\n",
    })
    const [line, ...rest] = await logged(ssh.env)

    expect(rest).toEqual([])
    expect(line).toMatch(/^The address of the runner is unknown: ssh: exit code 255, /)
    expect(line).toContain('…@host.example')
    expect(line).not.toMatch(/acct1234|secret-value|::|##\[|\n/)
  })

  it('is unknown when the answer holds no address, and the answer stays out of the log', async () => {
    const ssh = fake({ lines: "echo '::stop-commands::acct1234'\n" })

    await expect(logged(ssh.env)).resolves.toEqual([
      'The address of the runner is unknown: its answer holds no IP address.',
    ])
  })

  it.each(['SSH_HOST', 'SSH_USER'])('is not asked without %s, and says so', async (name) => {
    const ssh = fake()

    await expect(logged({ ...ssh.env, [name]: '' })).resolves.toEqual([
      'The address of the runner is unknown: SSH_HOST or SSH_USER is not set.',
    ])
    expect(ssh.calls()).toBe('')
  })

  it('says when a command did not end in time', async () => {
    await expect(run('sleep', ['5'], { env: process.env, timeout: 100 })).resolves.toMatchObject({
      problem: 'sleep: no end within 0.1 seconds',
    })
  })

  it('comes with the time in UTC', () => {
    const before = Date.now()
    const time = /^The check failed at (\S+Z) \(UTC\)\.$/.exec(failedAt())?.[1]

    expect(Date.parse(time)).toBeGreaterThanOrEqual(before)
    expect(Date.parse(time)).toBeLessThanOrEqual(Date.now())
  })
})
