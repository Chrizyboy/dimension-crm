import type { VorOrtFeld, VorOrtOption, Zweisprachig } from './vorOrt'

/** Auswahl-Wert in beiden Sprachen. */
export const o = (wert: string, de: string, fr: string, abklaeren?: boolean): VorOrtOption => ({
  wert,
  de,
  fr,
  ...(abklaeren ? { abklaeren } : {}),
})

/** Text in beiden Sprachen. */
export const t = (de: string, fr: string): Zweisprachig => ({ de, fr })

/** Ja / Nein / Später (Wünsche wie Batterie oder Ladestation). */
export const JA_NEIN_SPAETER = [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non'), o('spaeter', 'Später', 'Plus tard')]

/** Ja / Nein / Unklar; «Unklar» wird ein offener Punkt für den Innendienst. */
export const JA_NEIN_UNKLAR = [o('ja', 'Ja', 'Oui'), o('nein', 'Nein', 'Non'), o('unklar', 'Unklar', 'Pas clair', true)]

/** Dachfläche gesamt (auch beim Bereich Dach, darum hier und nur einmal gezählt). */
export const FLAECHE: VorOrtFeld = {
  schluessel: 'flaeche',
  text: t('Dachfläche gesamt', 'Surface totale du toit'),
  art: 'zahl',
  einheit: 'm²',
}

/** Jede Dachseite einzeln: ein einziger Wert reicht bei mehreren Seiten nicht für die Planung. */
export const DACHFLAECHEN: VorOrtFeld = {
  schluessel: 'dachflaechen',
  text: t('Dachflächen einzeln', 'Pans de toit un par un'),
  art: 'notiz',
  hinweis: t(
    'Je Seite: Ausrichtung, Länge × Breite, z. B. «Süd 10 × 6 m, Nord 10 × 6 m».',
    'Par pan : orientation, longueur × largeur, p. ex. « Sud 10 × 6 m, Nord 10 × 6 m ».',
  ),
}

/** Ausrichtung (Hauptseite); die Luftbild-Auswertung schlägt sie in der Lead-Akte vor. */
export const AUSRICHTUNG: VorOrtFeld = {
  schluessel: 'ausrichtung',
  text: t('Ausrichtung Hauptseite', 'Orientation du pan principal'),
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

/** Dachmaterial; Eternit löst den Sicherheits-Teil (Asbestverdacht) aus. */
export const MATERIAL: VorOrtFeld = {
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

/** Zustand nach dem, was man sieht (statt gut/mittel/schlecht): der Verkauf gibt keine Fachfreigabe. */
export const DACHZUSTAND: VorOrtFeld = {
  schluessel: 'dachzustand',
  text: t('Zustand Dach (was man sieht)', 'État du toit (visible)'),
  art: 'wahl',
  optionen: [
    o('gut', 'Keine Schäden sichtbar', 'Aucun dégât visible'),
    o('einzelne', 'Einzelne Schäden', 'Dégâts isolés'),
    o('undicht', 'Undicht bekannt', 'Fuite connue', true),
    o('feucht', 'Feuchtigkeit sichtbar', 'Humidité visible', true),
    o('unbekannt', 'Nicht beurteilbar', 'Pas évaluable', true),
  ],
}

/** Verteilung: gemeinsam bei Solar und Wärmepumpe, nur so weit, wie sie ohne Werkzeug offen ist. */
export const FOTO_VERTEILUNG = {
  schluessel: 'verteilung',
  text: t('Elektroverteilung (Sicherungskasten)', 'Tableau électrique (coffret à fusibles)'),
  innen: true,
  hinweis: t(
    'Nur die Tür öffnen, nie eine Abdeckung. Verschlossen? «Geht nicht» antippen.',
    'Ouvrir seulement la porte, jamais un capot. Fermé à clé ? Toucher « Impossible ».',
  ),
}

/** Zähler: mit Rundsteuerempfänger, weil der Netzbetreiber darüber Wärmepumpe und Batterie sperren kann. */
export const FOTO_ZAEHLER = {
  schluessel: 'zaehler',
  text: t('Zähler mit Rundsteuerempfänger', 'Compteur avec récepteur de télécommande'),
  innen: true,
  hinweis: t('Nur von aussen, nichts öffnen.', 'Seulement de l’extérieur, ne rien ouvrir.'),
}
