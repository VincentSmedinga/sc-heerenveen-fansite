import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { writeSlowLog } from './slow-log.ts'

let lines: string[]

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-31T01:02:03.004Z'))
  delete (globalThis as { fansiteSlowLog?: unknown }).fansiteSlowLog
  lines = []
  vi.spyOn(process.stderr, 'write').mockImplementation((line) => {
    lines.push(String(line))

    return true
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('writeSlowLog', () => {
  it('starts each line with the time in UTC to the millisecond and the process number', () => {
    writeSlowLog('query 1200 ms')

    expect(lines).toEqual([`2026-12-31T01:02:03.004Z [pid ${process.pid}] slow: query 1200 ms\n`])
  })

  it('writes at most 30 lines a minute, then one with the number it skipped', () => {
    for (let index = 0; index < 45; index += 1) writeSlowLog(`line ${index}`)

    expect(lines).toHaveLength(30)

    vi.advanceTimersByTime(60_000)

    expect(lines).toHaveLength(31)
    expect(lines[30]).toContain('skipped 15 lines')

    writeSlowLog('after')

    expect(lines).toHaveLength(32)
    expect(lines[31]).toContain('after')
  })

  it('does not throw when stderr fails', () => {
    vi.mocked(process.stderr.write).mockImplementation(() => {
      throw new Error('closed')
    })

    expect(() => writeSlowLog('query 1200 ms')).not.toThrow()
  })
})
