/**
 * Öffentliche Schnittstelle des Moduls «Einkauf & Material».
 * Andere Teile des CRM dürfen NUR von hier importieren, nie direkt aus Unterordnern.
 */
import { lazy } from 'react'
import type { ModulMeta } from '@/types/modul'

/** Kenndaten für Navigation, Berechtigungen und Befehlspalette. */
export const meta: ModulMeta = {
  id: 'purchasing',
  titel: { de: 'Einkauf & Material', fr: 'Achats & matériel' },
  untertitel: {
    de: 'Was die Baustellen brauchen, gebündelt bestellen und bis zur geprüften Rechnung verfolgen',
    fr: 'Commander groupé ce dont les chantiers ont besoin et suivre jusqu’à la facture contrôlée',
  },
  pfad: '/purchasing',
  icon: 'package',
  gruppe: 'verkauf',
  teilVon: 'projects',
  phase: '9a',
}

/**
 * Lager als eigener Eintrag in der Seitenleiste (Chris 01.12.2026: «zu kompliziert und zu versteckt»). Gleiche Daten
 * wie der Reiter «Lager», aber nur Suchen, «Lager buchen» mit 3D-Vorschau und die Liste nach Bereich. Sichtbar für
 * alle, die Einkauf & Material sehen, oder mit eigenem Häkchen «Lager».
 */
export const lagerMeta: ModulMeta = {
  id: 'stock',
  titel: { de: 'Lager', fr: 'Stock' },
  untertitel: {
    de: 'Artikel im Lager suchen, einräumen und holen, mit 3D-Vorschau des Platzes',
    fr: 'Chercher, ranger et prendre des articles au dépôt, avec aperçu 3D de l’emplacement',
  },
  pfad: '/stock',
  icon: 'warehouse',
  gruppe: 'verkauf',
  phase: '9a',
  sichtbarWie: 'purchasing',
  // Chris 30.12.2026: «Lager Bulle gibt es nicht mehr», Material geht direkt auf die Baustelle. Kein Eintrag mehr in
  // der Seitenleiste; die Seite bleibt über Links erreichbar (Greiferzettel aus Offerte und Auftrag, Etiketten).
  ohneEintrag: true,
  auchGenannt: ['Lager Bulle', 'Zwischenlager Sprinter', 'Einlagern', 'Inventar'],
}

/** Die Seite «Lager»: suchen, buchen, Liste nach Bereich. */
export const LagerSeite = lazy(() => import('./components/LagerSeite'))

/** Die Seite: Bestellungen, Material je Projekt, Lager, Lieferanten. */
export const Einkauf = lazy(() => import('./components/Einkauf'))

/** Karte für die Startseite: freizugeben, überfällig, Lager unter Minimum. */
export const EinkaufHeute = lazy(() => import('./components/HeuteKarte'))

export { REITER } from './types'
export type * from './types'
