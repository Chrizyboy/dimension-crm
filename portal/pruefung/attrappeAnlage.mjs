// Attrappe: die Zeit nach der Inbetriebnahme. Die Anlage steht in der Anlagenakte, der Kunde sieht Komponenten,
// Garantie-Fristen, den Monitoring-Link, den Wartungsvertrag und seine Service-Fälle. Erfundene Daten, gleiche Form
// wie `portal_sicht.anlagen` und `.service`.

const ANLAGE = '99999999-9999-4999-8999-999999999991'
const GEBAEUDE = '33333333-3333-4333-8333-333333333333'

/** Was die Kundensicht zeigt, sobald die Anlage in Betrieb ist (Welt «Projekt fertig»). */
export function anlageSicht(welt) {
  if (welt.projekt !== 'fertig') return { anlagen: [], service: [] }
  const fr = welt.sprache === 'fr'
  const k = (art, de, f, rest) => ({ art, art_text: fr ? f : de, ...rest })
  return {
    anlagen: [
      {
        id: ANLAGE,
        objekt_id: GEBAEUDE,
        leistung_kwp: 13.2,
        ibn_am: '2027-03-24',
        garantie_bis: '2032-03-24',
        garantie_laeuft: true,
        komponenten: [
          k('pv', 'PV-Anlage', 'Installation PV', {
            hersteller: 'LONGi',
            modell: 'Hi-MO 6, 440 W',
            anzahl: 30,
            garantie_bis: '2052-03-24',
            garantie_laeuft: true,
          }),
          k('wechselrichter', 'Wechselrichter', 'Onduleur', {
            hersteller: 'Huawei',
            modell: 'SUN2000-10KTL-M1',
            seriennummer: 'HV2270012345',
            garantie_bis: '2037-03-24',
            garantie_laeuft: true,
          }),
          k('batterie', 'Batterie', 'Batterie', {
            hersteller: 'Huawei',
            modell: 'LUNA2000, 10 kWh',
            seriennummer: 'BT2270098765',
            garantie_bis: '2037-03-24',
            garantie_laeuft: true,
          }),
          k('wallbox', 'Wallbox', 'Borne de recharge', { hersteller: 'Huawei', modell: 'SCharger 22 kW' }),
        ],
        monitoring: { name: 'Huawei FusionSolar', link: 'https://eu5.fusionsolar.huawei.com/' },
        wartung: { paket: 'Comfort', naechste: '2028-03-01' },
      },
    ],
    service: [
      {
        id: '99999999-9999-4999-8999-999999999992',
        nummer: 'S-2027-0031',
        objekt_id: GEBAEUDE,
        anlage_id: ANLAGE,
        art: 'stoerung',
        art_text: fr ? 'Panne' : 'Störung',
        stand: 'termin',
        gemeldet_am: '2027-05-11',
        termin_am: '2027-05-14T07:30:00Z',
        garantie: true,
      },
      {
        id: '99999999-9999-4999-8999-999999999993',
        nummer: 'S-2027-0019',
        objekt_id: GEBAEUDE,
        anlage_id: ANLAGE,
        art: 'monitoring',
        art_text: fr ? 'Monitoring / app' : 'Monitoring / App',
        stand: 'erledigt',
        gemeldet_am: '2027-04-02',
        erledigt_am: '2027-04-03',
      },
    ],
  }
}

/**
 * Werte von jetzt zur Anlage (nur wenn ein Test das einschaltet): `an` = eben gemeldet, `alt` = seit Stunden nichts.
 * Erfundene Beispielwerte, gleiche Form wie `portal_sicht.live` (Anlage → Werte).
 */
export function liveSicht(welt) {
  if (!welt.live || welt.projekt !== 'fertig') return {}
  const vor = welt.live === 'alt' ? 5 * 3600000 : 3 * 60000
  return {
    live: {
      [ANLAGE]: {
        stand_am: new Date(Date.now() - vor).toISOString(),
        quelle: 'Huawei FusionSolar',
        pv_w: 4200,
        haus_w: 1150,
        speicher_w: 2000,
        netz_w: 1050,
        speicher_prozent: 68,
        heute_wh: 18400,
      },
    },
  }
}
