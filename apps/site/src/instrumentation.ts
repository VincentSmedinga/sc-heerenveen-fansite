// Next.js calls this once when the server starts, and answers no request until it is done. The
// work lives in its own file, so the Edge build doesn't see the Node API it uses.
export async function register() {
  if (process.env['NEXT_RUNTIME'] === 'nodejs') {
    const { checkEnv, prepareDatabaseOnStart } = await import('./instrumentation-node')
    const { startSlowWatch } = await import('./slow-watch')

    // Before the migrations: a request that waits for them is measured too.
    startSlowWatch()

    await prepareDatabaseOnStart(checkEnv())
  }
}
