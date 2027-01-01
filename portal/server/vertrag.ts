// Werkvertrag aus der Auswahl (Entscheid 0079): Der Kunde wählt in der Offerte, der Server lässt die Datenbank den
// Vertrag anlegen, zeichnet das PDF mit demselben Code wie das CRM, legt es in den Speicher und lässt daraus die feste
// Fassung machen, die der Kunde unterschreibt. Nach der Unterschrift entsteht einmal der unterschriebene Vertrag als
// PDF: eine Kopie der gelesenen Fassung mit den Unterschriften in den Feldern.

import { vertragPdfAusDaten, type VertragDaten } from '../../src/modules/workcontracts/services/vertragAusDaten.ts'
import { setzeSchriftQuelle } from '../../src/services/haloraPdf/blatt.ts'
import { rufeEdge, type Abruf, type EdgeAntwort, type Umgebung } from './edge.ts'
import { speicherZiel } from './hochladen.ts'
import { json, leseSitzung, loescheSitzung, SICHERHEIT, vonUns } from './kopf.ts'
import { unterschriebenesPdf, type KundenUnterschrift } from './vertragUnterschrieben.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const ABLEGEN = '/storage/v1/object/upload/sign/portal/'
const LESEN = '/storage/v1/object/sign/'

/** Die Schrift des Vertrags liegt bei den Dateien des Portals (oeffentlich/schrift). */
function schriftAus(env: Umgebung, req: Request): (schnitt: string) => Promise<ArrayBuffer | null> {
  return async (schnitt) => {
    const r = await env.ASSETS?.fetch(new Request(new URL(`/schrift/outfit-${schnitt}.ttf`, req.url)))
    return r?.ok ? r.arrayBuffer() : null
  }
}

/** Prüfsumme als 64 Hex-Zeichen. */
async function sha256(daten: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', daten.slice().buffer))
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Gibt eine Ablehnung der Edge Function an den Browser weiter. Eine unbekannte Sitzung löscht auch das Cookie. */
function weiter(r: EdgeAntwort): Response {
  if (r.status === 401 && r.daten.fehler === 'sitzung')
    return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  if (r.status === 401) return json(503, { ok: false, fehler: 'nicht_eingerichtet' })
  return json(r.status, { ok: false, fehler: typeof r.daten.fehler === 'string' ? r.daten.fehler : 'allgemein' })
}

/** Legt eine Datei über den einmaligen Link in den Speicher «portal». */
async function ablegen(env: Umgebung, adresse: unknown, pdf: Uint8Array, abruf: Abruf): Promise<boolean> {
  const ziel = speicherZiel(env, adresse, ABLEGEN)
  if (!ziel) return false
  try {
    const r = await abruf(ziel, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'max-age=3600' },
      body: pdf.slice().buffer,
      signal: AbortSignal.timeout(30_000),
    })
    return r.ok
  } catch {
    return false
  }
}

/** Holt eine Datei über einen kurzlebigen Link aus dem Speicher (nur vom eigenen Dienst). */
async function holen(env: Umgebung, adresse: unknown, abruf: Abruf): Promise<Uint8Array | null> {
  const ziel = speicherZiel(env, adresse, LESEN)
  if (!ziel) return null
  try {
    const r = await abruf(ziel, { method: 'GET', signal: AbortSignal.timeout(30_000) })
    return r.ok ? new Uint8Array(await r.arrayBuffer()) : null
  } catch {
    return null
  }
}

/**
 * Beantwortet POST /api/vertrag-erstellen: {id, fassung, auswahl, bemerkung}. `id` kommt vom Gerät, damit ein
 * Doppelklick nichts doppelt anlegt. Antwort: {ok, fassung} = die Fassung des Werkvertrags zum Unterschreiben.
 */
export async function behandleVertragErstellen(req: Request, env: Umgebung, abruf: Abruf = fetch): Promise<Response> {
  if (req.method !== 'POST') return json(405, { ok: false, fehler: 'methode' })
  if (!vonUns(req)) return json(403, { ok: false, fehler: 'herkunft' })
  const token = leseSitzung(req)
  if (!token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  const text = await req.text().catch(() => '')
  if (new TextEncoder().encode(text).length > 12_000) return json(413, { ok: false, fehler: 'zu_gross' })
  let k: Record<string, unknown>
  try {
    const wert: unknown = JSON.parse(text || '{}')
    if (!wert || typeof wert !== 'object' || Array.isArray(wert)) throw new Error('form')
    k = wert as Record<string, unknown>
  } catch {
    return json(400, { ok: false, fehler: 'form' })
  }

  const v = await rufeEdge(
    env,
    { aktion: 'vertrag_vorbereiten', token, id: k.id, fassung: k.fassung, auswahl: k.auswahl, bemerkung: k.bemerkung },
    abruf,
  )
  if (v.status !== 200) return weiter(v)
  // Dieselbe Sendung nochmals und die Fassung liegt schon bereit: direkt zur Unterschrift.
  if (v.daten.fertig === true) return json(200, { ok: true, fassung: v.daten.fassung_id })

  let pdf: Uint8Array
  try {
    setzeSchriftQuelle(schriftAus(env, req))
    pdf = await vertragPdfAusDaten(v.daten.daten as VertragDaten)
  } catch {
    // Nie Inhalte ins Protokoll: nur, dass das Dokument nicht entstand.
    console.error('portal: Werkvertrag konnte nicht gezeichnet werden')
    return json(500, { ok: false, fehler: 'dokument' })
  }
  if (!(await ablegen(env, v.daten.upload, pdf, abruf))) return json(502, { ok: false, fehler: 'speicher' })
  const f = await rufeEdge(
    env,
    {
      aktion: 'vertrag_freigeben',
      token,
      werkvertrag: v.daten.werkvertrag_id,
      sha256: await sha256(pdf),
      bytes: pdf.length,
    },
    abruf,
  )
  if (f.status !== 200) return weiter(f)
  return json(200, { ok: true, fassung: f.daten.fassung_id })
}

/**
 * Der unterschriebene Werkvertrag zu einer Fassung. Liegt er schon im Speicher, kommt genau diese Datei; sonst
 * entsteht er jetzt aus der Fassung und den Unterschriften und wird abgelegt (einmal, danach immer derselbe).
 * `null`, wenn es ihn (noch) nicht gibt; `status` sagt, warum.
 */
export async function unterschriebenerVertrag(
  env: Umgebung,
  token: string,
  fassung: string,
  req: Request,
  abruf: Abruf = fetch,
): Promise<{ status: number; daten: Record<string, unknown>; pdf: Uint8Array | null; nummer: string }> {
  const r = await rufeEdge(env, { aktion: 'vertrag_unterschrieben', token, fassung }, abruf)
  const nummer = typeof r.daten.nummer === 'string' ? r.daten.nummer : ''
  if (r.status !== 200) return { status: r.status, daten: r.daten, pdf: null, nummer }
  const d = r.daten
  if (d.fertig_url) {
    const fertig = await holen(env, d.fertig_url, abruf)
    if (fertig) return { status: 200, daten: d, pdf: fertig, nummer }
  }
  const quelle = await holen(env, d.fassung_url, abruf)
  if (!quelle) return { status: 502, daten: { fehler: 'speicher' }, pdf: null, nummer }
  const halora = d.halora && typeof d.halora === 'object' ? (d.halora as Record<string, unknown>) : null
  const pdf = await unterschriebenesPdf({
    fassung: quelle,
    sprache: d.sprache === 'fr' ? 'fr' : 'de',
    ort: typeof d.ort === 'string' ? d.ort : null,
    unterschriften: Array.isArray(d.unterschriften) ? (d.unterschriften as KundenUnterschrift[]) : [],
    halora: halora
      ? {
          name: typeof halora.name === 'string' ? halora.name : '',
          am: typeof halora.am === 'string' ? halora.am : null,
          bild: halora.bild_url ? await holen(env, halora.bild_url, abruf) : null,
        }
      : null,
    schrift: schriftAus(env, req),
  })
  // Ablegen, damit Kunde und CRM dieselbe Datei bekommen. Scheitert es, gibt es sie beim nächsten Abruf neu.
  if (d.upload) await ablegen(env, d.upload, pdf, abruf)
  return { status: 200, daten: d, pdf, nummer }
}

/** Beantwortet GET /api/werkvertrag.pdf?f=<Fassung>: der unterschriebene Werkvertrag zum Herunterladen. */
export async function behandleVertragPdf(req: Request, env: Umgebung, abruf: Abruf = fetch): Promise<Response> {
  if (req.method !== 'GET') return json(405, { ok: false, fehler: 'methode' })
  const fassung = (new URL(req.url).searchParams.get('f') ?? '').toLowerCase()
  if (!UUID.test(fassung)) return json(404, { ok: false, fehler: 'dokument' })
  const token = leseSitzung(req)
  if (!token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  let r: Awaited<ReturnType<typeof unterschriebenerVertrag>>
  try {
    r = await unterschriebenerVertrag(env, token, fassung, req, abruf)
  } catch {
    console.error('portal: unterschriebener Werkvertrag konnte nicht erstellt werden')
    return json(500, { ok: false, fehler: 'dokument' })
  }
  if (r.status === 401 && r.daten.fehler === 'sitzung')
    return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  if (r.status === 404) return json(404, { ok: false, fehler: r.daten.fehler === 'beleg' ? 'beleg' : 'dokument' })
  if (!r.pdf) return json(502, { ok: false, fehler: 'verbindung' })
  const name = `Werkvertrag-${r.nummer.replace(/[^A-Za-z0-9-]+/g, '-') || 'Halora'}-unterschrieben.pdf`
  return new Response(r.pdf.slice().buffer, {
    status: 200,
    headers: {
      ...SICHERHEIT,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  })
}
