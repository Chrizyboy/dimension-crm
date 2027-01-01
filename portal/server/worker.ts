// Portal-Server «Mein Halora» (Cloudflare-Worker, mein.halora.ch): liefert die Oberfläche aus und beantwortet
// /api/… über die Edge Function «portal». Der Browser spricht nie mit Supabase (Entscheid 0074).

import { behandleApi } from './api.ts'
import type { Umgebung } from './edge.ts'
import { SICHERHEIT } from './kopf.ts'

/** Hängt die Sicherheits-Köpfe an eine Datei der Oberfläche. Die Startseite wird nie zwischengespeichert. */
function mitKoepfen(antwort: Response, pfad: string): Response {
  const kopf = new Headers(antwort.headers)
  for (const [name, wert] of Object.entries(SICHERHEIT)) kopf.set(name, wert)
  if (!/\.(css|js|woff2|svg|png|jpg|webp)$/.test(pfad)) kopf.set('Cache-Control', 'no-store')
  return new Response(antwort.body, { status: antwort.status, headers: kopf })
}

export default {
  /** Einstieg des Workers: /api/… an die Schnittstelle, alles andere aus den Dateien der Oberfläche. */
  async fetch(req: Request, env: Umgebung): Promise<Response> {
    const pfad = new URL(req.url).pathname
    if (pfad.startsWith('/api/')) return behandleApi(req, env)
    if (!env.ASSETS) return new Response('Nicht eingerichtet', { status: 503, headers: SICHERHEIT })
    return mitKoepfen(await env.ASSETS.fetch(req), pfad)
  },
}
