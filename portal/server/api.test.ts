import { describe, expect, it, vi } from 'vitest'
import { behandleApi } from './api.ts'
import type { Abruf, Umgebung } from './edge.ts'
import { COOKIE, leseSitzung, setzeSitzung } from './kopf.ts'

const env: Umgebung = {
  PORTAL_EDGE_URL: 'https://edge.test/functions/v1/portal',
  PORTAL_SCHLUESSEL: 'geheim-fuer-den-test',
}
const TOKEN = 'tok_abcdefghijklmnopqrstuvwxyz012345'

/** Eine Anfrage, wie sie die eigene Oberfläche schickt. */
function anfrage(pfad: string, koerper: unknown, kopf: Record<string, string> = {}, methode = 'POST'): Request {
  return new Request(`https://mein.halora.test${pfad}`, {
    method: methode,
    headers: { origin: 'https://mein.halora.test', 'x-mein-halora': '1', 'content-type': 'application/json', ...kopf },
    body: methode === 'POST' ? JSON.stringify(koerper) : undefined,
  })
}

/** Ersatz für die Edge Function: merkt sich, was ankam, und antwortet wie vorgegeben. */
function edge(status: number, daten: unknown) {
  const gesehen: { adresse: string; kopf: Record<string, string>; koerper: Record<string, unknown> }[] = []
  const abruf: Abruf = vi.fn((adresse: string, init: RequestInit) => {
    gesehen.push({
      adresse,
      kopf: init.headers as Record<string, string>,
      koerper: JSON.parse(init.body as string) as Record<string, unknown>,
    })
    return Promise.resolve(new Response(JSON.stringify(daten), { status }))
  })
  return { abruf, gesehen }
}

describe('Portal-Server: Schnittstelle', () => {
  it('lehnt fremde Herkunft ab, bevor die Edge Function etwas sieht', async () => {
    const { abruf, gesehen } = edge(200, { ok: true })
    const fremd = await behandleApi(
      anfrage('/api/code', { email: 'a@b.ch' }, { origin: 'https://boese.test' }),
      env,
      abruf,
    )
    const ohneKopf = await behandleApi(anfrage('/api/code', { email: 'a@b.ch' }, { 'x-mein-halora': '' }), env, abruf)
    expect(fremd.status).toBe(403)
    expect(ohneKopf.status).toBe(403)
    expect(gesehen).toHaveLength(0)
  })

  it('kennt nur seine Wege und nur POST', async () => {
    const { abruf } = edge(200, { ok: true })
    expect((await behandleApi(anfrage('/api/irgendwas', {}), env, abruf)).status).toBe(404)
    expect((await behandleApi(anfrage('/api/sicht', null, {}, 'GET'), env, abruf)).status).toBe(405)
  })

  it('schickt den Schlüssel nur an die Edge Function und nimmt nur die Felder der Aktion', async () => {
    const { abruf, gesehen } = edge(200, { ok: true })
    await behandleApi(
      anfrage('/api/code', { email: 'a@b.ch', aktion: 'sicht', token: 'x', mandant: 'dimension' }),
      env,
      abruf,
    )
    expect(gesehen[0]?.adresse).toBe(env.PORTAL_EDGE_URL)
    expect(gesehen[0]?.kopf.Authorization).toBe('Bearer geheim-fuer-den-test')
    expect(gesehen[0]?.koerper).toEqual({ aktion: 'code', email: 'a@b.ch' })
  })

  it('legt das Token nach der Anmeldung nur ins Cookie, nie in die Antwort', async () => {
    const { abruf } = edge(200, { ok: true, token: TOKEN, gueltig_bis: new Date(Date.now() + 3_600_000).toISOString() })
    const r = await behandleApi(anfrage('/api/anmelden', { email: 'a@b.ch', code: '123456' }), env, abruf)
    const cookie = r.headers.get('set-cookie') ?? ''
    expect(r.status).toBe(200)
    expect(await r.text()).toBe('{"ok":true}')
    expect(cookie).toContain(`${COOKIE}=${TOKEN}`)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('SameSite=Lax')
    expect(r.headers.get('cache-control')).toBe('no-store')
  })

  it('setzt bei falschem Code kein Cookie', async () => {
    const { abruf } = edge(401, { ok: false, fehler: 'code' })
    const r = await behandleApi(anfrage('/api/anmelden', { email: 'a@b.ch', code: '000000' }), env, abruf)
    expect(r.status).toBe(401)
    expect(r.headers.get('set-cookie')).toBeNull()
  })

  it('gibt Telefon und E-Mail der Firma ohne Sitzung, schickt dabei nie ein Token mit', async () => {
    const { abruf, gesehen } = edge(200, { ok: true, kontakt: { telefon: '+41 56 555 01 23' } })
    const r = await behandleApi(
      anfrage('/api/kontakt', { sprache: 'fr', token: 'x', mandant: 'dimension' }, { cookie: `${COOKIE}=${TOKEN}` }),
      env,
      abruf,
    )
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true, kontakt: { telefon: '+41 56 555 01 23' } })
    expect(gesehen[0]?.koerper).toEqual({ aktion: 'kontakt', sprache: 'fr' })
    expect(r.headers.get('set-cookie')).toBeNull()
  })

  it('verlangt für die Sicht eine Sitzung und nimmt das Token nur aus dem Cookie', async () => {
    const { abruf, gesehen } = edge(200, { ok: true, sicht: { person: { vorname: 'Hans' } } })
    const ohne = await behandleApi(anfrage('/api/sicht', { token: TOKEN }), env, abruf)
    expect(ohne.status).toBe(200)
    expect(await ohne.json()).toEqual({ ok: true, angemeldet: false })
    const dokument = await behandleApi(anfrage('/api/dokument', { token: TOKEN, fassung: 'f1' }), env, abruf)
    expect(dokument.status).toBe(401)
    expect(gesehen).toHaveLength(0)
    const mit = await behandleApi(
      anfrage('/api/sicht', { token: 'fremdes-token-aus-dem-koerper' }, { cookie: `${COOKIE}=${TOKEN}` }),
      env,
      abruf,
    )
    expect(mit.status).toBe(200)
    expect(gesehen[0]?.koerper).toEqual({ aktion: 'sicht', token: TOKEN })
  })

  it('löscht das Cookie, wenn die Datenbank die Sitzung nicht mehr kennt (gesperrt, entzogen, abgelaufen)', async () => {
    const { abruf } = edge(401, { ok: false, fehler: 'sitzung' })
    const r = await behandleApi(anfrage('/api/sicht', {}, { cookie: `${COOKIE}=${TOKEN}` }), env, abruf)
    expect(r.status).toBe(401)
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0')
  })

  it('meldet ab und löscht das Cookie, auch wenn die Edge Function nicht antwortet', async () => {
    const abruf: Abruf = () => Promise.reject(new Error('netz'))
    const r = await behandleApi(anfrage('/api/abmelden', {}, { cookie: `${COOKIE}=${TOKEN}` }), env, abruf)
    expect(r.status).toBe(200)
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0')
  })

  it('reicht die Gründe der Unterschrift durch (Frist, schon unterzeichnet, gebremst)', async () => {
    const { abruf, gesehen } = edge(409, { ok: false, fehler: 'unterzeichnet' })
    const r = await behandleApi(
      anfrage(
        '/api/unterschrift-code',
        { fassung: 'f1', zustimmung: true, berechtigung: true },
        { cookie: `${COOKIE}=${TOKEN}` },
      ),
      env,
      abruf,
    )
    expect(r.status).toBe(409)
    expect(await r.json()).toEqual({ ok: false, fehler: 'unterzeichnet' })
    expect(gesehen[0]?.koerper).toEqual({
      aktion: 'unterschrift_code',
      fassung: 'f1',
      zustimmung: true,
      berechtigung: true,
      token: TOKEN,
    })
  })

  it('verrät der Kundin nie, dass der Schlüssel zwischen den Servern falsch ist', async () => {
    const { abruf } = edge(401, { ok: false, fehler: 'schluessel' })
    const r = await behandleApi(anfrage('/api/code', { email: 'a@b.ch' }), env, abruf)
    expect(r.status).toBe(503)
    expect(await r.json()).toEqual({ ok: false, fehler: 'nicht_eingerichtet' })
  })

  it('gibt eine Meldung mit der Kennung vom Gerät weiter und nimmt das Token nur aus dem Cookie', async () => {
    const { abruf, gesehen } = edge(200, { ok: true, rueckmeldung_bis: '2027-01-21', nummer: null })
    const meldung = { id: '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11', was: 'frage', text: 'Ist der Speicher dabei?' }
    const r = await behandleApi(
      anfrage('/api/anliegen', { ...meldung, token: 'fremd', kontakt: 'x' }, { cookie: `${COOKIE}=${TOKEN}` }),
      env,
      abruf,
    )
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true, rueckmeldung_bis: '2027-01-21', nummer: null })
    expect(gesehen[0]?.koerper).toEqual({ aktion: 'anliegen', ...meldung, token: TOKEN })
    const ohne = await behandleApi(anfrage('/api/anliegen', meldung), env, abruf)
    expect(ohne.status).toBe(401)
    expect(gesehen).toHaveLength(1)
  })

  it('kennt die Wege für eigene Uploads, Fotos zur Meldung, Rückfragen, das Protokoll und die Varianten, alle nur mit Sitzung', async () => {
    const { abruf, gesehen } = edge(200, { ok: true })
    const id = '0b6f1c1e-5a0c-4a57-9a53-3f1f0c2d9e11'
    const zu = '7c1d2e3f-5a0c-4a57-9a53-3f1f0c2d9e22'
    const wege: [string, Record<string, string>, Record<string, string>][] = [
      ['/api/upload-datei', { id, pfad: 'fremd' }, { aktion: 'upload_datei', id }],
      ['/api/upload-zurueck', { id, kontakt: 'x' }, { aktion: 'upload_zurueck', id }],
      ['/api/protokoll', { id, pfad: 'fremd' }, { aktion: 'protokoll_datei', id }],
      [
        '/api/variante-waehlen',
        { fassung: id, variante: 'B', betrag: '1' },
        { aktion: 'variante_waehlen', fassung: id, variante: 'B' },
      ],
      [
        '/api/variante-datei',
        { fassung: id, variante: 'B', pfad: 'fremd' },
        { aktion: 'variante_datei', fassung: id, variante: 'B' },
      ],
      [
        '/api/anliegen-anhang',
        { anliegen: zu, upload: id, objekt: 'x' },
        { aktion: 'anliegen_anhang', anliegen: zu, upload: id },
      ],
      [
        '/api/rueckfrage',
        { id, zu, text: 'Auch der Notstrom?', art: 'stoerung' },
        { aktion: 'rueckfrage', id, zu, text: 'Auch der Notstrom?' },
      ],
    ]
    for (const [weg, koerper, erwartet] of wege) {
      expect((await behandleApi(anfrage(weg, koerper), env, abruf)).status).toBe(401)
      const r = await behandleApi(
        anfrage(weg, { ...koerper, token: 'fremd' }, { cookie: `${COOKIE}=${TOKEN}` }),
        env,
        abruf,
      )
      expect(r.status).toBe(200)
      // Nur die Felder der Aktion gehen weiter, das Token kommt aus dem Cookie.
      expect(gesehen.at(-1)?.koerper).toEqual({ ...erwartet, token: TOKEN })
    }
    expect(gesehen).toHaveLength(wege.length)
  })

  it('löscht beim Abmelden auf allen Geräten das Cookie erst, wenn die Datenbank es bestätigt', async () => {
    const gut = edge(200, { ok: true })
    const r = await behandleApi(anfrage('/api/abmelden-alle', {}, { cookie: `${COOKIE}=${TOKEN}` }), env, gut.abruf)
    expect(gut.gesehen[0]?.koerper).toEqual({ aktion: 'abmelden_alle', token: TOKEN })
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0')
    const stoerung = edge(500, { ok: false, fehler: 'intern' })
    const s = await behandleApi(
      anfrage('/api/abmelden-alle', {}, { cookie: `${COOKIE}=${TOKEN}` }),
      env,
      stoerung.abruf,
    )
    expect(s.status).toBe(500)
    expect(s.headers.get('set-cookie')).toBeNull()
  })

  it('lehnt zu grosse Körper ab und meldet fehlende Einrichtung', async () => {
    const { abruf, gesehen } = edge(200, { ok: true })
    const gross = await behandleApi(anfrage('/api/code', { email: 'x'.repeat(13000) }), env, abruf)
    expect(gross.status).toBe(413)
    expect(gesehen).toHaveLength(0)
    const leer = await behandleApi(anfrage('/api/code', { email: 'a@b.ch' }), {}, abruf)
    expect(leer.status).toBe(503)
  })
})

describe('Portal-Server: Cookie', () => {
  it('liest nur ein Cookie, das wie ein Token aussieht', () => {
    const mit = (c: string) => new Request('https://mein.halora.test/', { headers: { cookie: c } })
    expect(leseSitzung(mit(`anderes=1; ${COOKIE}=${TOKEN}`))).toBe(TOKEN)
    expect(leseSitzung(mit(`${COOKIE}=kurz`))).toBe('')
    expect(leseSitzung(mit(`${COOKIE}=boese wert mit leerzeichen und mehr`))).toBe('')
    expect(leseSitzung(mit('mh_sitzung=' + TOKEN))).toBe('')
  })

  it('begrenzt die Lebensdauer auf höchstens 30 Tage und mindestens eine Minute', () => {
    const jetzt = Date.parse('2027-01-10T10:00:00Z')
    expect(setzeSitzung(TOKEN, '2028-01-10T10:00:00Z', jetzt)).toContain('Max-Age=2592000')
    expect(setzeSitzung(TOKEN, '2027-01-10T10:00:05Z', jetzt)).toContain('Max-Age=60')
    expect(setzeSitzung(TOKEN, undefined, jetzt)).toContain('Max-Age=86400')
  })
})
