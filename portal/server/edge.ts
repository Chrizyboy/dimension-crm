// Der einzige Weg vom Portal-Server zu den Daten: die Edge Function «portal» (Vertrag in docs/kundenportal.md).
// Der Schlüssel dafür liegt nur hier auf dem Server, nie im Browser.

/** Was der Portal-Server von seiner Umgebung braucht. Beide Werte sind Geheimnisse bzw. Einstellungen des Workers. */
export interface Umgebung {
  /** Ganze Adresse der Edge Function, z. B. https://<projekt>.supabase.co/functions/v1/portal */
  PORTAL_EDGE_URL?: string
  /** Derselbe Schlüssel wie das Secret PORTAL_SCHLUESSEL in Supabase. */
  PORTAL_SCHLUESSEL?: string
  /** Die Dateien der Oberfläche (Cloudflare «assets»). */
  ASSETS?: { fetch(req: Request): Promise<Response> }
}

/** Antwort der Edge Function: Status und der gelesene Körper (leer, wenn er kein JSON war). */
export interface EdgeAntwort {
  status: number
  daten: Record<string, unknown>
}

/** Zum Austauschen im Test: so ruft der Server nach aussen. */
export type Abruf = (adresse: string, init: RequestInit) => Promise<Response>

/**
 * Ruft eine Aktion der Edge Function auf. Bei einem Netzfehler oder ohne Einrichtung kommt ein Status zurück, nie
 * eine Ausnahme: der Aufrufer entscheidet, was die Kundin sieht.
 */
export async function rufeEdge(
  env: Umgebung,
  koerper: Record<string, unknown>,
  abruf: Abruf = fetch,
): Promise<EdgeAntwort> {
  if (!env.PORTAL_EDGE_URL || !env.PORTAL_SCHLUESSEL)
    return { status: 503, daten: { ok: false, fehler: 'nicht_eingerichtet' } }
  try {
    const r = await abruf(env.PORTAL_EDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.PORTAL_SCHLUESSEL}` },
      body: JSON.stringify(koerper),
      // Hängt die Edge Function, soll die Kundin nicht endlos warten.
      signal: AbortSignal.timeout(12_000),
    })
    const daten: unknown = await r.json().catch(() => null)
    return { status: r.status, daten: daten && typeof daten === 'object' ? (daten as Record<string, unknown>) : {} }
  } catch {
    return { status: 502, daten: { ok: false, fehler: 'verbindung' } }
  }
}
