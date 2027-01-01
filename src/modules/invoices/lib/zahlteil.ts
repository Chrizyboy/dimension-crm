import { ibanPruefen } from '@/lib/rechnung'

/**
 * Kann das eigene Rechnungs-PDF bezahlt werden? Ohne gültige IBAN gibt es keinen QR-Zahlteil, ohne MWST-Nummer darf
 * keine MWST ausgewiesen werden (gleiche Regel wie bei der Mahnung). Gibt die fehlenden Angaben zurück, leer = ok.
 */
export function fehlendeZahlangaben(
  firma: { iban: string | null; mwst_nr: string | null },
  mwstRappen: number,
): string[] {
  return [
    !firma.iban || ibanPruefen(firma.iban) !== 'ok' ? 'iban' : null,
    mwstRappen !== 0 && !firma.mwst_nr?.trim() ? 'mwst' : null,
  ].filter((x): x is string => x !== null)
}
