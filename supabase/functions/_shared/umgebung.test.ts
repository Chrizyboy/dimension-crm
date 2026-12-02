import { afterEach, describe, expect, it } from 'vitest'

import { websiteSchluessel } from './umgebung.ts'

describe('websiteSchluessel', () => {
  afterEach(() => {
    delete process.env.ANFRAGE_SCHLUESSEL
    delete process.env.STOERUNG_SCHLUESSEL
  })

  it('nimmt den eigenen Schlüssel zuerst', () => {
    process.env.ANFRAGE_SCHLUESSEL = 'a'
    process.env.STOERUNG_SCHLUESSEL = 's'
    expect(websiteSchluessel()).toBe('a')
  })

  it('fällt auf den Schlüssel der Störungsmeldungen zurück', () => {
    process.env.ANFRAGE_SCHLUESSEL = ' '
    process.env.STOERUNG_SCHLUESSEL = 's'
    expect(websiteSchluessel()).toBe('s')
  })

  it('ohne beide nicht eingerichtet', () => {
    expect(websiteSchluessel()).toBeUndefined()
  })
})
