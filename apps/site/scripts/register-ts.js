// Lets plain Node run a command that reads the code of the pages: it adds the `.ts` that an
// import such as `./database` or `#src/archive` leaves out, as Next.js and Vitest do. Node
// takes the types away itself. A file with JSX can't run this way.
//
//   node --import ./scripts/register-ts.js src/introductions-command.ts
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (!/^(?:\.|#src\/)/u.test(specifier)) {
        throw error
      }

      return nextResolve(`${specifier}.ts`, context)
    }
  },
})
