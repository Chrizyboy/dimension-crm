/**
 * Öffentliche Schnittstelle des Moduls «Aufgaben».
 * Andere Teile des CRM dürfen NUR von hier importieren, nie direkt aus Unterordnern.
 */
import { lazy } from 'react'
import type { ModulMeta } from '@/types/modul'

/** Kenndaten für Navigation, Berechtigungen und Befehlspalette. */
export const meta: ModulMeta = {
  id: 'tasks',
  titel: { de: 'Aufgaben', fr: 'Tâches' },
  untertitel: { de: 'Was wer bis wann erledigt', fr: 'Qui fait quoi et pour quand' },
  pfad: '/tasks',
  icon: 'square-check',
  gruppe: 'uebersicht',
  // Wie V234: Aufgaben öffnet man von «Mein Tag» aus (Knopf), kein eigener Reiter (Chris 03.12.2026).
  ohneEintrag: true,
  phase: 6,
  immer: true,
}

/** Die Seite «Aufgaben»: Ansichten, Schnelleingabe, gruppierte Liste, Akte, Team-Sicht. */
export const Aufgaben = lazy(() => import('./components/Aufgaben'))

/** Knopf «+ Aufgabe» mit Dialog, für «Mein Tag». */
export const NeueAufgabeKnopf = lazy(() => import('./components/NeueAufgabeKnopf'))

/** Öffnet «Neue Aufgabe», wenn eine Akte über `AufgabeKnopf` (Ereignis «aufgabe.neu») darum bittet; einmal im App-Rahmen. */
export const AufgabeAusAkte = lazy(() => import('./components/AufgabeAusAkte'))

export { ANSICHTEN } from './types'
export type * from './types'
export type { AufgabenNavigation } from './components/Aufgaben'
