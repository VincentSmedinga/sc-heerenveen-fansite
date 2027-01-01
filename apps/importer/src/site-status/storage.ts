import { readStorage } from '@fansite/shared/host-usage'
import { homedir } from 'node:os'

import type { StatusReader } from './reader.ts'

export const storageReader: StatusReader = {
  read: async ({ host }) => {
    const { limit, used } = await readStorage(host.home ?? homedir(), host.run)

    return { limit, used }
  },
  subject: 'storage',
}
