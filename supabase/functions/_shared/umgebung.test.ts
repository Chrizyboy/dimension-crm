import { afterEach, describe, expect, it } from 'vitest'

import { websiteMandant, websiteSchluessel } from './umgebung.ts'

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

describe('websiteMandant', () => {
  afterEach(() => {
    delete process.env.HALORA_WEBSITE_SCHLUESSEL
  })

  it('Schlüssel der Halora-Website führt ins Mandat Halora', () => {
    process.env.HALORA_WEBSITE_SCHLUESSEL = 'h'
    expect(websiteMandant('h', 'd')).toBe('halora')
    expect(websiteMandant('d', 'd')).toBe('dimension')
    expect(websiteMandant('x', 'd')).toBeNull()
  })

  it('ohne Halora-Schlüssel wie bisher', () => {
    expect(websiteMandant('d', 'd')).toBe('dimension')
    expect(websiteMandant('h', 'd')).toBeNull()
    expect(websiteMandant('d', undefined)).toBe('nicht_eingerichtet')
  })
})
