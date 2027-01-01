import { describe, expect, it } from 'vitest'
import { behandleApi } from './api.ts'
import type { Abruf, Umgebung } from './edge.ts'
import { COOKIE } from './kopf.ts'
import { HOECHSTENS_DATEI } from './hochladen.ts'

const env: Umgebung = {
  PORTAL_EDGE_URL: 'https://projekt.supabase.test/functions/v1/portal',
  PORTAL_SCHLUESSEL: 'geheim-fuer-den-test',
}
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz012345'
const ID = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
const ZIEL = `https://projekt.supabase.test/storage/v1/object/upload/sign/dokumente/portal/halora/k/${ID}.pdf?token=abc`
const PDF = new TextEncoder().encode('%PDF-1.7 erfundene Stromrechnung')

/** Eine Datei, wie sie die eigene Oberfläche schickt. */
function anfrage(datei: Uint8Array<ArrayBuffer>, kopf: Record<string, string> = {}): Request {
  return new Request('https://mein.halora.test/api/hochladen', {
    method: 'POST',
    headers: {
      origin: 'https://mein.halora.test',
      'x-mein-halora': '1',
      cookie: `${COOKIE}=${TOKEN}`,
      'content-type': 'application/pdf',
      'x-mh-id': ID,
      'x-mh-art': 'stromrechnung',
      'x-mh-name': encodeURIComponent('Strom März.pdf'),
      ...kopf,
    },
    body: datei,
  })
}

/** Ersatz für Edge Function und Speicher: merkt sich jeden Aufruf und antwortet der Reihe nach wie vorgegeben. */
function dienste(...antworten: [number, unknown][]) {
  const gesehen: { adresse: string; methode: string; kopf: Record<string, string>; koerper: unknown }[] = []
  const abruf: Abruf = (adresse, init) => {
    const koerper = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : init.body
    gesehen.push({ adresse, methode: init.method ?? 'GET', kopf: init.headers as Record<string, string>, koerper })
    const [status, daten] = antworten[gesehen.length - 1] ?? [500, {}]
    return Promise.resolve(new Response(JSON.stringify(daten), { status }))
  }
  return { abruf, gesehen }
}

describe('Portal-Server: Hochladen', () => {
  it('legt die Datei in den Speicher und schliesst erst danach ab', async () => {
    const { abruf, gesehen } = dienste(
      [200, { ok: true, fertig: false, vorhanden: false, url: ZIEL }],
      [200, {}],
      [200, { ok: true }],
    )
    const r = await behandleApi(anfrage(PDF), env, abruf)
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true })
    expect(gesehen).toHaveLength(3)
    expect(gesehen[0]?.koerper).toEqual({
      aktion: 'upload_beginnen',
      token: TOKEN,
      id: ID,
      was: 'stromrechnung',
      name: 'Strom März.pdf',
      typ: 'application/pdf',
      bytes: PDF.length,
      objekt: null,
    })
    expect(gesehen[1]).toMatchObject({ adresse: ZIEL, methode: 'PUT' })
    expect(gesehen[1]?.kopf['Content-Type']).toBe('application/pdf')
    // Der Schlüssel zwischen den Servern geht nie an den Speicher mit.
    expect(JSON.stringify(gesehen[1]?.kopf)).not.toContain('geheim')
    expect(Array.from(gesehen[1]?.koerper as Uint8Array)).toEqual(Array.from(PDF))
    expect(gesehen[2]?.koerper).toEqual({ aktion: 'upload_abschliessen', token: TOKEN, id: ID })
  })

  it('lädt nach einem Abbruch nicht nochmals hoch, sondern schliesst nur ab', async () => {
    const da = dienste([200, { ok: true, fertig: false, vorhanden: true, url: null }], [200, { ok: true }])
    expect((await behandleApi(anfrage(PDF), env, da.abruf)).status).toBe(200)
    expect(da.gesehen.map((g) => g.methode)).toEqual(['POST', 'POST'])
    const fertig = dienste([200, { ok: true, fertig: true, vorhanden: true, url: null }])
    expect((await behandleApi(anfrage(PDF), env, fertig.abruf)).status).toBe(200)
    expect(fertig.gesehen).toHaveLength(1)
  })

  it('prüft Herkunft, Sitzung, Typ, Inhalt und Grösse, bevor irgendetwas hinausgeht', async () => {
    const { abruf, gesehen } = dienste()
    expect((await behandleApi(anfrage(PDF, { origin: 'https://boese.test' }), env, abruf)).status).toBe(403)
    expect((await behandleApi(anfrage(PDF, { 'x-mein-halora': '' }), env, abruf)).status).toBe(403)
    const ohne = await behandleApi(anfrage(PDF, { cookie: '' }), env, abruf)
    expect(ohne.status).toBe(401)
    expect((await behandleApi(anfrage(PDF, { 'content-type': 'text/html' }), env, abruf)).status).toBe(415)
    expect((await behandleApi(anfrage(PDF, { 'content-type': 'image/svg+xml' }), env, abruf)).status).toBe(415)
    // Eine Webseite, die sich als PDF ausgibt: Der Anfang der Datei verrät sie.
    const getarnt = new TextEncoder().encode('<html><script>alert(1)</script></html>')
    expect((await behandleApi(anfrage(getarnt), env, abruf)).status).toBe(415)
    expect((await behandleApi(anfrage(PDF, { 'content-type': 'image/jpeg' }), env, abruf)).status).toBe(415)
    expect((await behandleApi(anfrage(new Uint8Array(0)), env, abruf)).status).toBe(400)
    const gross = new Uint8Array(HOECHSTENS_DATEI + 1)
    gross.set(PDF)
    expect((await behandleApi(anfrage(gross), env, abruf)).status).toBe(413)
    expect(gesehen).toHaveLength(0)
  })

  it('erkennt Fotos am Anfang der Datei', async () => {
    const proben: [string, number[]][] = [
      ['image/jpeg', [0xff, 0xd8, 0xff, 0xe0, 1, 2]],
      ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]],
      ['image/webp', [0x52, 0x49, 0x46, 0x46, 9, 9, 9, 9, 0x57, 0x45, 0x42, 0x50, 1]],
    ]
    for (const [typ, anfang] of proben) {
      const { abruf, gesehen } = dienste([200, { ok: true, fertig: true }])
      const r = await behandleApi(anfrage(new Uint8Array(anfang), { 'content-type': typ }), env, abruf)
      expect(r.status).toBe(200)
      expect(gesehen[0]?.koerper).toMatchObject({ typ })
    }
  })

  it('schickt die Datei nie an eine fremde Adresse', async () => {
    for (const url of [
      'https://boese.test/storage/v1/object/upload/sign/dokumente/portal/x.pdf?token=a',
      'https://projekt.supabase.test/storage/v1/object/upload/sign/anderer/portal/x.pdf',
      'https://projekt.supabase.test/functions/v1/portal',
      'javascript:alert(1)',
      null,
    ]) {
      const { abruf, gesehen } = dienste([200, { ok: true, fertig: false, vorhanden: false, url }])
      const r = await behandleApi(anfrage(PDF), env, abruf)
      expect(r.status).toBe(502)
      expect(await r.json()).toEqual({ ok: false, fehler: 'speicher' })
      expect(gesehen).toHaveLength(1)
    }
  })

  it('sagt ehrlich, wenn die Datei nicht im Speicher angekommen ist', async () => {
    const { abruf } = dienste(
      [200, { ok: true, fertig: false, vorhanden: false, url: ZIEL }],
      [400, {}],
      [409, { ok: false, fehler: 'datei_fehlt' }],
    )
    const r = await behandleApi(anfrage(PDF), env, abruf)
    expect(r.status).toBe(502)
    expect(await r.json()).toEqual({ ok: false, fehler: 'speicher' })
  })

  it('reicht Ablehnungen der Datenbank weiter und löscht das Cookie bei unbekannter Sitzung', async () => {
    const bremse = dienste([429, { ok: false, fehler: 'gebremst' }])
    const r = await behandleApi(anfrage(PDF), env, bremse.abruf)
    expect(r.status).toBe(429)
    expect(await r.json()).toEqual({ ok: false, fehler: 'gebremst' })
    const weg = dienste([401, { ok: false, fehler: 'sitzung' }])
    const a = await behandleApi(anfrage(PDF), env, weg.abruf)
    expect(a.status).toBe(401)
    expect(a.headers.get('set-cookie')).toContain('Max-Age=0')
    const kaputt = await behandleApi(
      anfrage(PDF, { 'x-mh-name': '%E0%A4%A' }),
      env,
      dienste([200, { fertig: true }]).abruf,
    )
    expect(kaputt.status).toBe(200)
  })
})
