// Aufrufe an den eigenen Portal-Server. Der Browser kennt kein Token: die Sitzung steckt im Cookie, das nur der
// Server lesen kann.

/**
 * Ruft einen Weg der Schnittstelle auf.
 * @param {string} weg z. B. «sicht» oder «unterschrift-code»
 * @param {Record<string, unknown>} [koerper]
 * @returns {Promise<{ status: number, daten: Record<string, any> }>} Status 0 heisst: keine Verbindung.
 */
export async function ruf(weg, koerper = {}) {
  try {
    const r = await fetch(`/api/${weg}`, {
      method: 'POST',
      // Der eigene Kopf zeigt dem Server, dass die Anfrage von dieser Seite kommt und nicht von einem fremden Formular.
      headers: { 'Content-Type': 'application/json', 'X-Mein-Halora': '1' },
      credentials: 'same-origin',
      body: JSON.stringify(koerper),
    })
    const daten = await r.json().catch(() => ({}))
    return { status: r.status, daten: daten && typeof daten === 'object' ? daten : {} }
  } catch {
    return { status: 0, daten: { ok: false, fehler: 'verbindung' } }
  }
}

/**
 * Schickt eine Datei an den Portal-Server. Die Angaben dazu stehen in eigenen Köpfen, nie in der Adresse.
 * @param {File} datei
 * @param {{ id: string, art: string, objekt?: string }} angaben `id` = Kennung vom Gerät (dieselbe Datei bleibt eine)
 * @returns {Promise<{ status: number, daten: Record<string, any> }>} Status 0 heisst: keine Verbindung.
 */
export async function sendeDatei(datei, angaben) {
  try {
    const kopf = {
      'Content-Type': datei.type,
      'X-Mein-Halora': '1',
      'X-MH-Id': angaben.id,
      'X-MH-Art': angaben.art,
      // Verpackt, weil ein Kopf keine Umlaute tragen kann.
      'X-MH-Name': encodeURIComponent(datei.name),
    }
    if (angaben.objekt) kopf['X-MH-Objekt'] = angaben.objekt
    const r = await fetch('/api/hochladen', { method: 'POST', headers: kopf, credentials: 'same-origin', body: datei })
    const daten = await r.json().catch(() => ({}))
    return { status: r.status, daten: daten && typeof daten === 'object' ? daten : {} }
  } catch {
    return { status: 0, daten: { ok: false, fehler: 'verbindung' } }
  }
}

/**
 * Öffnet eine Datei im selben Fenster (so blockiert kein Browser ein neues Fenster). Der Server gibt nur einen Link,
 * der nach einer Minute erlischt.
 * @param {any} ctx
 * @param {string} weg Weg der Schnittstelle, «dokument» oder «rechnung»
 * @param {Record<string, unknown>} koerper
 * @param {string} nichtDa Satz, wenn es die Datei nicht (mehr) gibt
 * @returns {Promise<string>} Fehlertext oder leer
 */
export async function oeffneDatei(ctx, weg, koerper, nichtDa) {
  const r = await ruf(weg, koerper)
  if (r.status === 401) return (ctx.abgelaufen(), '')
  if (r.status === 404) return nichtDa
  if (r.status !== 200 || typeof r.daten.url !== 'string') return ctx.fehlerText(r)
  let adr
  try {
    adr = new URL(r.daten.url)
  } catch {
    return ctx.fehlerText(r)
  }
  // Nur Web-Adressen: nie ein Skript oder eine andere Art von Link ausführen.
  if (adr.protocol !== 'https:' && adr.protocol !== 'http:') return ctx.fehlerText(r)
  location.assign(adr.href)
  return ''
}
