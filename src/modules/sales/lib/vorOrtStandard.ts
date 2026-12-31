import type { VorOrtEinstellung, VorOrtFeld, Zweisprachig } from './vorOrt'

const o = (wert: string, de: string, fr: string) => ({ wert, de, fr })
const t = (de: string, fr: string): Zweisprachig => ({ de, fr })

const JA_NEIN = [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non'), o('spaeter', 'Später', 'Plus tard')]
const ZUSTAND = [o('gut', 'Gut', 'Bon'), o('mittel', 'Mittel', 'Moyen'), o('schlecht', 'Schlecht', 'Mauvais')]

const AUSRICHTUNG: VorOrtFeld = {
  schluessel: 'ausrichtung',
  text: t('Ausrichtung', 'Orientation'),
  art: 'wahl',
  optionen: [
    o('sued', 'Süd', 'Sud'),
    o('suedost', 'Südost', 'Sud-est'),
    o('suedwest', 'Südwest', 'Sud-ouest'),
    o('ost', 'Ost', 'Est'),
    o('west', 'West', 'Ouest'),
    o('ost_west', 'Ost-West', 'Est-ouest'),
    o('nord', 'Nord', 'Nord'),
    o('flach', 'Flachdach', 'Toit plat'),
  ],
}

const MATERIAL: VorOrtFeld = {
  schluessel: 'material',
  text: t('Dachmaterial', 'Matériau du toit'),
  art: 'wahl',
  optionen: [
    o('tonziegel', 'Tonziegel', 'Tuiles en terre cuite'),
    o('betonziegel', 'Betonziegel', 'Tuiles en béton'),
    o('eternit', 'Eternit / Faserzement', 'Eternit / fibrociment'),
    o('blech', 'Blech / Trapez', 'Tôle / trapèze'),
    o('flach_kies', 'Flachdach Kies', 'Toit plat gravier'),
    o('flach_begruent', 'Flachdach begrünt', 'Toit plat végétalisé'),
    o('schiefer', 'Schiefer', 'Ardoise'),
    o('andere', 'Andere', 'Autre'),
  ],
}

const FLAECHE: VorOrtFeld = {
  schluessel: 'flaeche',
  text: t('Dachfläche', 'Surface du toit'),
  art: 'zahl',
  einheit: 'm²',
}
const DACHZUSTAND: VorOrtFeld = {
  schluessel: 'dachzustand',
  text: t('Zustand Dach', 'État du toit'),
  art: 'wahl',
  optionen: ZUSTAND,
}

/**
 * Standard-Checklisten des Vor-Ort-Termins (Chris 31.12.2026, Ablauf «Vor-Ort-Termin Halora»): Allgemein für jeden
 * Termin, dazu je Bereich Angaben und Pflichtfotos. Eine Einstellung `vor_ort` in der Datenbank ersetzt sie.
 */
export const VOR_ORT_STANDARD: VorOrtEinstellung = {
  allgemein: {
    schluessel: 'allgemein',
    text: t('Bei jedem Termin', 'À chaque rendez-vous'),
    felder: [
      { schluessel: 'entscheider', text: t('Wer entscheidet?', 'Qui décide ?'), art: 'text' },
      { schluessel: 'wuensche', text: t('Wünsche des Kunden', 'Souhaits du client'), art: 'notiz' },
      { schluessel: 'zeitplan', text: t('Wann soll gebaut werden?', 'Quand réaliser les travaux ?'), art: 'text' },
      {
        schluessel: 'finanzierung',
        text: t('Finanzierung', 'Financement'),
        art: 'wahl',
        optionen: [
          o('eigen', 'Eigenmittel', 'Fonds propres'),
          o('kredit', 'Finanzierung', 'Financement'),
          o('contracting', 'Contracting', 'Contracting'),
          o('offen', 'Noch offen', 'Pas encore décidé'),
        ],
      },
      {
        schluessel: 'zugang',
        text: t(
          'Zugang Baustelle (Zufahrt, Gerüst, Kran, Parkplatz)',
          'Accès au chantier (accès, échafaudage, grue, parking)',
        ),
        art: 'text',
      },
      {
        schluessel: 'notiz',
        text: t(
          'Besonderheiten (Denkmalschutz, Asbest, Nachbarn …)',
          'Particularités (patrimoine, amiante, voisins …)',
        ),
        art: 'notiz',
        pflicht: false,
      },
      { schluessel: 'naechster_schritt', text: t('Nächster Schritt', 'Prochaine étape'), art: 'text' },
      { schluessel: 'naechster_schritt_am', text: t('Bis wann', "Jusqu'au"), art: 'datum' },
    ],
    fotos: [
      { schluessel: 'rechnung', text: t('Strom- oder Heizkostenrechnung', 'Facture d’électricité ou de chauffage') },
    ],
  },
  bereiche: [
    {
      schluessel: 'pv',
      text: t('Solar', 'Solaire'),
      felder: [
        FLAECHE,
        AUSRICHTUNG,
        { schluessel: 'neigung', text: t('Neigung', 'Inclinaison'), art: 'zahl', einheit: '°' },
        MATERIAL,
        DACHZUSTAND,
        { schluessel: 'anschluss', text: t('Hausanschluss', 'Raccordement'), art: 'zahl', einheit: 'A' },
        {
          schluessel: 'verbrauch',
          text: t('Stromverbrauch', 'Consommation électrique'),
          art: 'zahl',
          einheit: 'kWh/Jahr',
        },
        {
          schluessel: 'wunsch_batterie',
          text: t('Batterie gewünscht', 'Batterie souhaitée'),
          art: 'wahl',
          optionen: JA_NEIN,
        },
        {
          schluessel: 'wunsch_eauto',
          text: t('E-Auto / Ladestation', 'Voiture électrique / borne'),
          art: 'wahl',
          optionen: JA_NEIN,
        },
      ],
      fotos: [
        { schluessel: 'dach', text: t('Dach (jede Seite)', 'Toit (chaque pan)') },
        { schluessel: 'zaehler', text: t('Zähler', 'Compteur') },
        { schluessel: 'verteilung', text: t('Verteilung', 'Tableau électrique') },
        { schluessel: 'hak', text: t('Hausanschlusskasten mit Etikett', 'Coffret de raccordement avec étiquette') },
        { schluessel: 'platz_wr', text: t('Platz Wechselrichter / Batterie', 'Emplacement onduleur / batterie') },
        { schluessel: 'kabelweg', text: t('Kabelweg', 'Cheminement des câbles') },
      ],
    },
    {
      schluessel: 'waermepumpe',
      text: t('Wärmepumpe', 'Pompe à chaleur'),
      felder: [
        {
          schluessel: 'heizung_heute',
          text: t('Heizung heute', 'Chauffage actuel'),
          art: 'wahl',
          optionen: [
            o('oel', 'Öl', 'Mazout'),
            o('gas', 'Gas', 'Gaz'),
            o('elektro', 'Elektro', 'Électrique'),
            o('holz', 'Holz / Pellets', 'Bois / pellets'),
            o('waermepumpe', 'Wärmepumpe', 'Pompe à chaleur'),
            o('andere', 'Andere', 'Autre'),
          ],
        },
        {
          schluessel: 'heizung_verbrauch',
          text: t('Verbrauch pro Jahr (Liter Öl, m³ Gas, kWh)', 'Consommation annuelle (litres, m³, kWh)'),
          art: 'text',
        },
        { schluessel: 'baujahr', text: t('Baujahr Haus', 'Année de construction'), art: 'zahl' },
        { schluessel: 'wohnflaeche', text: t('Wohnfläche', 'Surface habitable'), art: 'zahl', einheit: 'm²' },
        {
          schluessel: 'waermeabgabe',
          text: t('Wärmeabgabe', 'Émission de chaleur'),
          art: 'wahl',
          optionen: [
            o('boden', 'Bodenheizung', 'Chauffage au sol'),
            o('radiatoren', 'Radiatoren', 'Radiateurs'),
            o('beides', 'Beides', 'Les deux'),
          ],
        },
        {
          schluessel: 'warmwasser',
          text: t('Warmwasser', 'Eau chaude'),
          art: 'wahl',
          optionen: [
            o('heizung', 'Über die Heizung', 'Par le chauffage'),
            o('boiler', 'Elektroboiler', 'Boiler électrique'),
            o('andere', 'Andere', 'Autre'),
          ],
        },
        {
          schluessel: 'standort_aussen',
          text: t('Standort Aussengerät, Abstand zum Nachbarn', 'Emplacement unité extérieure, distance au voisin'),
          art: 'text',
        },
      ],
      fotos: [
        { schluessel: 'heizraum', text: t('Heizraum', 'Chaufferie') },
        { schluessel: 'heizung', text: t('Typenschild Heizkessel', 'Plaque signalétique chaudière') },
        { schluessel: 'tank', text: t('Tank', 'Citerne'), pflicht: false },
        { schluessel: 'aussen_wp', text: t('Standort Aussengerät', 'Emplacement unité extérieure') },
        { schluessel: 'verteilung', text: t('Verteilung', 'Tableau électrique') },
      ],
    },
    {
      schluessel: 'klima',
      text: t('Klima', 'Climatisation'),
      felder: [
        { schluessel: 'raeume', text: t('Räume und Fläche', 'Pièces et surface'), art: 'text' },
        { schluessel: 'innengeraete', text: t('Anzahl Innengeräte', 'Nombre d’unités intérieures'), art: 'zahl' },
        { schluessel: 'leitungsweg', text: t('Leitungsweg', 'Cheminement des conduites'), art: 'text' },
        { schluessel: 'standort_klima', text: t('Standort Aussengerät', 'Emplacement unité extérieure'), art: 'text' },
        {
          schluessel: 'strom_klima',
          text: t('Stromanschluss in der Nähe', 'Alimentation électrique à proximité'),
          art: 'text',
        },
      ],
      fotos: [
        { schluessel: 'raeume', text: t('Jeder Raum', 'Chaque pièce') },
        { schluessel: 'fassade', text: t('Fassade beim Aussengerät', 'Façade à l’unité extérieure') },
      ],
    },
    {
      schluessel: 'dach',
      text: t('Dach', 'Toiture'),
      felder: [
        FLAECHE,
        MATERIAL,
        DACHZUSTAND,
        {
          schluessel: 'daemmung',
          text: t('Dämmung', 'Isolation'),
          art: 'wahl',
          optionen: [
            o('keine', 'Keine', 'Aucune'),
            o('teilweise', 'Teilweise', 'Partielle'),
            o('gut', 'Gut', 'Bonne'),
            o('unbekannt', 'Unbekannt', 'Inconnue'),
          ],
        },
        { schluessel: 'spengler', text: t('Spenglerarbeiten', 'Ferblanterie'), art: 'text', pflicht: false },
        { schluessel: 'geruest', text: t('Zugang für Gerüst', 'Accès pour l’échafaudage'), art: 'text' },
      ],
      fotos: [
        { schluessel: 'dach', text: t('Ganzes Dach', 'Toit entier') },
        { schluessel: 'dach_schaden', text: t('Schäden im Detail', 'Dégâts en détail') },
        { schluessel: 'dachrand', text: t('Dachrand', 'Bord du toit') },
      ],
    },
  ],
}
