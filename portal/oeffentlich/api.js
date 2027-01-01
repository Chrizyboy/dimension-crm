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
