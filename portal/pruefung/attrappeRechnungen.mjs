// Attrappe: Zahlungsplan und Rechnungen zum laufenden Projekt. Erfundene Daten, gleiche Form wie
// `portal_sicht.zahlungen` und `.rechnungen`.

const PROJEKT = '77777777-7777-4777-8777-777777777777'
export const RECHNUNG_1 = '88888888-8888-4888-8888-888888888881'
export const RECHNUNG_2 = '88888888-8888-4888-8888-888888888882'
const RECHNUNG_3 = '88888888-8888-4888-8888-888888888883'

/** Was die Kundensicht zeigt, sobald das Projekt läuft: drei Raten (bezahlt, offen, folgt) und eine Service-Rechnung. */
export function rechnungenSicht(welt) {
  if (!welt.projekt && !welt.plan) return { zahlungen: [], rechnungen: [] }
  // Vor dem Projekt: der Zahlungsplan des Vertrags, noch nichts verrechnet.
  if (!welt.projekt)
    return {
      zahlungen: [
        {
          projekt_id: 'v1',
          titel: 'Solaranlage mit Speicher',
          summe_rappen: 3845000,
          bezahlt_rappen: 0,
          raten: [
            { text: '40 % bei Vertragsunterzeichnung', betrag_rappen: 1538000, stand: 'folgt' },
            { text: '30 % vor Beginn der Arbeiten', betrag_rappen: 1153500, stand: 'folgt' },
            { text: '30 % nach Inbetriebnahme', betrag_rappen: 1153500, stand: 'folgt' },
          ],
        },
      ],
      rechnungen: [],
    }
  const fr = welt.sprache === 'fr'
  const fertig = welt.projekt === 'fertig'
  const r1 = {
    id: RECHNUNG_1,
    nummer: 'RE-2027-0012',
    art: 'anzahlung',
    datum: '2027-01-19',
    faellig_am: '2027-01-29',
    betrag_rappen: 1538000,
    bezahlt_rappen: 1538000,
    offen_rappen: 0,
    stand: 'bezahlt',
    bezahlt_am: '2027-01-26',
    pdf: true,
  }
  const r2 = {
    id: RECHNUNG_2,
    nummer: 'RE-2027-0031',
    art: 'teilzahlung',
    datum: '2027-02-10',
    faellig_am: '2027-03-01',
    betrag_rappen: 1153500,
    bezahlt_rappen: fertig ? 1153500 : 0,
    offen_rappen: fertig ? 0 : 1153500,
    stand: fertig ? 'bezahlt' : 'offen',
    ...(fertig ? { bezahlt_am: '2027-02-24' } : {}),
    pdf: true,
  }
  return {
    zahlungen: [
      {
        projekt_id: PROJEKT,
        titel: fr ? 'Installation solaire avec batterie' : 'Solaranlage mit Speicher',
        summe_rappen: 3845000,
        bezahlt_rappen: fertig ? 3845000 : 1538000,
        raten: [
          {
            text: '40 % bei Vertragsunterzeichnung',
            betrag_rappen: 1538000,
            stand: 'bezahlt',
            bezahlt_am: '2027-01-26',
            rechnung: r1,
          },
          {
            text: '30 % bei Montagebeginn',
            betrag_rappen: 1153500,
            stand: r2.stand,
            ...(fertig ? { bezahlt_am: '2027-02-24' } : {}),
            rechnung: r2,
          },
          fertig
            ? { text: '30 % nach Inbetriebnahme', betrag_rappen: 1153500, stand: 'bezahlt', bezahlt_am: '2027-03-30' }
            : { text: '30 % nach Inbetriebnahme', betrag_rappen: 1153500, stand: 'folgt' },
        ],
      },
    ],
    rechnungen: fertig
      ? [
          {
            id: RECHNUNG_3,
            nummer: 'RE-2027-0144',
            art: 'wartung',
            titel: fr ? 'Contrat d’entretien Comfort 2027' : 'Wartungsvertrag Comfort 2027',
            datum: '2027-04-02',
            faellig_am: '2027-05-02',
            betrag_rappen: 32000,
            bezahlt_rappen: 0,
            offen_rappen: 32000,
            stand: 'offen',
            pdf: false,
          },
        ]
      : [],
  }
}

/** Beantwortet «Rechnung öffnen» wie die Edge Function: Link nur für Rechnungen mit abgelegtem PDF. */
export function rechnungAktion(welt, a, port) {
  if (a.aktion !== 'rechnung') return null
  if (!welt.projekt || (a.rechnung !== RECHNUNG_1 && a.rechnung !== RECHNUNG_2))
    return [404, { ok: false, fehler: 'dokument' }]
  welt.zaehler.rechnungGeoeffnet++
  return [200, { ok: true, titel: 'Rechnung', url: `http://127.0.0.1:${port}/datei/${a.rechnung}.pdf` }]
}
