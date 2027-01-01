// Teil der Attrappe: die Offerte zum Zusammenstellen. Hält sich an denselben Vertrag wie die Edge Function: wählbar
// sind nur die Komponenten der Offerte, die Regeln werden beim Senden nochmals geprüft, ein offener Wunsch je Fassung.
// Alle Namen und Preise sind erfunden.

export const OFFERTE = '22222222-2222-4222-8222-222222222222'
export const GRUND = 3_845_000
/** k, Name DE, Name FR, Preis inkl. MWST in Rappen, braucht, nicht_mit, empfohlen */
const OPTIONEN = [
  ['a000000001', 'Batteriespeicher 10 kWh', 'Batterie de stockage 10 kWh', 745_890, [], ['a000000002'], true],
  ['a000000002', 'Batteriespeicher 15 kWh', 'Batterie de stockage 15 kWh', 1_037_760, [], ['a000000001'], false],
  ['a000000003', 'Notstrom-Umschaltung', 'Commutation de secours', 145_935, ['a000000001', 'a000000002'], [], false],
  ['a000000004', 'Ladestation 11 kW', 'Borne de recharge 11 kW', 258_360, [], [], true],
  [
    'a000000005',
    'Lastmanagement für die Ladestation',
    'Gestion de charge pour la borne',
    74_590,
    ['a000000004'],
    [],
    false,
  ],
]

/** Für die Tests: versetzt die Attrappe in die Zeit «Offerte bereit», mit freigeschalteter Auswahl. */
export function wahlAn(welt) {
  welt.wahl = { wunsch: null }
}

export const optionen = (fr) =>
  OPTIONEN.map(([k, de, f, preis, braucht, nicht_mit, empfohlen]) => ({
    k,
    name: fr ? f : de,
    gruppe: 'Solarstromanlage',
    menge: 1,
    einheit: 'St.',
    preis_inkl_rappen: preis,
    braucht,
    nicht_mit,
    empfohlen,
  }))

/** Dieselbe Prüfung wie in der Datenbank (intern.portal_wahl_pruefen). */
export function gehtZusammen(auswahl) {
  const alle = optionen(false)
  if (!Array.isArray(auswahl) || new Set(auswahl).size !== auswahl.length) return false
  return auswahl.every((k) => {
    const o = alle.find((x) => x.k === k)
    if (!o) return false
    if (o.braucht.length && !o.braucht.some((b) => auswahl.includes(b))) return false
    return !o.nicht_mit.some((n) => auswahl.includes(n))
  })
}

/** Beantwortet den Wunsch zur Offerte. */
export function wahlAktion(welt, a) {
  welt.zaehler.wunsch++
  if (!welt.wahl || a.fassung !== OFFERTE)
    return [welt.wahl ? 404 : 409, { ok: false, fehler: welt.wahl ? 'dokument' : 'geaendert' }]
  // Dieselbe Sendung nochmals: dieselbe Antwort, nichts Neues.
  if (welt.anliegen.some((x) => x.id === a.id || x.wunsch?.letzte_id === a.id))
    return [200, { ok: true, rueckmeldung_bis: '2027-01-18', summe_inkl_rappen: null }]
  if (!gehtZusammen(a.auswahl)) return [400, { ok: false, fehler: 'auswahl' }]
  const offen = welt.anliegen.find((x) => x.id === welt.wahl.wunsch && !x.antwort)
  if (!offen && a.auswahl.length === 0) return [400, { ok: false, fehler: 'auswahl' }]
  const gewaehlt = optionen(false).filter((o) => a.auswahl.includes(o.k))
  const summe = gewaehlt.reduce((s, o) => s + o.preis_inkl_rappen, GRUND)
  const text = gewaehlt.length
    ? `Wunsch zur Offerte H-2027-0042 (Fassung 1): bitte mit ${gewaehlt.map((o) => o.name).join(', ')}.`
    : 'Offerte H-2027-0042: doch ohne Zusätze, so wie offeriert.'
  const wunsch = { auswahl: a.auswahl, summe_inkl_rappen: summe, bemerkung: a.bemerkung ?? null, letzte_id: a.id }
  if (offen) {
    // Ein offener Wunsch je Fassung: der zweite ändert den ersten.
    Object.assign(offen, { text, wunsch })
    welt.zaehler.wunschGeaendert++
  } else {
    welt.wahl.wunsch = a.id
    welt.anliegen.push({
      id: a.id,
      art: 'nachricht',
      text,
      wunsch,
      am: new Date().toISOString(),
      fassung_id: OFFERTE,
      objekt_id: null,
      ich: true,
      von: 'Hans Meier',
      stand: 'offen',
      nummer: null,
      termin_am: null,
      rueckmeldung_bis: '2027-01-18',
      ueberfaellig: false,
      antwort: null,
      beantwortet_am: null,
      beantwortet_von: null,
    })
    welt.zaehler.vorgaenge++
  }
  return [200, { ok: true, rueckmeldung_bis: '2027-01-18', summe_inkl_rappen: summe }]
}

/** Was die Kundensicht in der Zeit «Offerte bereit» zeigt (ersetzt Vorhaben, Unterlagen und «Bisher erledigt»). */
export function wahlSicht(welt, vertrag = null, dokument = null) {
  if (!welt.wahl) return { wahl: [] }
  const fr = welt.sprache === 'fr'
  const fertig = !!dokument && !!welt.unterzeichnet
  const a = welt.anliegen.find((x) => x.id === welt.wahl.wunsch)
  const titel = fr ? 'Offre installation solaire' : 'Offerte Solaranlage'
  return {
    dokumente: [
      ...(dokument ? [dokument] : []),
      {
        id: OFFERTE,
        art: 'offerte',
        titel,
        fassung: 1,
        freigegeben_am: '2027-01-14T09:00:00Z',
        annahme_bis: '2027-02-13T22:59:59Z',
        offen: true,
        unterschrift: null,
      },
    ],
    erledigt: [
      ...(fertig
        ? [
            {
              art: 'vertrag_unterzeichnet',
              am: welt.unterzeichnet,
              text: fr ? 'Contrat d’entreprise signé' : 'Werkvertrag unterschrieben',
            },
          ]
        : []),
      {
        art: 'offerte_bereit',
        am: '2027-01-14T09:00:00Z',
        text: fr ? 'Offre mise à votre disposition' : 'Offerte für Sie bereitgestellt',
      },
      {
        art: 'termin_bestaetigt',
        am: '2027-01-12T13:00:00Z',
        text: fr ? 'Rendez-vous chez vous' : 'Termin bei Ihnen zu Hause',
      },
    ],
    vorgaenge: [
      fertig
        ? {
            id: 'v1',
            titel: fr ? 'Installation solaire' : 'Solaranlage',
            station: 3,
            phase: 'vorbereitung',
            satz: fr
              ? 'Votre commande est confirmée. Nous préparons le montage.'
              : 'Ihr Auftrag ist bestätigt. Wir bereiten die Montage vor.',
            rueckmeldung: null,
            zustaendig: { name: 'Loris Pisciotta' },
          }
        : {
            id: 'v1',
            titel: fr ? 'Installation solaire' : 'Solaranlage',
            station: 1,
            phase: 'offerte_bereit',
            satz: fr ? 'Votre offre est prête.' : 'Ihre Offerte ist bereit.',
            rueckmeldung: { art: 'melden', am: '2027-01-21', spaetestens: true },
            zustaendig: { name: 'Loris Pisciotta' },
          },
    ],
    wahl: [
      {
        fassung_id: OFFERTE,
        titel,
        annahme_bis: '2027-02-13T22:59:59Z',
        grund_inkl_rappen: GRUND,
        mwst: 8.1,
        optionen: optionen(fr),
        vertrag,
        wunsch: a
          ? {
              id: a.id,
              am: a.am,
              auswahl: a.wunsch.auswahl,
              summe_inkl_rappen: a.wunsch.summe_inkl_rappen,
              bemerkung: a.wunsch.bemerkung,
              offen: !a.antwort,
              rueckmeldung_bis: a.rueckmeldung_bis,
              antwort: a.antwort,
              beantwortet_am: a.beantwortet_am,
              beantwortet_von: a.beantwortet_von,
            }
          : null,
      },
    ],
  }
}
