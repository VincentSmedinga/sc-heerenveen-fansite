import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { shareImage } from '#src/pages'

import { generateMetadata as fjouwer } from './fjouwer/page'
import { generateMetadata as foarsizzing } from './foarsizzing/page'
import { generateMetadata as utblinker } from './utblinker/page'

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('the metadata of the pages of the games', () => {
  it.each([
    ['foarsizzing', 'Foarsizzing', foarsizzing],
    ['utblinker', 'Útblinker', utblinker],
    ['fjouwer', 'Fjouwer', fjouwer],
  ] as const)('gives /fans/%s a description and the tags of a shared link, and stays noindex', (game, title, get) => {
    const metadata = get()
    const url = `https://sc.heerenveen.org/fans/${game}`

    expect(metadata.title).toBe(title)
    expect(metadata.description).toMatch(new RegExp(`^${title}: .*sc Heerenveen`, 'u'))
    expect(metadata.robots).toEqual({ follow: false, index: false })
    expect(metadata.alternates?.canonical).toBe(url)
    expect(metadata.openGraph).toMatchObject({
      description: metadata.description,
      images: [{ url: `https://sc.heerenveen.org${shareImage.path}` }],
      title,
      url,
    })
  })
})
