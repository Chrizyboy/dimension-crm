import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { behandleApi } from './api.ts'
import { baueBeleg, druckbar, strichWeg, umbrechen } from './beleg.ts'
import { belegInhalt, leseStriche, schweizerZeit, type Beleg } from './belegText.ts'
import type { Abruf, Umgebung } from './edge.ts'
import { COOKIE } from './kopf.ts'

const env: Umgebung = { PORTAL_EDGE_URL: 'https://edge.test/functions/v1/portal', PORTAL_SCHLUESSEL: 'geheim' }
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz012345'
const FASSUNG = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
const HANS = { name: 'Hans Meier', funktion: 'eigentuemer', am: '2027-01-15T13:32:00Z', weg: 'portal', kanal: 'sms' }
const BELEG: Beleg = {
  absender: 'Halora Energie',
  sprache: 'de',
  titel: 'Werkvertrag Dach und Solaranlage',
  nummer: '200031',
  fassung: 2,
  freigegeben_am: '2027-01-14T09:12:00Z',
  sha256: 'a3f1'.repeat(16),
  stand: 'unterzeichnet',
  abgeschlossen_am: '2027-01-16T23:41:00Z',
  unterzeichner: [
    HANS,
    { name: 'Sandra Meier', funktion: 'miteigentuemer', am: '2027-01-16T23:41:00Z', weg: 'papier', kanal: null },
  ],
  erklaerungen: { zustimmung: 'Ich habe den Werkvertrag gelesen.', berechtigung: 'Ich darf abschliessen.' },
}

/** Ersatz für die Edge Function: merkt sich die Anfrage und antwortet fest. */
function edge(status: number, daten: unknown) {
  const gesehen: Record<string, unknown>[] = []
  const abruf: Abruf = (_adresse, init) => {
    gesehen.push(JSON.parse(typeof init.body === 'string' ? init.body : '{}') as Record<string, unknown>)
    return Promise.resolve(new Response(JSON.stringify(daten), { status }))
  }
  return { abruf, gesehen }
}
/** Die ersten fünf Zeichen einer Datei als Text. */
const anfang = (b: Uint8Array) => String.fromCharCode(...b.slice(0, 5))
const hole = (pfad: string, kopf: Record<string, string> = { cookie: `${COOKIE}=${TOKEN}` }, methode = 'GET') =>
  new Request(`https://mein.halora.test${pfad}`, { method: methode, headers: kopf })

describe('Inhalt des Belegs', () => {
  it('nennt Fassung, Prüfsumme, Personen mit Zeit und Weg in Schweizer Zeit', () => {
    const i = belegInhalt(BELEG)
    expect(i.titel).toBe('Nachweis der Unterschrift zu Ihrem Werkvertrag')
    // 23:41 Weltzeit ist in der Schweiz schon der 17.: Der Abschlusstag darf nicht um einen Tag danebenliegen.
    // Ohne Person, die für uns unterschreibt, behauptet der Nachweis keinen Abschluss mit allen Unterschriften.
    expect(i.einleitung).toContain(
      'Auf Seite der Bauherrschaft haben alle Personen unterschrieben, zuletzt am 17.01.2027.',
    )
    expect(i.einleitung).not.toContain('abgeschlossen')
    const mitUns = belegInhalt({ ...BELEG, absender: 'Halora Energie AG', halora: 'Anna Beispiel' })
    expect(mitUns.einleitung).toContain('Alle Personen haben unterschrieben, für Halora Energie AG Anna Beispiel.')
    expect(mitUns.einleitung).toContain('seit dem 17.01.2027 abgeschlossen')
    expect(i.abschnitte[0]?.zeilen).toEqual([
      { name: 'Vertrag', text: 'Werkvertrag Dach und Solaranlage' },
      { name: 'Nummer', text: '200031' },
      { name: 'Fassung', text: '2, freigegeben am 14.01.2027' },
      { name: 'Prüfsumme (SHA-256)', text: Array(16).fill('a3f1').join(' ') },
    ])
    expect(i.abschnitte[1]?.zeilen).toEqual([
      { name: 'Hans Meier (Eigentümer)', text: 'am 15.01.2027 um 14.32 Uhr im Kundenportal, mit einem Code per SMS' },
      { name: 'Sandra Meier (Miteigentümer)', text: 'auf Papier unterschrieben, erfasst am 17.01.2027' },
    ])
    expect(i.abschnitte[2]?.zeilen.map((z) => z.text)).toEqual([
      '«Ich habe den Werkvertrag gelesen.»',
      '«Ich darf abschliessen.»',
    ])
    expect(i.dateiname).toBe('halora-nachweis-unterschrift-200031.pdf')
  })

  it('sagt ehrlich, wer noch fehlt, und lässt den Wortlaut weg, wenn es keinen aus dem Portal gibt', () => {
    const i = belegInhalt({
      ...BELEG,
      sprache: 'fr',
      stand: 'teil',
      abgeschlossen_am: null,
      erklaerungen: null,
      nummer: '../../etc"x',
      unterzeichner: [HANS, { name: 'Sandra Meier', funktion: 'unbekannt', am: null }],
    })
    expect(i.einleitung).toContain('Il manque encore la signature de Sandra Meier.')
    expect(i.abschnitte).toHaveLength(2)
    expect(i.abschnitte[1]?.zeilen[1]).toEqual({ name: 'Sandra Meier', text: 'en attente' })
    expect(i.abschnitte[1]?.zeilen[0]?.text).toBe(
      'le 15.01.2027 à 14 h 32 dans l’espace client, avec un code reçu par SMS',
    )
    // Der Dateiname kommt in einen Kopf der Antwort: nur Buchstaben, Ziffern und Bindestrich.
    expect(i.dateiname).toBe('halora-preuve-signature-etcx.pdf')
  })

  it('rechnet Sommerzeit richtig und übersteht ein kaputtes Datum', () => {
    expect(schweizerZeit('2027-07-01T22:30:00Z')).toEqual({ tag: '02.07.2027', zeit: '0.30' })
    expect(schweizerZeit('kein Datum')).toEqual({ tag: '', zeit: '' })
    expect(schweizerZeit(null)).toEqual({ tag: '', zeit: '' })
  })
})

describe('Beleg als PDF', () => {
  it('ersetzt Zeichen, die die Schrift nicht kennt, statt zu scheitern', () => {
    const kann = (z: string) => z.charCodeAt(0) < 256
    expect(druckbar('Kovačević\u202fZoë  →', kann)).toBe('Kovacevic Zoë ?')
  })

  it('zeigt die Unterschrift von Hand nur, wenn es wirklich Striche im Feld sind', async () => {
    const striche = [
      [40, 200, 120, 80, 200, 220, 300, 60],
      [500, 150, 620, 150],
    ]
    const mit = { ...BELEG, unterzeichner: [{ ...HANS, zeichnung: { striche } }] }
    expect(belegInhalt(mit).abschnitte[1]?.zeilen).toEqual([
      {
        name: 'Hans Meier (Eigentümer)',
        text: 'am 15.01.2027 um 14.32 Uhr im Kundenportal von Hand unterschrieben und mit einem Code per SMS bestätigt',
        striche,
      },
    ])
    expect(strichWeg(striche[0] ?? [])).toBe('M40 200 Q120 80 160 150 Q200 220 250 140 L300 60')
    // Text, Kommazahlen, Werte ausserhalb des Felds oder ein einzelner Punkt sind keine Unterschrift.
    for (const falsch of [null, {}, { striche: 'x' }, { striche: [[1, 2]] }, { striche: [[1, 2, 3.5, 4]] }])
      expect(leseStriche(falsch)).toEqual([])
    expect(leseStriche({ striche: [[0, 0, 1001, 10]] })).toEqual([])
    expect(leseStriche({ striche: [[0, 0, 10, 401]] })).toEqual([])
    expect(leseStriche({ striche: [['<script>', 0, 10, 10]] })).toEqual([])
    // Mit Unterschrift bleibt es eine Seite, und die Datei ist grösser als ohne.
    const pdf = await baueBeleg(mit)
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1)
    expect(pdf.length).toBeGreaterThan((await baueBeleg({ ...BELEG, unterzeichner: [HANS] })).length)
    // Auf Papier unterschrieben: keine Zeichnung auf dem Beleg, auch wenn eine mitkäme.
    const papier = { ...BELEG, unterzeichner: [{ ...HANS, weg: 'papier', zeichnung: { striche } }] }
    expect(belegInhalt(papier).abschnitte[1]?.zeilen[0]).not.toHaveProperty('striche')
  })

  it('bricht nach Breite um und teilt überlange Wörter', () => {
    const misst = (t: string) => t.length
    expect(umbrechen('eins zwei drei vier', 9, misst)).toEqual(['eins zwei', 'drei vier'])
    expect(umbrechen('a3f1a3f1a3f1 ende', 5, misst)).toEqual(['a3f1a', '3f1a3', 'f1', 'ende'])
  })

  it('ist eine Seite A4, trägt Titel und Sprache und ist bei gleichen Tatsachen dieselbe Datei', async () => {
    const eins = await baueBeleg(BELEG)
    const zwei = await baueBeleg(BELEG)
    expect(Array.from(eins)).toEqual(Array.from(zwei))
    expect(anfang(eins)).toBe('%PDF-')
    const pdf = await PDFDocument.load(eins, { updateMetadata: false })
    expect(pdf.getPageCount()).toBe(1)
    expect(pdf.getTitle()).toBe('Nachweis der Unterschrift zu Ihrem Werkvertrag')
    expect(pdf.getCreationDate()?.toISOString()).toBe('2027-01-16T23:41:00.000Z')
    // Auch mit Namen ausserhalb der Schrift und sehr langen Texten entsteht ein Beleg.
    const schwierig = await baueBeleg({
      ...BELEG,
      titel: 'Werkvertrag '.repeat(40),
      unterzeichner: [{ name: 'Đorđe Kovačević 😀', am: '2027-01-15T13:32:00Z', weg: 'portal', kanal: 'mail' }],
    })
    expect((await PDFDocument.load(schwierig)).getPageCount()).toBe(1)
  })
})

describe('GET /api/beleg.pdf', () => {
  it('liefert das PDF zum Herunterladen und fragt die Edge Function nur mit Sitzung und Fassung', async () => {
    const e = edge(200, { ok: true, beleg: BELEG })
    const r = await behandleApi(hole(`/api/beleg.pdf?f=${FASSUNG}`), env, e.abruf)
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/pdf')
    expect(r.headers.get('content-disposition')).toBe('attachment; filename="halora-nachweis-unterschrift-200031.pdf"')
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(r.headers.get('x-content-type-options')).toBe('nosniff')
    expect(anfang(new Uint8Array(await r.arrayBuffer()))).toBe('%PDF-')
    expect(e.gesehen).toEqual([{ aktion: 'beleg', token: TOKEN, fassung: FASSUNG }])
  })

  it('ohne Sitzung, mit fremder Kennung oder vor der Bestätigung gibt es nichts', async () => {
    const e = edge(200, { ok: true, beleg: BELEG })
    expect((await behandleApi(hole(`/api/beleg.pdf?f=${FASSUNG}`, {}), env, e.abruf)).status).toBe(401)
    expect((await behandleApi(hole('/api/beleg.pdf?f=../../geheim'), env, e.abruf)).status).toBe(404)
    expect((await behandleApi(hole(`/api/beleg.pdf?f=${FASSUNG}`, undefined, 'POST'), env, e.abruf)).status).toBe(405)
    expect(e.gesehen).toHaveLength(0)

    const fehlt = await behandleApi(
      hole(`/api/beleg.pdf?f=${FASSUNG}`),
      env,
      edge(404, { ok: false, fehler: 'beleg' }).abruf,
    )
    expect(fehlt.status).toBe(404)
    expect(await fehlt.json()).toEqual({ ok: false, fehler: 'beleg' })
    const fremd = await behandleApi(
      hole(`/api/beleg.pdf?f=${FASSUNG}`),
      env,
      edge(404, { ok: false, fehler: 'dokument' }).abruf,
    )
    expect(await fremd.json()).toEqual({ ok: false, fehler: 'dokument' })
  })

  it('abgelaufene Sitzung löscht das Cookie, eine kaputte Antwort wird kein leeres PDF', async () => {
    const weg = await behandleApi(
      hole(`/api/beleg.pdf?f=${FASSUNG}`),
      env,
      edge(401, { ok: false, fehler: 'sitzung' }).abruf,
    )
    expect(weg.status).toBe(401)
    expect(weg.headers.get('set-cookie')).toContain('Max-Age=0')
    const kaputt = await behandleApi(hole(`/api/beleg.pdf?f=${FASSUNG}`), env, edge(200, { ok: true }).abruf)
    expect(kaputt.status).toBe(502)
  })
})
