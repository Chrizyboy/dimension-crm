// Teil der Attrappe: Richtpreis (Richtofferte, nicht bestellbar) mit «Termin anfragen» und die Anfrage «Weitere
// Leistungen». Hält sich an denselben Vertrag wie die Edge Function: eine offene Terminanfrage je Richtofferte,
// nur Leistungen aus der Liste, dieselbe Kennung zweimal bleibt eine Anfrage. Alle Angaben sind erfunden.

export const RICHT = '44444444-4444-4444-8444-444444444444'
const RICHT_OFFERTE = '55555555-5555-4555-8555-555555555555'
/** k, Name DE, Name FR */
const LEISTUNGEN = [
  ['batterie', 'Batteriespeicher', 'Batterie de stockage'],
  ['ladestation', 'Ladestation fürs Elektroauto', 'Borne de recharge'],
  ['waermepumpe', 'Wärmepumpe', 'Pompe à chaleur'],
  ['wartung', 'Wartungsvertrag', 'Contrat d’entretien'],
]

/** Für die Tests: versetzt die Attrappe in die Zeit «Richtpreis liegt bereit». */
export function richtAn(welt) {
  welt.richt = { anfrage: null }
}

const leistungen = (fr) => LEISTUNGEN.map(([k, de, f]) => ({ k, name: fr ? f : de }))

/** Beantwortet eine Anfrage mit Zweck (Termin zur Richtofferte oder weitere Leistung). */
export function anfrageAktion(welt, a) {
  welt.zaehler.anfrage++
  const bis = '2027-01-21'
  // Dieselbe Sendung nochmals: dieselbe Antwort, nichts Neues.
  if (welt.anliegen.some((x) => x.id === a.id)) return [200, { ok: true, rueckmeldung_bis: bis }]
  const bemerkung = typeof a.text === 'string' ? a.text.trim() : ''
  if (bemerkung.length > 500) return [400, { ok: false, fehler: 'text' }]
  let text
  if (a.zweck === 'termin') {
    if (!welt.richt || a.fassung !== RICHT) return [404, { ok: false, fehler: 'dokument' }]
    const offen = welt.anliegen.find((x) => x.id === welt.richt.anfrage && !x.antwort)
    if (offen) return [200, { ok: true, rueckmeldung_bis: offen.rueckmeldung_bis }]
    text =
      'Terminanfrage zur Richtofferte H-2027-0050: Ich wünsche einen Termin bei mir vor Ort.' +
      (bemerkung ? ` Mir passt: ${bemerkung}` : '')
    welt.richt.anfrage = a.id
  } else if (a.zweck === 'leistung') {
    const alle = leistungen(false)
    if (!Array.isArray(a.leistungen) || !a.leistungen.length || a.leistungen.some((k) => !alle.some((l) => l.k === k)))
      return [400, { ok: false, fehler: 'leistung' }]
    const namen = alle.filter((l) => a.leistungen.includes(l.k)).map((l) => l.name)
    text = `Anfrage für eine weitere Leistung: ${namen.join(', ')}.` + (bemerkung ? ` Bemerkung: ${bemerkung}` : '')
  } else return [400, { ok: false, fehler: 'art' }]
  welt.anliegen.push({
    id: a.id,
    art: 'nachricht',
    zweck: a.zweck,
    text,
    am: new Date().toISOString(),
    fassung_id: a.zweck === 'termin' ? RICHT : null,
    objekt_id: a.objekt ?? null,
    ich: true,
    von: 'Hans Meier',
    stand: 'offen',
    nummer: null,
    termin_am: null,
    rueckmeldung_bis: bis,
    ueberfaellig: false,
    antwort: null,
    beantwortet_am: null,
    beantwortet_von: null,
  })
  welt.zaehler.vorgaenge++
  return [200, { ok: true, rueckmeldung_bis: bis }]
}

/** Was die Kundensicht zeigt: immer die Liste der Leistungen; mit Richtpreis statt Offerte und Vertrag den Richtpreis. */
export function anfrageSicht(welt) {
  const fr = welt.sprache === 'fr'
  const liste = { leistungen: leistungen(fr) }
  if (!welt.richt) return liste
  const a = welt.anliegen.find((x) => x.id === welt.richt.anfrage)
  return {
    ...liste,
    wahl: [],
    projekte: [],
    zahlungen: [],
    rechnungen: [],
    anlagen: [],
    service: [],
    dokumente: [
      {
        id: RICHT,
        art: 'offerte',
        titel: fr ? 'Offre indicative H-2027-0050' : 'Richtofferte H-2027-0050',
        fassung: 1,
        freigegeben_am: '2027-01-14T09:00:00Z',
        annahme_bis: null,
        offen: true,
        unterschrift: null,
        offerte_id: RICHT_OFFERTE,
        richtpreis: true,
        termin_anfrage: a ? { am: a.am, offen: !a.antwort, rueckmeldung_bis: a.rueckmeldung_bis } : null,
      },
    ],
    erledigt: [
      {
        art: 'offerte_bereit',
        am: '2027-01-14T09:00:00Z',
        text: fr ? 'Prix indicatif mis à votre disposition' : 'Richtpreis für Sie bereitgestellt',
      },
    ],
    vorgaenge: [
      {
        id: 'v1',
        titel: fr ? 'Installation solaire' : 'Solaranlage',
        station: 1,
        phase: 'offerte_bereit',
        satz: fr ? 'Nous avons établi votre offre.' : 'Wir haben Ihre Offerte erstellt.',
        rueckmeldung: null,
        zustaendig: { name: 'Loris Pisciotta' },
        offerte_id: RICHT_OFFERTE,
        werkvertrag_id: null,
      },
    ],
  }
}
