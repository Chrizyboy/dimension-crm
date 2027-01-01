/**
 * MWST-Nummer ohne den Zusatz «MWST»/«TVA»/«IVA» am Ende («CHE-123.456.789 MWST» → «CHE-123.456.789»).
 * Warum: Vertrag und Rechnung schreiben die Bezeichnung selbst davor («UID / MWST …»); mit dem Zusatz aus den
 * Firmen-Einstellungen stand sonst «MWST» doppelt (Prüfung 1.1.2027).
 */
export function mwstNummerOhneZusatz(nummer: string): string {
  return nummer.trim().replace(/\s+(MWST|TVA|IVA)$/i, '')
}
