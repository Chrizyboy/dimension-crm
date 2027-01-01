// Edge Function «anfrage»: nimmt Anfragen aus den Formularen der Website entgegen (Offerten-Assistent, Rückruf,
// Kontakt mit Rückrufwunsch, Rechner-Ergebnis mit Kontaktwunsch) und legt daraus sofort einen Lead an
// (lead_aus_website: Dubletten, Zuteilung nach Sprache und Region, Herkunft, Dach und Verbrauch). Aufruf von Server zu
// Server durch die Website nach dem Speichern, ohne Supabase-Login, geschützt durch websiteSchluessel()
// (ANFRAGE_SCHLUESSEL, sonst STOERUNG_SCHLUESSEL) im Kopf «x-anfrage-schluessel». Die Website von Halora hat ihren
// eigenen Schlüssel (HALORA_WEBSITE_SCHLUESSEL), ihre Leads landen im Mandat Halora (websiteMandant). Die Eingangsbestätigung an den Kunden schickt die Website selbst. Vertrag:
// docs/website-anfrage.md.

import { antwort, CORS, fehlerAntwort } from '../_shared/antwort.ts'
import { dienst } from '../_shared/datenbank.ts'
import { koerperLesen } from '../_shared/stoerung.ts'
import { websiteMandant, websiteSchluessel } from '../_shared/umgebung.ts'
import { webAnfrage } from '../_shared/webanfrage.ts'

declare const Deno: { serve(h: (req: Request) => Promise<Response>): unknown }

const MAX_BYTES = 64_000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return antwort(405, { ok: false, fehler: 'methode' })
  const mandant = websiteMandant(req.headers.get('x-anfrage-schluessel') ?? '', websiteSchluessel())
  if (mandant === 'nicht_eingerichtet') return antwort(503, { ok: false, fehler: 'nicht_eingerichtet' })
  if (!mandant) return antwort(401, { ok: false, fehler: 'schluessel' })
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return antwort(413, { ok: false, fehler: 'zu_gross' })
  try {
    const daten = await koerperLesen(req).catch(() => ({}))
    const p = webAnfrage(daten)
    if (p.art === 'kein_lead') return antwort(200, { ok: true, lead: false, grund: p.grund })
    if (p.art === 'fehler') return antwort(400, { ok: false, fehler: 'unvollstaendig', felder: p.felder })
    const r = await dienst.rpc<{ ergebnis: string; verkaufschance_id: string | null; grossprojekt_id?: string }>(
      'lead_aus_website',
      {
        p: { ...p.lead, mandant },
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
