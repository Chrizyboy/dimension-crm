import { PDFDocument } from 'pdf-lib'
import { beforeEach, describe, expect, it } from 'vitest'
import { leseFelder } from '../../src/services/haloraPdf/unterschriftFelder.ts'
import { behandleApi } from './api.ts'
import type { Abruf, Umgebung } from './edge.ts'
import { COOKIE } from './kopf.ts'
import { pruefBild } from './pruefBild.ts'

// Ersatz für Edge Function und Speicher: dieselbe Abfolge wie im Betrieb, alle Namen und Zahlen erfunden.
const env: Umgebung = { PORTAL_EDGE_URL: 'https://edge.test/functions/v1/portal', PORTAL_SCHLUESSEL: 'geheim' }
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz012345'
const OFFERTE = '22222222-2222-4222-8222-222222222222'
const WERKVERTRAG = '55555555-5555-4555-8555-555555555555'
const FASSUNG = '44444444-4444-4444-8444-000000000001'
const PFAD = 'halora/werkvertrag/55555555-1.pdf'
const FERTIG = `halora/unterschrieben/${FASSUNG}.pdf`

const zeile = {
  id: WERKVERTRAG,
  nummer: 'H-2027-0042',
  status: 'erstellt',
  sprache: 'de',
  version: 1,
  betrag_rappen: 4_849_250,
  erstellt_datum: '2027-01-14',
  offerte_id: OFFERTE,
  projekt_id: null,
  kontakt_id: '66666666-6666-4666-8666-666666666666',
  name: 'Hans Meier',
  kundennummer: 10042,
  anrede: 'Herr',
  vorname: 'Hans',
  nachname: 'Meier',
  email: 'hans.meier@test.local',
  kontakt_strasse: 'Sonnenweg 8',
  kontakt_plz: '5630',
  kontakt_ort: 'Muri',
  objekt_strasse: 'Sonnenweg 8',
  objekt_plz: '5630',
  objekt_ort: 'Muri',
  firma_name: 'Halora Energie AG',
  firma_strasse: 'Aarauerstrasse 7',
  firma_plz: '5630',
  firma_ort: 'Muri',
  offerte_nummer: 'H-2027-0042',
  titel: 'Solaranlage',
  leistung_kwp: 9.9,
  anzahl_module: 22,
  wechselrichter: 'Wechselrichter 10 kW',
  standort: 'muri',
  angaben: { gewaehlt: ['Batteriespeicher 10 kWh'], zahlung: { kondition: '70_30' } },
  zahlungsplan: [
    { bezeichnung: '70 % Material, bei Vertragsunterzeichnung', betrag_rappen: 3_394_500 },
    { bezeichnung: '30 % nach Inbetriebnahme', betrag_rappen: 1_454_750 },
  ],
}
const daten = {
  mandant: 'halora',
  unterzeichner: 'Max Muster',
  einstellung: {
    mandate: { halora: { firma: 'Halora Energie AG', marke: 'halora', adresse: 'Aarauerstrasse 7, 5630 Muri' } },
  },
  stueckliste: [
    { gruppe: 'Solarstromanlage', bezeichnung: 'Solarmodul 450 W', menge: 22, einheit: 'St.', optional: false },
    { gruppe: 'Speicher', bezeichnung: 'Batteriespeicher 10 kWh', menge: 1, einheit: 'St.', optional: true },
    { gruppe: 'Speicher', bezeichnung: 'Batteriespeicher 15 kWh', menge: 1, einheit: 'St.', optional: true },
  ],
  zeile,
}

/** Was der Ersatz gerade weiss und was er gesehen hat. */
let welt: {
  speicher: Map<string, Uint8Array>
  aktionen: Record<string, unknown>[]
  vorbereiten: [number, Record<string, unknown>] | null
  freigeben: [number, Record<string, unknown>] | null
  unterzeichnet: boolean
  speicherKaputt: boolean
  bildWeg: boolean
  bildGeholt: number
}
beforeEach(() => {
  welt = {
    speicher: new Map(),
    aktionen: [],
    vorbereiten: null,
    freigeben: null,
    unterzeichnet: false,
    speicherKaputt: false,
    bildWeg: false,
    bildGeholt: 0,
  }
})

/** Eine Datei aus dem Ersatz-Speicher; fehlt sie, scheitert der Test hier mit klarem Grund. */
function datei(pfad: string): Uint8Array {
  const d = welt.speicher.get(pfad)
  if (!d) throw new Error(`nicht im Speicher: ${pfad}`)
  return d
}

const lesen = (pfad: string) => `https://edge.test/storage/v1/object/sign/${pfad}?token=x`
const ablegen = (pfad: string) => `https://edge.test/storage/v1/object/upload/sign/portal/${pfad}?token=x`

function edge(a: Record<string, unknown>): [number, Record<string, unknown>] {
  welt.aktionen.push(a)
  if (a.aktion === 'vertrag_vorbereiten')
    return (
      welt.vorbereiten ?? [200, { ok: true, fertig: false, werkvertrag_id: WERKVERTRAG, upload: ablegen(PFAD), daten }]
    )
  if (a.aktion === 'vertrag_freigeben') return welt.freigeben ?? [200, { ok: true, fassung_id: FASSUNG }]
  if (a.aktion === 'vertrag_unterschrieben') {
    if (!welt.unterzeichnet) return [404, { ok: false, fehler: 'beleg' }]
    const da = welt.speicher.has(FERTIG)
    return [
      200,
      {
        ok: true,
        nummer: 'H-2027-0042',
        sprache: 'de',
        ort: 'Muri',
        unterschriften: [
          {
            name: 'Hans Meier',
            am: '2027-01-14T09:30:00Z',
            weg: 'portal',
            kanal: 'sms',
            zeichnung: { striche: [[40, 200, 300, 60]] },
          },
        ],
        halora: {
          name: 'Max Muster',
          am: '2027-01-14T09:30:00Z',
          bild_url: da || welt.bildWeg ? null : lesen('unterschriften/beispiel/unterschrift.png'),
        },
        fertig_url: da ? lesen(`portal/${FERTIG}`) : null,
        fassung_url: da ? null : lesen(`portal/${PFAD}`),
        upload: da ? null : ablegen(FERTIG),
      },
    ]
  }
  if (a.aktion === 'unterschreiben') return ((welt.unterzeichnet = true), [200, { ok: true, stand: 'unterzeichnet' }])
  return [404, { ok: false, fehler: 'aktion' }]
}

const abruf: Abruf = (adresse, init) => Promise.resolve(antwortAuf(adresse, init))

function antwortAuf(adresse: string, init: RequestInit): Response {
  const u = new URL(adresse)
  if (u.pathname === '/functions/v1/portal') {
    const [status, antwort] = edge(JSON.parse(init.body as string) as Record<string, unknown>)
    return new Response(JSON.stringify(antwort), { status })
  }
  if (init.method === 'PUT') {
    const name = u.pathname.replace('/storage/v1/object/upload/sign/portal/', '')
    if (welt.speicherKaputt || welt.speicher.has(name)) return new Response('', { status: 400 })
    welt.speicher.set(name, new Uint8Array(init.body as ArrayBuffer))
    return new Response('{}', { status: 200 })
  }
  if (u.pathname.endsWith('/unterschriften/beispiel/unterschrift.png')) {
    // Erfundene Unterschrift mit erfundenem Namen: echte Unterschriften kommen nie in dieses Repository.
    welt.bildGeholt++
    return new Response(pruefBild().slice().buffer)
  }
  const gefunden = welt.speicher.get(u.pathname.replace('/storage/v1/object/sign/portal/', ''))
  return gefunden ? new Response(gefunden.slice().buffer) : new Response('', { status: 404 })
}

function anfrage(pfad: string, koerper?: unknown, kopf: Record<string, string> = {}): Request {
  return new Request(`https://mein.halora.test${pfad}`, {
    method: koerper === undefined ? 'GET' : 'POST',
    headers: { origin: 'https://mein.halora.test', 'x-mein-halora': '1', cookie: `${COOKIE}=${TOKEN}`, ...kopf },
    body: koerper === undefined ? undefined : JSON.stringify(koerper),
  })
}
const erstellen = (kopf: Record<string, string> = {}) =>
  behandleApi(
    anfrage('/api/vertrag-erstellen', { id: crypto.randomUUID(), fassung: OFFERTE, auswahl: ['a000000001'] }, kopf),
    env,
    abruf,
  )
const antwort = async (r: Response) => (await r.json()) as Record<string, unknown>

describe('Portal-Server: Werkvertrag aus der Auswahl', () => {
  it('zeichnet den Vertrag, legt ihn ab und lässt daraus die Fassung zum Unterschreiben machen', async () => {
    const r = await erstellen()
    expect(r.status).toBe(200)
    expect(await antwort(r)).toEqual({ ok: true, fassung: FASSUNG })

    const pdf = datei(PFAD)
    const doc = await PDFDocument.load(pdf)
    // Beide Unterschriftsfelder stehen als Stichwort im Dokument: dort kommen später die Unterschriften hin.
    expect(leseFelder(doc.getKeywords()).map((f) => f.feld)).toEqual([0, 1])

    const [vor, frei] = welt.aktionen
    expect(vor).toMatchObject({
      aktion: 'vertrag_vorbereiten',
      token: TOKEN,
      fassung: OFFERTE,
      auswahl: ['a000000001'],
    })
    // Die Prüfsumme gehört genau zu der abgelegten Datei.
    const summe = new Uint8Array(await crypto.subtle.digest('SHA-256', pdf.slice().buffer))
    expect(frei).toMatchObject({
      aktion: 'vertrag_freigeben',
      werkvertrag: WERKVERTRAG,
      bytes: pdf.length,
      sha256: Array.from(summe, (b) => b.toString(16).padStart(2, '0')).join(''),
    })
  })

  it('zeichnet nichts neu, wenn dieselbe Sendung schon eine Fassung hat', async () => {
    welt.vorbereiten = [200, { ok: true, fertig: true, fassung_id: FASSUNG, werkvertrag_id: WERKVERTRAG }]
    expect(await antwort(await erstellen())).toEqual({ ok: true, fassung: FASSUNG })
    expect(welt.speicher.size).toBe(0)
    expect(welt.aktionen).toHaveLength(1)
  })

  it('gibt Ablehnungen der Datenbank weiter und legt dann nichts ab', async () => {
    welt.vorbereiten = [409, { ok: false, fehler: 'geaendert' }]
    const r = await erstellen()
    expect([r.status, await antwort(r)]).toEqual([409, { ok: false, fehler: 'geaendert' }])
    welt.vorbereiten = [409, { ok: false, fehler: 'vertrag_besteht' }]
    expect((await antwort(await erstellen())).fehler).toBe('vertrag_besteht')
    expect(welt.speicher.size).toBe(0)
  })

  it('gibt nichts frei, wenn die Datei nicht im Speicher ankam', async () => {
    welt.speicherKaputt = true
    const r = await erstellen()
    expect([r.status, await antwort(r)]).toEqual([502, { ok: false, fehler: 'speicher' }])
    expect(welt.aktionen.map((a) => a.aktion)).toEqual(['vertrag_vorbereiten'])
  })

  it('legt nur beim eigenen Dienst ab, nie an einer fremden Adresse', async () => {
    welt.vorbereiten = [
      200,
      {
        ok: true,
        fertig: false,
        werkvertrag_id: WERKVERTRAG,
        upload: 'https://boese.test/storage/v1/object/upload/sign/portal/x',
        daten,
      },
    ]
    expect((await erstellen()).status).toBe(502)
    expect(welt.aktionen).toHaveLength(1)
  })

  it('verlangt Anmeldung und die eigene Herkunft', async () => {
    expect((await erstellen({ cookie: '' })).status).toBe(401)
    expect((await erstellen({ origin: 'https://boese.test' })).status).toBe(403)
    expect(welt.aktionen).toHaveLength(0)
  })
})

describe('Portal-Server: unterschriebener Werkvertrag', () => {
  const holen = () => behandleApi(anfrage(`/api/werkvertrag.pdf?f=${FASSUNG}`), env, abruf)

  it('gibt es erst nach der Unterschrift', async () => {
    await erstellen()
    const r = await holen()
    expect([r.status, await antwort(r)]).toEqual([404, { ok: false, fehler: 'beleg' }])
    expect((await behandleApi(anfrage('/api/werkvertrag.pdf?f=x'), env, abruf)).status).toBe(404)
    expect(
      (await behandleApi(anfrage(`/api/werkvertrag.pdf?f=${FASSUNG}`, undefined, { cookie: '' }), env, abruf)).status,
    ).toBe(401)
  })

  it('entsteht gleich nach der letzten Unterschrift, einmal, und bleibt danach dieselbe Datei', async () => {
    await erstellen()
    const vorher = datei(PFAD).slice()
    const u = await behandleApi(anfrage('/api/unterschreiben', { fassung: FASSUNG, code: '654321' }), env, abruf)
    expect(u.status).toBe(200)
    // Gleich nach der Unterschrift liegt der unterschriebene Vertrag im Speicher; die gelesene Fassung ist unverändert.
    const fertig = datei(FERTIG)
    expect(welt.bildGeholt).toBe(1)
    expect(welt.speicher.get(PFAD)).toEqual(vorher)
    expect((await PDFDocument.load(fertig)).getPageCount()).toBe((await PDFDocument.load(vorher)).getPageCount())

    const r = await holen()
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/pdf')
    expect(r.headers.get('content-disposition')).toBe(
      'attachment; filename="Werkvertrag-H-2027-0042-unterschrieben.pdf"',
    )
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(fertig)
  })

  it('eine Unterschrift gilt auch, wenn das PDF danach nicht sofort entsteht', async () => {
    await erstellen()
    welt.speicherKaputt = true
    const u = await behandleApi(anfrage('/api/unterschreiben', { fassung: FASSUNG, code: '654321' }), env, abruf)
    expect([u.status, (await antwort(u)).stand]).toEqual([200, 'unterzeichnet'])
    expect(welt.speicher.has(FERTIG)).toBe(false)
    // Beim nächsten Abruf entsteht es neu.
    welt.speicherKaputt = false
    expect((await holen()).status).toBe(200)
    expect(welt.speicher.has(FERTIG)).toBe(true)
  })
})
