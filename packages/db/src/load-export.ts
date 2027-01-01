// Streams the output of `backup.mjs export` into a database client, without a file in between.
// `pnpm db:pull-acceptance` and `pnpm db:pull-production` (database-copy.ts) do it from the
// host to the owner's computer, and refresh-acceptance.ts does it on the host, from production
// to acceptance. It has no `import.meta.main` block, and neither may what it imports:
// refresh-acceptance.ts is bundled into one file, where such a block would run.
import { type ChildProcess, spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'

import { exportCompletionMarker, watch } from './backup.ts'

/** A running export: its first chunk has arrived, so the database that made it answered. */
export type RunningExport = Awaited<ReturnType<typeof openExport>>

/**
 * Loads an export into a database client that reads the dump from its standard input. It
 * rejects when the source or the client fails, and when the dump ends without the line that
 * says it is complete. The caller decides what to do with the half database.
 */
export async function loadExport(
  source: NonNullable<RunningExport>,
  command: string,
  args: string[],
  howToFix: string,
  cwd?: string,
) {
  const client = spawn(command, args, { cwd, stdio: ['pipe', 'ignore', 'pipe'] })
  const loaded = watch(client, command, howToFix)
  let tail = ''

  async function* received() {
    for (let next: IteratorResult<Buffer> = source.first; next.done !== true; next = await source.chunks.next()) {
      tail = (tail + next.value.toString('latin1')).slice(-200)

      yield next.value
    }
  }

  const piped = pipeline(received, client.stdin)
  let sourceStopped = false
  let stoppedByUs = false
  // A client that stops early reads no more, and then the source would wait for ever with a
  // dump nobody takes. So the source is stopped as soon as the client or the pipe fails.
  const stopSource = () => {
    if (!sourceStopped) {
      stoppedByUs = true
      source.stop()
    }
  }

  source.done.then(
    () => (sourceStopped = true),
    () => (sourceStopped = true),
  )
  loaded.catch(stopSource)
  piped.catch(stopSource)

  const [sent, ended, pipe] = await Promise.allSettled([source.done, loaded, piped])

  // A source that failed by itself comes first: the client and the pipe fail because of it. A
  // source that we stopped says nothing useful: then the client says what went wrong.
  for (const result of stoppedByUs ? [ended, pipe, sent] : [sent, ended, pipe]) {
    if (result.status === 'rejected') throw result.reason
  }

  if (!tail.includes(exportCompletionMarker)) {
    throw new Error('The dump stopped before its last line, so the copy is not complete.')
  }
}

/**
 * Takes a process that writes an export to its standard output, and waits for the first chunk.
 * A process that fails before it writes anything makes this reject, so the caller changes
 * nothing. `command` names the program and `howToFix` says what to do when it is not there.
 */
export async function openExport(child: ChildProcess, command: string, howToFix: string) {
  const stdout = child.stdout

  if (stdout === null) {
    throw new Error(`${command} has no standard output.`)
  }

  const done = watch(child, command, howToFix)

  // What the source sends is read first. A failure is handled when it gets its turn.
  done.catch(() => {})

  const chunks = stdout[Symbol.asyncIterator]() as AsyncIterator<Buffer>
  const first = await chunks.next()

  if (first.done === true) {
    await done

    return undefined
  }

  return {
    chunks,
    done,
    first,
    stop() {
      child.kill()
      // What it sent and nobody read would keep it from closing.
      stdout.destroy()
    },
  }
}
