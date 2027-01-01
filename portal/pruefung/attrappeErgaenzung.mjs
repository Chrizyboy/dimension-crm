// Teil der Attrappe: die Ergänzungen vom 1.1.2027. Eigenen Upload ansehen oder zurückziehen, Foto an eine
// Störungsmeldung hängen, Rückfrage auf eine Antwort. Gleicher Vertrag wie die Edge Function.

const PRO_ANLIEGEN = 3

/** Beantwortet die vier Aktionen; `null`, wenn die Aktion nicht hierher gehört. */
export function ergaenzungAktion(welt, a, port) {
  const upload = (id) => welt.uploads.find((x) => x.id === id && x.am && !x.weg)
  if (a.aktion === 'upload_datei') {
    const u = upload(a.id)
    if (!u) return [404, { ok: false, fehler: 'upload' }]
    welt.zaehler.uploadGeoeffnet++
    return [200, { ok: true, titel: u.name, url: `http://127.0.0.1:${port}/datei/${u.id}.pdf` }]
  }
  if (a.aktion === 'upload_zurueck') {
    const u = welt.uploads.find((x) => x.id === a.id && x.am)
    if (!u) return [404, { ok: false, fehler: 'upload' }]
    // Zweimal zurückziehen ändert nichts.
    if (!u.weg) {
      u.weg = true
      welt.zaehler.zurueckgezogen++
    }
    return [200, { ok: true }]
  }
  if (a.aktion === 'anliegen_anhang') {
    const m = welt.anliegen.find((x) => x.id === a.anliegen && (x.art === 'stoerung' || x.art === 'mangel'))
    if (!m) return [404, { ok: false, fehler: 'anliegen' }]
    const u = upload(a.upload)
    if (!u || (u.anliegen_id && u.anliegen_id !== m.id)) return [404, { ok: false, fehler: 'upload' }]
    if (u.anliegen_id === m.id) return [200, { ok: true }]
    if (welt.uploads.filter((x) => x.anliegen_id === m.id && !x.weg).length >= PRO_ANLIEGEN)
      return [409, { ok: false, fehler: 'anhang_viele' }]
    u.anliegen_id = m.id
    welt.zaehler.anhaenge++
    return [200, { ok: true }]
  }
  if (a.aktion === 'rueckfrage') {
    welt.zaehler.rueckfrage++
    if (typeof a.text !== 'string' || a.text.trim().length < 2) return [400, { ok: false, fehler: 'text' }]
    const schon = welt.anliegen.find((x) => x.id === a.id)
    if (schon) return [200, { ok: true, rueckmeldung_bis: schon.rueckmeldung_bis }]
    const zu = welt.anliegen.find((x) => x.id === a.zu)
    if (!zu) return [404, { ok: false, fehler: 'anliegen' }]
    const wurzel = zu.zu_id ?? zu.id
    if (!zu.antwort || welt.anliegen.some((x) => x.zu_id === wurzel && !x.antwort))
      return [409, { ok: false, fehler: 'rueckfrage_offen' }]
    welt.anliegen.push({
      id: a.id,
      art: 'frage',
      zu_id: wurzel,
      text: a.text.trim(),
      am: new Date().toISOString(),
      fassung_id: null,
      objekt_id: zu.objekt_id ?? null,
      ich: true,
      von: 'Hans Meier',
      stand: 'offen',
      nummer: null,
      termin_am: null,
      rueckmeldung_bis: '2027-01-25',
      ueberfaellig: false,
      antwort: null,
      beantwortet_am: null,
      beantwortet_von: null,
    })
    welt.zaehler.vorgaenge++
    return [200, { ok: true, rueckmeldung_bis: '2027-01-25' }]
  }
  return null
}

/** Die Fotos, die an einer Meldung hängen (für die Kundensicht). */
export function anhaengeVon(welt, id) {
  return welt.uploads.filter((u) => u.anliegen_id === id && u.am && !u.weg).map(({ id, name }) => ({ id, name }))
}

export const ERGAENZUNG_GRENZE = PRO_ANLIEGEN
