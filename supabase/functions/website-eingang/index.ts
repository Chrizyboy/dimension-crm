// Edge Function «website-eingang»: nimmt Anfragen und Rechner-Berechnungen der Website von Halora Energie
// (www.halora.ch, Cloudflare-Worker) entgegen und legt daraus einen Lead im Mandat Halora an (lead_aus_website:
// Dubletten, Zuteilung, Herkunft). Aufruf von Server zu Server, ohne Supabase-Login, geschützt durch
// HALORA_WEBSITE_SCHLUESSEL im Kopf «Authorization: Bearer …» (so schickt es die Website, src/lib/crm.ts dort).
// Das Mandat folgt immer aus dem Schlüssel, nie aus dem Inhalt (Entscheid 0068). Die Mail an info@halora.ch schickt
// die Website weiterhin selbst. Vertrag: docs/website-anfrage.md, Abschnitt «Halora».

import { antwort, CORS, fehlerAntwort } from '../_shared/antwort.ts'
import { dienst } from '../_shared/datenbank.ts'
import { haloraAnfrage } from '../_shared/halora_eingang.ts'
import { koerperLesen } from '../_shared/stoerung.ts'
import { env, gleich } from '../_shared/umgebung.ts'

declare const Deno: { serve(h: (req: Request) => Promise<Response>): unknown }

const MAX_BYTES = 64_000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return antwort(405, { ok: false, fehler: 'methode' })
  const schluessel = env('HALORA_WEBSITE_SCHLUESSEL')
  if (!schluessel) return antwort(503, { ok: false, fehler: 'nicht_eingerichtet' })
  const gesendet = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!gleich(gesendet, schluessel)) return antwort(401, { ok: false, fehler: 'schluessel' })
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return antwort(413, { ok: false, fehler: 'zu_gross' })
  try {
    const daten = await koerperLesen(req).catch(() => ({}))
    const p = haloraAnfrage(daten)
    if (p.art === 'kein_lead') return antwort(200, { ok: true, lead: false, grund: p.grund })
    if (p.art === 'fehler') return antwort(400, { ok: false, fehler: 'unvollstaendig', felder: p.felder })
    const r = await dienst.rpc<{ ergebnis: string; verkaufschance_id: string | null; grossprojekt_id?: string }>(
      'lead_aus_website',
      {
        p: { ...p.lead, mandant: 'halora' },
      },
    )
    // Gehört die Anfrage zu einem Grossprojekt in Arbeit ohne Lead, entsteht keiner: sie steht im Grossprojekt.
    if (!r.verkaufschance_id) {
      return antwort(200, { ok: true, lead: false, grossprojekt: true, ergebnis: r.ergebnis })
    }
    const [lead] = await dienst.lies<{ nummer: string }[]>(
      `verkaufschancen?id=eq.${encodeURIComponent(r.verkaufschance_id)}&select=nummer`,
    )
    return antwort(200, { ok: true, lead: true, nummer: lead?.nummer ?? null, ergebnis: r.ergebnis })
  } catch (f) {
    return fehlerAntwort(f)
  }
})
