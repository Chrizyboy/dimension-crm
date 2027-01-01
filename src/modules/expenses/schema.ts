import { z } from 'zod'

/**
 * Prüfregeln (Zod) für das Erfassen einer Spese. Betrag als Text wie im Feld («12.50»), Datum ISO.
 * Dieselben Regeln gelten im Formular und vor dem Speichern.
 */
export const speseSchema = z.object({
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  betrag_rappen: z.number().int().positive(),
  kategorie: z.string().min(1),
  zweck: z.string().trim().min(2),
})

/** Höchster Betrag einer Spese (CHF 100'000.00) und höchste Strecke (5'000 km): darüber ist es ein Tippfehler. */
export const SPESE_MAX_RAPPEN = 10_000_000
export const SPESE_MAX_KM = 5_000

/**
 * Warum eine Spese so nicht gespeichert werden kann, als i18n-Schlüssel (oder null): Datum in der Zukunft, Betrag
 * ungültig oder zu hoch, zu viele Kilometer. Leere Pflichtfelder meldet das Formular selbst nicht, der Knopf wartet.
 */
export function speseGrund(w: {
  datum: string
  heute: string
  betragText: string
  betrag_rappen: number | null
  kilometer: boolean
  kmText: string
  km: number
}): string | null {
  if (w.datum > w.heute) return 'spesen.fehler.zukunft'
  if (w.kilometer) {
    if (w.kmText.trim() && !(w.km > 0)) return 'spesen.fehler.km'
    if (w.km > SPESE_MAX_KM) return 'spesen.fehler.kmZuViel'
    return null
  }
  if (w.betragText.trim() && (w.betrag_rappen === null || w.betrag_rappen <= 0)) return 'spesen.fehler.betrag'
  if ((w.betrag_rappen ?? 0) > SPESE_MAX_RAPPEN) return 'spesen.fehler.betragZuHoch'
  return null
}
