import { readMemory } from '@fansite/shared/host-usage'
import { userInfo } from 'node:os'

import type { StatusReader } from './reader.ts'

export const memoryReader: StatusReader = {
  read: async ({ host }) => {
    const { limit, used } = await readMemory(host.uid ?? userInfo().uid, host.proc)

    return { limit, used }
  },
  subject: 'memory',
}
