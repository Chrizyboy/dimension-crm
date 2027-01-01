import type { VorOrtTeil } from './vorOrt'
import {
  AUSRICHTUNG,
  DACHFLAECHEN,
  DACHZUSTAND,
  FLAECHE,
  FOTO_VERTEILUNG,
  FOTO_ZAEHLER,
  JA_NEIN_SPAETER,
  JA_NEIN_UNKLAR,
  MATERIAL,
  o,
  t,
} from './vorOrtBausteine'

/** Checkliste Solar (Vor-Ort-Termin). */
export const SOLAR: VorOrtTeil = {
  schluessel: 'pv',
  text: t('Solar', 'Solaire'),
  felder: [
    FLAECHE,
    DACHFLAECHEN,
    AUSRICHTUNG,
    { schluessel: 'neigung', text: t('Neigung', 'Inclinaison'), art: 'zahl', einheit: '°' },
    MATERIAL,
    DACHZUSTAND,
    {
      schluessel: 'verschattung',
      text: t('Verschattung (Bäume, Häuser, Gelände)', 'Ombrage (arbres, bâtiments, terrain)'),
      art: 'wahl',
      optionen: [o('keine', 'Keine', 'Aucun'), o('teilweise', 'Teilweise', 'Partiel'), o('stark', 'Stark', 'Fort')],
    },
    {
      schluessel: 'hindernisse',
      text: t('Kamine, Dachfenster, Gauben, Lüftungen', 'Cheminées, fenêtres de toit, lucarnes, ventilations'),
      art: 'text',
      pflicht: false,
    },
    {
      schluessel: 'bestand_pv',
      text: t('Schon PV oder Solarthermie auf dem Dach', 'Déjà du PV ou du solaire thermique'),
      art: 'wahl',
      optionen: [o('nein', 'Nein', 'Non'), o('pv', 'PV', 'PV'), o('thermie', 'Solarthermie', 'Solaire thermique')],
    },
    {
      schluessel: 'sicherung',
      text: t('Hausanschluss-Sicherung', 'Fusible de raccordement'),
      art: 'wahl',
      hinweis: t(
        'Die Angabe auf dem Kasten ist nicht immer die eingesetzte Sicherung.',
        'L’indication sur le coffret n’est pas toujours le fusible installé.',
      ),
      optionen: [
        o('ersichtlich', 'Eindeutig ersichtlich', 'Clairement visible'),
        o('unterlagen', 'Aus Unterlagen', 'Selon documents'),
        o('nicht_zugaenglich', 'Nicht zugänglich', 'Pas accessible', true),
        o('unbekannt', 'Unbekannt, Elektriker prüft', 'Inconnu, l’électricien vérifie', true),
      ],
    },
    {
      schluessel: 'anschluss',
      text: t('Sicherung', 'Fusible'),
      art: 'zahl',
      einheit: 'A',
      wenn: { feld: 'sicherung', ist: ['ersichtlich', 'unterlagen'] },
    },
    { schluessel: 'verbrauch', text: t('Stromverbrauch', 'Consommation électrique'), art: 'zahl', einheit: 'kWh/Jahr' },
    {
      schluessel: 'verbrauch_wp',
      text: t('Strom der heutigen Heizung im Verbrauch enthalten', 'Électricité du chauffage actuel incluse'),
      art: 'wahl',
      optionen: JA_NEIN_UNKLAR,
      hinweis: t(
        'Damit der künftige Verbrauch der Wärmepumpe nicht doppelt gezählt wird.',
        'Pour ne pas compter deux fois la future consommation de la pompe à chaleur.',
      ),
      wenn: { bereich: 'waermepumpe' },
    },
    {
      schluessel: 'internet',
      text: t('Internet beim Wechselrichter', 'Internet près de l’onduleur'),
      art: 'wahl',
      optionen: JA_NEIN_UNKLAR,
    },
    {
      schluessel: 'wunsch_batterie',
      text: t('Batterie gewünscht', 'Batterie souhaitée'),
      art: 'wahl',
      optionen: JA_NEIN_SPAETER,
    },
    {
      schluessel: 'notstrom',
      text: t('Notstrom gewünscht', 'Courant de secours souhaité'),
      art: 'wahl',
      optionen: [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non')],
      wenn: { feld: 'wunsch_batterie', ist: ['ja'] },
    },
    {
      schluessel: 'wunsch_eauto',
      text: t('E-Auto / Ladestation', 'Voiture électrique / borne'),
      art: 'wahl',
      optionen: JA_NEIN_SPAETER,
    },
    {
      schluessel: 'ladestation_ort',
      text: t('Ladestation: Ort und Distanz zur Verteilung', 'Borne : emplacement et distance au tableau'),
      art: 'text',
      wenn: { feld: 'wunsch_eauto', ist: ['ja'] },
    },
    {
      schluessel: 'dach_vorher',
      text: t('Dach vor der PV sanieren?', 'Rénover le toit avant le PV ?'),
      art: 'wahl',
      optionen: JA_NEIN_UNKLAR,
      wenn: { bereich: 'dach' },
    },
  ],
  fotos: [
    {
      schluessel: 'dach',
      text: t('Dach (jede Seite, mit Hindernissen)', 'Toit (chaque pan, avec obstacles)'),
      hinweis: t(
        'Vom Boden oder Feldstecher, nie ohne Sicherung aufs Dach.',
        'Depuis le sol, jamais sur le toit sans protection.',
      ),
    },
    {
      schluessel: 'dachstuhl',
      text: t('Dachstuhl von innen (Sparren)', 'Charpente de l’intérieur (chevrons)'),
      innen: true,
      hinweis: t(
        'Nur wenn der Estrich sicher zugänglich ist, sonst «Geht nicht».',
        'Seulement si les combles sont accessibles sans danger, sinon « Impossible ».',
      ),
    },
    FOTO_ZAEHLER,
    FOTO_VERTEILUNG,
    {
      schluessel: 'hak',
      text: t('Hausanschlusskasten von aussen', 'Coffret de raccordement de l’extérieur'),
      innen: true,
      hinweis: t('Nie öffnen, er ist plombiert.', 'Ne jamais ouvrir, il est plombé.'),
    },
    {
      schluessel: 'platz_wr',
      text: t('Platz Wechselrichter / Batterie', 'Emplacement onduleur / batterie'),
      innen: true,
    },
    { schluessel: 'kabelweg', text: t('Kabelweg', 'Cheminement des câbles') },
    {
      schluessel: 'ladestation',
      text: t('Parkplatz und Weg zur Ladestation', 'Place de parc et chemin vers la borne'),
      wenn: { feld: 'wunsch_eauto', ist: ['ja'] },
    },
  ],
}
