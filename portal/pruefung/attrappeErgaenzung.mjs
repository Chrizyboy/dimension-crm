// Teil der Attrappe: die Ergänzungen vom 1.1.2027. Eigenen Upload ansehen oder zurückziehen, Foto an eine
// Störungsmeldung hängen, Rückfrage auf eine Antwort, Inbetriebnahme-Protokoll. Gleicher Vertrag wie die Edge Function.

const PRO_ANLIEGEN = 3
const PROTOKOLL = '99999999-9999-4999-8999-9999999999a1'
const GEBAEUDE = '33333333-3333-4333-8333-333333333333'

const PROJEKT = '77777777-7777-4777-8777-777777777777'

/** Offene Punkte nach der Abnahme (nur wenn ein Test sie einschaltet): Vorbehalte, eigene Meldung, Reklamation vom Telefon. */
export function maengelSicht(welt) {
  if (!welt.projekt || !welt.maengel) return { maengel: [] }
  const fr = welt.sprache === 'fr'
  const m = (id, quelle, rest) => ({ id, projekt_id: PROJEKT, art: 'mangel', quelle, stand: 'offen', ...rest })
  return {
    maengel: [
      m('99999999-9999-4999-8999-9999999999b1', 'abnahme', {
        text: fr ? 'Le couvercle du chemin de câbles manque' : 'Abdeckung am Kabelkanal fehlt',
        seit: '2027-03-24',
      }),
      m('99999999-9999-4999-8999-9999999999b2', 'portal', {
        text: fr ? 'L’onduleur a une rayure à l’avant.' : 'Der Wechselrichter hat vorne einen Kratzer.',
        seit: '2027-03-26',
        fall: 'S-2027-0007',
      }),
      m('99999999-9999-4999-8999-9999999999b3', 'service', { seit: '2027-03-27', fall: 'S-2027-0008' }),
      m('99999999-9999-4999-8999-9999999999b4', 'abnahme', {
        art: 'restarbeit',
        text: fr ? 'Étiquetage dans le tableau' : 'Beschriftung im Tableau',
        seit: '2027-03-24',
        stand: 'erledigt',
        erledigt_am: '2027-03-29',
      }),
      // Von Hand im Projekt erfasst und mit dem Häkchen «für Kunde» freigegeben (nur wenn ein Test es einschaltet).
      ...(welt.maengelHand
        ? [
            m('99999999-9999-4999-8999-9999999999b5', 'hand', {
              art: 'restarbeit',
              text: fr ? 'Nous livrons encore le cache de l’onduleur' : 'Blende am Wechselrichter liefern wir nach',
              seit: '2027-03-25',
              ...(welt.maengelHand === 'erledigt' ? { stand: 'erledigt', erledigt_am: '2027-03-30' } : {}),
            }),
          ]
        : []),
    ].filter((x) => welt.maengel === 'alle' || x.stand === 'erledigt'),
  }
}

/** Das freigegebene Inbetriebnahme-Protokoll, sobald die Anlage läuft (Welt «Projekt fertig») und solange es freigegeben ist. */
export function protokollSicht(welt) {
  if (welt.projekt !== 'fertig' || welt.protokollWeg) return { protokolle: [] }
  return {
    protokolle: [
      {
        id: PROTOKOLL,
        objekt_id: GEBAEUDE,
        datum: '2027-03-24',
        nummer: 'R0042',
        projekt: 'H-2027-0050',
        freigegeben_am: '2027-03-25T08:10:00Z',
      },
    ],
  }
}

/** Beantwortet die Aktionen dieser Datei; `null`, wenn die Aktion nicht hierher gehört. */
export function ergaenzungAktion(welt, a, port) {
  const upload = (id) => welt.uploads.find((x) => x.id === id && x.am && !x.weg)
  if (a.aktion === 'upload_datei') {
    const u = upload(a.id)
    if (!u) return [404, { ok: false, fehler: 'upload' }]
    welt.zaehler.uploadGeoeffnet++
    return [200, { ok: true, titel: u.name, url: `http://127.0.0.1:${port}/datei/${u.id}.pdf` }]
  }
  if (a.aktion === 'protokoll_datei') {
    if (a.id !== PROTOKOLL || !protokollSicht(welt).protokolle.length) return [404, { ok: false, fehler: 'dokument' }]
    welt.zaehler.protokollGeoeffnet++
    return [
      200,
      { ok: true, titel: 'Inbetriebnahme-Protokoll R0042', url: `http://127.0.0.1:${port}/datei/protokoll.pdf` },
    ]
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
