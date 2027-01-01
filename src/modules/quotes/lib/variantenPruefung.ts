import { parseChf } from '@/lib/format'

/** Eine Zeile im Dialog «Varianten», so wie sie eingetippt ist. */
export interface VarianteEingabe {
  k: string
  titel: string
  betrag: string
  kwp: string
  batterie: string
}

/** Fehler einer Variante: Schlüssel unter `offerten.varianten.fehler` und der Buchstabe der Variante. */
export interface VarianteFehler {
  k: string
  schluessel: 'betrag' | 'titel' | 'kwp' | 'batterie'
}

/**
 * Prüft die Varianten, bevor sie gespeichert werden (Prüfrunde 5, S5/K5-14: «abc», «-5abc» oder ein leerer Betrag
 * wurden still gespeichert oder verworfen). Jede Variante braucht einen Betrag über null; Titel und Batterie bleiben
 * kurz, kWp ist leer oder eine Zahl über null.
 */
export function variantenFehler(zeilen: readonly VarianteEingabe[]): VarianteFehler | null {
  for (const z of zeilen) {
    if (!z.titel.trim() && !z.betrag.trim()) continue
    const betrag = parseChf(z.betrag)
    if (betrag === null || betrag <= 0) return { k: z.k, schluessel: 'betrag' }
    if (z.titel.trim().length > 80) return { k: z.k, schluessel: 'titel' }
    if (z.kwp.trim()) {
      const kwp = Number(z.kwp.trim().replace(',', '.'))
      if (!Number.isFinite(kwp) || kwp <= 0 || kwp > 5000) return { k: z.k, schluessel: 'kwp' }
    }
    if (z.batterie.trim().length > 60) return { k: z.k, schluessel: 'batterie' }
  }
  return null
}
