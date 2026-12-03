/**
 * Öffentliche Schnittstelle des Moduls «Finanzen».
 * Andere Teile des CRM dürfen NUR von hier importieren, nie direkt aus Unterordnern.
 */
import { lazy } from 'react'
import type { ModulMeta } from '@/types/modul'

/** Kenndaten für Navigation, Berechtigungen und Befehlspalette. */
export const meta: ModulMeta = {
  id: 'finance',
  titel: { de: 'Finanzen', fr: 'Finances' },
  untertitel: {
    de: 'Übersicht, Zahlungen, Material, Fixkosten, Eingänge und Bank',
    fr: 'Aperçu, paiements, matériel, frais fixes, entrées et banque',
  },
  pfad: '/finance',
  icon: 'landmark',
  gruppe: 'abwicklung',
  phase: 10,
  recht: 'finanzen',
}

/** Die Seite mit allen Reitern. */
export const Finanzen = lazy(() => import('./components/Finanzen'))

/** Karte für die Startseite: Kontostand, tiefster Stand, diese Woche fällig. */
export const FinanzenHeute = lazy(() => import('./components/HeuteKarte'))

export { ALTE_REITER, REITER } from './types'
export type * from './types'
