// Teil der Attrappe: Hochladen (Stromrechnung, Fotos). Hält sich an denselben Vertrag wie die Edge Function:
// «beginnen» nennt einen Ablageort, die Datei kommt per PUT dorthin, «abschliessen» macht daraus ein Dokument.

const TYPEN = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const ARTEN = ['stromrechnung', 'foto', 'dokument']
const PFAD = '/storage/v1/object/upload/sign/dokumente/portal/attrappe/'

/** Beantwortet die beiden Aktionen zum Hochladen. */
export function uploadAktion(welt, a, port) {
  if (a.aktion === 'upload_beginnen') {
    welt.zaehler.uploads++
    if (!ARTEN.includes(a.was)) return [400, { ok: false, fehler: 'art' }]
    if (!TYPEN.includes(a.typ)) return [415, { ok: false, fehler: 'typ' }]
    // Dieselbe Kennung zweimal: derselbe Ablageort, keine zweite Datei.
    let u = welt.uploads.find((x) => x.id === a.id)
    if (!u) {
      u = { id: a.id, art: a.was, name: a.name, typ: a.typ, bytes: a.bytes, abgelegt: false, am: null }
      welt.uploads.push(u)
    }
    const da = u.abgelegt
    return [
      200,
      { ok: true, fertig: !!u.am, vorhanden: da, url: da ? null : `http://127.0.0.1:${port}${PFAD}${u.id}?token=x` },
    ]
  }
  const u = welt.uploads.find((x) => x.id === a.id)
  if (!u) return [404, { ok: false, fehler: 'upload' }]
  if (!u.abgelegt) return [409, { ok: false, fehler: 'datei_fehlt' }]
  if (!u.am) {
    u.am = new Date().toISOString()
    welt.zaehler.dokumente++
  }
  return [200, { ok: true }]
}

/** Der «Speicher»: nimmt eine Datei genau einmal an. Gibt den Status zurück oder nichts, wenn der Weg nicht passt. */
export async function speicherPut(welt, req) {
  if (req.method !== 'PUT' || !req.url?.startsWith(PFAD)) return null
  const teile = []
  for await (const teil of req) teile.push(teil)
  const u = welt.uploads.find((x) => x.id === req.url.slice(PFAD.length).split('?')[0])
  if (!u || u.abgelegt) return 400
  u.abgelegt = true
  u.bytes = Buffer.concat(teile).length
  welt.zaehler.abgelegt++
  return 200
}

/** Was die Kundensicht davon zeigt. */
export function uploadSicht(welt) {
  return {
    upload: { max_mb: 15, typen: TYPEN, pro_anliegen: 3 },
    // Zurückgezogenes steht nicht mehr da.
    uploads: welt.uploads
      .filter((u) => u.am && !u.weg)
      .map(({ id, art, name, am, bytes, anliegen_id }) => ({
        id,
        art,
        name,
        am,
        bytes,
        anliegen_id: anliegen_id ?? null,
      }))
      .reverse(),
  }
}
