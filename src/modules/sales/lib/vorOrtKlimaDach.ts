import type { VorOrtTeil } from './vorOrt'
import { DACHFLAECHEN, DACHZUSTAND, FLAECHE, FOTO_VERTEILUNG, JA_NEIN_UNKLAR, MATERIAL, o, t } from './vorOrtBausteine'

/** Checkliste Klima (Vor-Ort-Termin). */
export const KLIMA: VorOrtTeil = {
  schluessel: 'klima',
  text: t('Klima', 'Climatisation'),
  felder: [
    {
      schluessel: 'raeume',
      text: t('Räume', 'Pièces'),
      art: 'notiz',
      hinweis: t(
        'Je Raum eine Zeile: Name, m², Fenster/Sonne, Montageort, z. B. «Schlafzimmer 14 m², West, über der Tür».',
        'Une ligne par pièce : nom, m², fenêtres/soleil, emplacement, p. ex. « Chambre 14 m², ouest, au-dessus de la porte ».',
      ),
    },
    {
      schluessel: 'kuehlen_heizen',
      text: t('Nutzung', 'Utilisation'),
      art: 'wahl',
      optionen: [
        o('kuehlen', 'Nur kühlen', 'Refroidir seulement'),
        o('beides', 'Kühlen und heizen', 'Refroidir et chauffer'),
      ],
    },
    { schluessel: 'leitungsweg', text: t('Leitungsweg', 'Cheminement des conduites'), art: 'text' },
    {
      schluessel: 'kondensat',
      text: t('Kondensat', 'Condensats'),
      art: 'wahl',
      optionen: [
        o('gefaelle', 'Mit Gefälle möglich', 'Avec pente possible'),
        o('pumpe', 'Pumpe nötig', 'Pompe nécessaire'),
        o('unklar', 'Unklar', 'Pas clair', true),
      ],
    },
    { schluessel: 'standort_klima', text: t('Standort Aussengerät', 'Emplacement unité extérieure'), art: 'text' },
    {
      schluessel: 'strom_klima',
      text: t('Stromanschluss in der Nähe', 'Alimentation électrique à proximité'),
      art: 'text',
    },
  ],
  fotos: [
    {
      schluessel: 'raeume',
      text: t('Je Raum: Wand am Montageort mit Leitungsweg', 'Par pièce : mur d’installation avec conduites'),
      innen: true,
      privat: true,
    },
    { schluessel: 'fassade', text: t('Fassade beim Aussengerät', 'Façade à l’unité extérieure') },
    // Eine Klimaanlage braucht eine eigene Sicherung: ob Platz ist, sieht man nur an der Verteilung.
    FOTO_VERTEILUNG,
  ],
}

/** Checkliste Dach (Vor-Ort-Termin). */
export const DACH: VorOrtTeil = {
  schluessel: 'dach',
  text: t('Dach', 'Toiture'),
  felder: [
    FLAECHE,
    DACHFLAECHEN,
    {
      schluessel: 'dachform',
      text: t('Dachform', 'Forme du toit'),
      art: 'wahl',
      optionen: [
        o('sattel', 'Satteldach', 'Toit à deux pans'),
        o('walm', 'Walmdach', 'Toit en croupe'),
        o('pult', 'Pultdach', 'Toit à un pan'),
        o('flach', 'Flachdach', 'Toit plat'),
        o('andere', 'Andere', 'Autre'),
      ],
    },
    MATERIAL,
    DACHZUSTAND,
    {
      schluessel: 'dach_saniert',
      text: t('Letzte Dachsanierung (Jahr)', 'Dernière rénovation du toit (année)'),
      art: 'zahl',
      pflicht: false,
    },
    {
      schluessel: 'unterdach',
      text: t('Unterdach', 'Sous-toiture'),
      art: 'wahl',
      optionen: [
        o('gut', 'Vorhanden, gut', 'Présente, bonne'),
        o('schlecht', 'Vorhanden, schlecht', 'Présente, mauvaise'),
        o('keins', 'Keins', 'Aucune'),
        o('unbekannt', 'Unbekannt', 'Inconnue', true),
      ],
    },
    {
      schluessel: 'daemmung',
      text: t('Dämmung', 'Isolation'),
      art: 'wahl',
      optionen: [
        o('keine', 'Keine', 'Aucune'),
        o('teilweise', 'Teilweise', 'Partielle'),
        o('gut', 'Gut', 'Bonne'),
        o('unbekannt', 'Unbekannt', 'Inconnue', true),
      ],
    },
    {
      schluessel: 'spengler',
      text: t('Spenglerarbeiten (Rinnen, Anschlüsse)', 'Ferblanterie (chéneaux, raccords)'),
      art: 'text',
      pflicht: false,
    },
    { schluessel: 'geruest', text: t('Gerüst, Kran, Materiallager', 'Échafaudage, grue, dépôt'), art: 'text' },
    {
      schluessel: 'pv_spaeter',
      text: t('Später PV auf dem Dach', 'PV plus tard sur le toit'),
      art: 'wahl',
      optionen: JA_NEIN_UNKLAR,
    },
  ],
  fotos: [
    { schluessel: 'dach', text: t('Ganzes Dach, alle Seiten', 'Toit entier, tous les pans') },
    { schluessel: 'dach_schaden', text: t('Schäden im Detail', 'Dégâts en détail'), pflicht: false },
    { schluessel: 'dach_unten', text: t('Dachunterseite / Estrich', 'Dessous du toit / combles'), innen: true },
    { schluessel: 'dachrand', text: t('Dachrand, Rinnen, Anschlüsse', 'Bord du toit, chéneaux, raccords') },
  ],
}
