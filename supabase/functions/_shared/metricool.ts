// Metricool als Motor für Social Media (Chris 27.12.2026): das CRM gibt frei, Metricool veröffentlicht zur
// geplanten Zeit. Nur freigegebene Posts (social_beanspruchen), Schlüssel nur als Secret METRICOOL_SCHLUESSEL.

import { dienst } from './datenbank.ts'
import { DienstFehler, leseJson, rufe } from './http.ts'
import { metricoolFehlt, metricoolKoerper, type MetricoolEinstellung, type MetricoolMedium } from './metricool_post.ts'
import type { NetzErgebnis } from './posten.ts'
import type { Netzwerk, PostDaten } from './social_text.ts'
import { brauche, env } from './umgebung.ts'

/** Post mit den Feldern, die Metricool zusätzlich braucht. */
export type MetricoolPost = PostDaten & {
  mandant: string
  geplant_am: string | null
  details: { marke?: string; hand?: Netzwerk[] }
}

const basis = () => (env('METRICOOL_URL') ?? 'https://app.metricool.com').replace(/\/$/, '')

/** Einstellung je Mandat aus einstellungen.metricool. */
export async function metricoolEinstellung(mandant: string): Promise<MetricoolEinstellung | undefined> {
  const [z] = await dienst.lies<{ wert: { mandate?: Record<string, MetricoolEinstellung> } }[]>(
    'einstellungen?schluessel=eq.metricool&select=wert',
  )
  return z?.wert.mandate?.[mandant]
}

function adresse(e: MetricoolEinstellung, marke: string, pfad = '') {
  const q = new URLSearchParams({ userId: e.user_id ?? '', blogId: e.marken?.[marke] ?? '' })
  return `${basis()}/api/v2/scheduler/posts${pfad}?${q}`
}

async function senden(url: string, methode: 'POST' | 'DELETE', koerper?: unknown) {
  const res = await rufe(
    url,
    {
      method: methode,
      headers: { 'X-Mc-Auth': brauche('METRICOOL_SCHLUESSEL'), 'Content-Type': 'application/json' },
      ...(koerper ? { body: JSON.stringify(koerper) } : {}),
    },
    { versuche: 1, zeitlimitMs: 20_000 },
  )
  const daten = await leseJson<{
    id?: number | string
    data?: { id?: number | string }
    message?: string
  }>(res)
  if (!res.ok) throw new DienstFehler('metricool', res.status, daten?.message?.slice(0, 120) ?? 'Metricool')
  return daten
}

/** Erstes Foto oder Video als Adresse, die Metricool selbst abholen kann (7 Tage gültig). */
async function bildAdresse(p: PostDaten): Promise<MetricoolMedium | null> {
  const id = p.bilder[0]
  if (!id) return null
  const [d] = await dienst.lies<{ speicher_pfad: string | null; mime_typ: string | null }[]>(
    `dokumente?id=eq.${id}&geloescht_am=is.null&select=speicher_pfad,mime_typ`,
  )
  if (!d?.speicher_pfad) throw new DienstFehler('bild_fehlt', 404, 'Bild fehlt')
  const url = await dienst.signiert('dokumente', d.speicher_pfad, 7 * 24 * 3600)
  return { url, video: Boolean(d.mime_typ?.startsWith('video/')) }
}

/** Einen freigegebenen Post an Metricool übergeben: je Netzwerk ein geplanter Beitrag, IDs im Ergebnis. */
export async function anMetricool(p: MetricoolPost, e: MetricoolEinstellung | undefined) {
  const marke = p.details.marke ?? p.mandant
  const fehlt = metricoolFehlt(e, marke)
  const ergebnis: Partial<Record<Netzwerk, NetzErgebnis>> = {}
  let bild: MetricoolMedium | null = null
  try {
    if (fehlt) throw new DienstFehler(`metricool_${fehlt}`, 409, fehlt)
    bild = await bildAdresse(p)
  } catch (f) {
    const code = f instanceof DienstFehler ? f.code : 'intern'
    for (const n of p.netzwerke)
      if (!p.ergebnis[n]?.ok && !p.details.hand?.includes(n)) ergebnis[n] = { ok: false, fehler: code }
  }
  // Netzwerke von Hand (Halora: LinkedIn, Chris 28.12.2026) gehen nicht an Metricool
  const vonHand = new Set(p.details.hand ?? [])
  for (const n of p.netzwerke) {
    if (p.ergebnis[n]?.ok || ergebnis[n] || vonHand.has(n)) continue
    try {
      const d = await senden(adresse(e!, marke), 'POST', metricoolKoerper(p, n, e?.zeitzone ?? 'Europe/Zurich', bild))
      ergebnis[n] = { ok: true, id: String(d?.data?.id ?? d?.id ?? '') }
    } catch (f) {
      ergebnis[n] = { ok: false, fehler: f instanceof DienstFehler ? f.code : 'intern' }
    }
  }
  await dienst.rpc('social_metricool_ergebnis', { p_id: p.id, p_ergebnis: ergebnis })
  return ergebnis
}

/** Übergebene Beiträge in Metricool löschen und den Post wieder zum Entwurf machen. */
export async function vonMetricoolZurueck(id: string) {
  const [p] = await dienst.lies<MetricoolPost[]>(`social_posts?id=eq.${id}&select=*`)
  if (!p) throw new DienstFehler('social.fehlt', 404, 'Post fehlt')
  const e = await metricoolEinstellung(p.mandant)
  const marke = p.details.marke ?? p.mandant
  for (const n of p.netzwerke) {
    const mid = (p.ergebnis[n] as NetzErgebnis | undefined)?.id
    if (mid && e) await senden(adresse(e, marke, `/${encodeURIComponent(mid)}`), 'DELETE')
  }
  await dienst.rpc('social_metricool_zurueck', { p_id: id })
}
