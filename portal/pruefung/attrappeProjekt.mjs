// Attrappe: die Zeit nach der Unterschrift. Der Auftrag ist bestätigt, das Projekt läuft, die Seite «Projekt» zeigt
// den Weg bis zur Übergabe als Meilensteine. Erfundene Daten, gleiche Form wie `portal_sicht.projekte`.

const PROJEKT = '77777777-7777-4777-8777-777777777777'
const GEBAEUDE = '33333333-3333-4333-8333-333333333333'

/** Schaltet die Welt «Projekt läuft» ein. `stand`: «vorbereitung» (Montagetermin steht) oder «fertig» (alles abgeschlossen). */
export function projektAn(welt, stand = 'vorbereitung') {
  welt.unterzeichnet = '2027-01-19T08:12:00Z'
  welt.projekt = stand
}

const S = (de, fr, stand, tag) => ({ de, fr, stand, tag })
/** Der Fahrplan «Photovoltaik», wie ihn der Kunde sieht: nur Schritte mit Wortlaut für Kunden. */
const PLAN = [
  [
    'auftrag',
    'Auftrag',
    'Commande',
    [
      S('Werkvertrag unterschrieben', 'Contrat d’entreprise signé', 'erledigt', '2027-01-19'),
      S('Anzahlung eingegangen', 'Acompte reçu', 'erledigt', '2027-01-26'),
    ],
  ],
  [
    'bew',
    'Bewilligungen und Förderung',
    'Autorisations et subventions',
    [
      S(
        'Meldung oder Baugesuch bei der Gemeinde',
        'Annonce ou demande de permis à la commune',
        'erledigt',
        '2027-02-03',
      ),
      S(
        'Anschlussgesuch beim Netzbetreiber',
        'Demande de raccordement auprès du gestionnaire de réseau',
        'laeuft',
        '2027-01-28',
      ),
      S('Förderung bei Kanton oder Gemeinde beantragt', 'Subvention demandée au canton ou à la commune', 'offen'),
    ],
  ],
  [
    'vorb',
    'Vorbereitung',
    'Préparation',
    [
      S('Detailplanung der Anlage', 'Planification détaillée de l’installation', 'erledigt', '2027-02-05'),
      S('Material bestellt', 'Matériel commandé', 'erledigt', '2027-02-08'),
      S('Montagetermin vereinbart', 'Date de montage convenue', 'erledigt', '2027-02-10'),
      S('Gerüst und Absturzsicherung organisiert', 'Échafaudage et protection contre les chutes organisés', 'offen'),
    ],
  ],
  [
    'montage',
    'Montage',
    'Montage',
    [S('Montage', 'Montage', 'offen'), S('Elektroinstallation', 'Installation électrique', 'offen')],
  ],
  [
    'ibn',
    'Inbetriebnahme und Abnahme',
    'Mise en service et réception',
    [
      S('Inbetriebnahme', 'Mise en service', 'offen'),
      S('Sicherheitsnachweis erstellt', 'Rapport de sécurité établi', 'offen'),
      S(
        'Abnahme durch den Netzbetreiber, Zähler montiert',
        'Réception par le gestionnaire de réseau, compteur posé',
        'offen',
      ),
    ],
  ],
  [
    'abschluss',
    'Abschluss',
    'Clôture',
    [
      S('Einmalvergütung bei Pronovo beantragt', 'Rétribution unique demandée à Pronovo', 'offen'),
      S('Überwachung eingerichtet, Dokumentation übergeben', 'Surveillance installée, documentation remise', 'offen'),
      S('Schlussrechnung bezahlt', 'Facture finale payée', 'offen'),
    ],
  ],
]

/** Meilensteine in der Form der Datenbank. Bei «fertig» ist alles erledigt. */
function meilensteine(fr, fertig) {
  const liste = PLAN.map(([phase, de, f, schritte]) => {
    const s = schritte.map((x) => {
      const stand = fertig ? 'erledigt' : x.stand
      return {
        text: fr ? x.fr : x.de,
        stand,
        ...(stand === 'erledigt' ? { am: x.tag ?? '2027-03-19' } : {}),
        ...(stand === 'laeuft' && x.tag ? { eingereicht_am: x.tag } : {}),
      }
    })
    const stand = s.every((x) => x.stand === 'erledigt')
      ? 'erledigt'
      : s.some((x) => x.stand !== 'offen')
        ? 'laeuft'
        : 'offen'
    return { phase, titel: fr ? f : de, stand, jetzt: false, schritte: s }
  })
  // Wie die Datenbank (intern.portal_fahrplan): «Jetzt» ist, wo am weitesten gearbeitet wird. Was davor nicht
  // fertig ist, ist Nachzug.
  const weit = liste.findLastIndex((m) => m.stand !== 'offen')
  const hier =
    weit >= 0 && liste[weit].stand === 'laeuft'
      ? weit
      : [
          liste.findIndex((m, i) => i > weit && m.stand !== 'erledigt'),
          liste.findIndex((m) => m.stand !== 'erledigt'),
        ].find((i) => i >= 0)
  liste.forEach((m, i) => {
    m.jetzt = i === hier
    if (hier !== undefined && i < hier && m.stand !== 'erledigt') m.nachzug = true
  })
  return liste
}

/** Was die Kundensicht zeigt, sobald das Projekt läuft (ersetzt das Vorhaben und ergänzt `projekte`). */
export function projektSicht(welt) {
  if (!welt.projekt) return {}
  const fr = welt.sprache === 'fr'
  const fertig = welt.projekt === 'fertig'
  const vorgang = {
    id: PROJEKT,
    objekt_id: GEBAEUDE,
    titel: fr ? 'Installation solaire avec batterie' : 'Solaranlage mit Speicher',
    station: fertig ? 6 : 3,
    phase: fertig ? 'in_betrieb' : 'montage_geplant',
    satz: fertig
      ? fr
        ? 'Votre installation est en service.'
        : 'Ihre Anlage ist in Betrieb.'
      : fr
        ? 'Votre commande est confirmée. La date du montage est fixée.'
        : 'Ihr Auftrag ist bestätigt. Der Montagetermin steht fest.',
    rueckmeldung: fertig ? null : { art: 'montage', am: '2027-03-08' },
    zustaendig: { name: 'Andreas Meyer' },
  }
  return {
    vorgaenge: [vorgang],
    projekte: [
      {
        ...vorgang,
        ...(fertig ? {} : { montage_ab: '2027-03-08' }),
        meilensteine: meilensteine(fr, fertig),
      },
    ],
  }
}
