import type { VorOrtTeil } from './vorOrt'
import { FOTO_VERTEILUNG, FOTO_ZAEHLER, JA_NEIN_UNKLAR, o, t } from './vorOrtBausteine'

/** Checkliste Waermepumpe (Vor-Ort-Termin). */
export const WAERMEPUMPE: VorOrtTeil = {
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
    { schluessel: 'heizung_baujahr', text: t('Baujahr Heizung', 'Année du chauffage'), art: 'zahl' },
    {
      schluessel: 'heizung_verbrauch',
      text: t('Heizverbrauch pro Jahr', 'Consommation de chauffage annuelle'),
      art: 'zahl',
      hinweis: t('Mittel der letzten 2–3 Jahre, wenn bekannt.', 'Moyenne des 2–3 dernières années si connue.'),
    },
    {
      schluessel: 'heizung_einheit',
      text: t('Einheit', 'Unité'),
      art: 'wahl',
      optionen: [
        o('liter', 'Liter Öl', 'Litres mazout'),
        o('m3', 'm³ Gas', 'm³ gaz'),
        o('kwh', 'kWh', 'kWh'),
        o('ster', 'Ster / t Holz', 'Stères / t bois'),
      ],
    },
    {
      schluessel: 'heizleistung',
      text: t('Leistung heutige Heizung', 'Puissance du chauffage actuel'),
      art: 'zahl',
      einheit: 'kW',
      pflicht: false,
      hinweis: t('Vom Typenschild; sonst reicht das Foto.', 'Sur la plaque ; sinon la photo suffit.'),
    },
    { schluessel: 'wohnflaeche', text: t('Beheizte Fläche', 'Surface chauffée'), art: 'zahl', einheit: 'm²' },
    { schluessel: 'personen', text: t('Personen im Haushalt', 'Personnes dans le ménage'), art: 'zahl' },
    {
      schluessel: 'saniert',
      text: t('Schon saniert (Fenster, Fassade, Dach)', 'Déjà rénové (fenêtres, façade, toit)'),
      art: 'wahl',
      optionen: [
        o('nichts', 'Nichts', 'Rien'),
        o('teilweise', 'Teilweise', 'En partie'),
        o('umfassend', 'Umfassend', 'Entièrement'),
      ],
    },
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
      schluessel: 'vorlauf',
      text: t('Vorlauftemperatur bei Kälte', 'Température de départ par grand froid'),
      art: 'wahl',
      hinweis: t('Von der Regelung oder Heizkurve ablesen.', 'Lire sur la régulation ou la courbe de chauffe.'),
      optionen: [
        o('35', 'bis 35 °C', 'jusqu’à 35 °C'),
        o('45', '35–45 °C', '35–45 °C'),
        o('55', '45–55 °C', '45–55 °C'),
        o('hoch', 'über 55 °C', 'plus de 55 °C', true),
        o('unbekannt', 'Unbekannt', 'Inconnue', true),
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
      schluessel: 'tank_rueckbau',
      text: t('Tank zurückbauen', 'Démonter la citerne'),
      art: 'wahl',
      optionen: JA_NEIN_UNKLAR,
      wenn: { feld: 'heizung_heute', ist: ['oel'] },
    },
    {
      schluessel: 'einbringweg',
      text: t('Einbringweg: engste Tür oder Treppe', 'Accès : porte ou escalier le plus étroit'),
      art: 'zahl',
      einheit: 'cm',
    },
    {
      schluessel: 'standort_aussen',
      text: t('Standort Aussengerät', 'Emplacement unité extérieure'),
      art: 'text',
      hinweis: t(
        'Abstand zum nächsten Schlaf- oder Wohnzimmerfenster (eigenes und Nachbar), Kondensat-Ablauf.',
        'Distance à la fenêtre de chambre ou de séjour la plus proche (propre et voisin), écoulement des condensats.',
      ),
    },
  ],
  fotos: [
    { schluessel: 'heizraum', text: t('Heizraum (ganzer Raum)', 'Chaufferie (pièce entière)'), innen: true },
    { schluessel: 'heizung', text: t('Typenschild Heizkessel', 'Plaque signalétique chaudière'), innen: true },
    { schluessel: 'regelung', text: t('Regelung mit Einstellungen', 'Régulation avec réglages'), innen: true },
    { schluessel: 'tank', text: t('Tank', 'Citerne'), innen: true, wenn: { feld: 'heizung_heute', ist: ['oel'] } },
    {
      schluessel: 'radiatoren',
      text: t('Ein typischer Radiator', 'Un radiateur typique'),
      privat: true,
      innen: true,
      wenn: { feld: 'waermeabgabe', ist: ['radiatoren', 'beides'] },
    },
    { schluessel: 'boiler', text: t('Warmwasserspeicher mit Typenschild', 'Chauffe-eau avec plaque'), innen: true },
    { schluessel: 'einbringweg', text: t('Engste Stelle Einbringweg', 'Passage le plus étroit'), innen: true },
    {
      schluessel: 'aussen_wp',
      text: t('Standort Aussengerät mit Umgebung', 'Emplacement unité extérieure et environs'),
    },
    FOTO_ZAEHLER,
    FOTO_VERTEILUNG,
  ],
}
