import { describe, expect, it } from 'vitest'
import { behandleApi } from './api.ts'
import type { Abruf, Umgebung } from './edge.ts'
import { baueKalender } from './kalender.ts'
import { COOKIE } from './kopf.ts'

const env: Umgebung = { PORTAL_EDGE_URL: 'https://edge.test/functions/v1/portal', PORTAL_SCHLUESSEL: 'geheim' }
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz012345'
const ID = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
const TERMIN = {
  id: ID,
  am: '2027-01-12T13:00:00+00:00',
  dauer_min: 90,
  mit: 'Loris Pisciotta',
  ort: 'Sonnenweg 8, 5630 Muri',
}

/** Ersatz für die Edge Function mit fester Antwort. */
const edge =
  (status: number, daten: unknown): Abruf =>
  () =>
    Promise.resolve(new Response(JSON.stringify(daten), { status }))
const hole = (pfad: string, kopf: Record<string, string> = { cookie: `${COOKIE}=${TOKEN}` }, methode = 'GET') =>
  new Request(`https://mein.halora.test${pfad}`, { method: methode, headers: kopf })

describe('Kalender-Datei zum Termin', () => {
  it('nennt Beginn, Ende, Ort und wer kommt, in Weltzeit und mit fester Kennung', () => {
    const datei = baueKalender(
      TERMIN,
      { sprache: 'de', absender: 'Halora Energie', host: 'mein.halora.ch' },
      new Date('2027-01-05T08:00:00Z'),
    )
    expect(datei?.split('\r\n')).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Halora//Mein Halora//DE',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${ID}-20270112T130000Z@mein.halora.ch`,
      'DTSTAMP:20270105T080000Z',
      'DTSTART:20270112T130000Z',
      'DTEND:20270112T143000Z',
      'SUMMARY:Termin mit Halora Energie',
      'LOCATION:Sonnenweg 8\\, 5630 Muri',
      'DESCRIPTION:Bei Ihnen zu Hause\\, mit Loris Pisciotta.',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ])
  })

  it('schreibt Französisch, entschärft fremde Texte und bricht lange Zeilen um', () => {
    const datei = baueKalender(
      { ...TERMIN, mit: 'A;B\nEND:VEVENT', ort: `Chemin de l’Église ${'très '.repeat(20)}long 12, 1630 Bulle` },
      { sprache: 'fr', absender: 'Halora', host: 'mein.halora.ch' },
    )
    expect(datei).toContain('SUMMARY:Rendez-vous avec Halora')
    expect(datei).toContain('DESCRIPTION:Chez vous\\, avec A\\;B\\nEND:VEVENT.')
    // Ein eingeschleuster Zeilenumbruch darf keine eigene Zeile werden.
    expect(datei?.split('\r\n').filter((z) => z === 'END:VEVENT')).toHaveLength(1)
    for (const zeile of datei?.split('\r\n') ?? [])
      expect(new TextEncoder().encode(zeile).length).toBeLessThanOrEqual(75)
    expect(baueKalender({ ...TERMIN, am: 'irgendwann' }, { sprache: 'de', absender: 'Halora', host: 'x' })).toBeNull()
  })

  it('liefert die Datei nur mit Sitzung und nur für einen eigenen Termin', async () => {
    const sicht = { ok: true, sicht: { termine: [TERMIN], absender: 'Halora Energie', person: { sprache: 'de' } } }
    const r = await behandleApi(hole(`/api/termin.ics?t=${ID}`), env, edge(200, sicht))
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('text/calendar; charset=utf-8')
    expect(r.headers.get('content-disposition')).toContain('halora-termin.ics')
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.text()).toContain('DTSTART:20270112T130000Z')

    expect((await behandleApi(hole(`/api/termin.ics?t=${ID}`, {}), env, edge(200, sicht))).status).toBe(401)
    const fremd = '11111111-1111-4111-8111-111111111111'
    expect((await behandleApi(hole(`/api/termin.ics?t=${fremd}`), env, edge(200, sicht))).status).toBe(404)
    expect((await behandleApi(hole('/api/termin.ics?t=x'), env, edge(200, sicht))).status).toBe(404)
    expect((await behandleApi(hole(`/api/termin.ics?t=${ID}`, undefined, 'POST'), env, edge(200, sicht))).status).toBe(
      405,
    )
    const weg = await behandleApi(hole(`/api/termin.ics?t=${ID}`), env, edge(401, { ok: false, fehler: 'sitzung' }))
    expect(weg.status).toBe(401)
    expect(weg.headers.get('set-cookie')).toContain('Max-Age=0')
  })
})
