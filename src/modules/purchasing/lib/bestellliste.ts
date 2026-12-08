/**
 * Schlüssel einer Zeile auf der Bestellliste, gleich wie `intern.bestell_schluessel` in der Datenbank: mit Artikel
 * «a:<id>», sonst «b:<bezeichnung klein>». So findet der Greiferzettel seine Zeilen auf der Liste wieder.
 */
export function bestellSchluessel(artikelId: string | null, bezeichnung: string): string {
  return artikelId ? `a:${artikelId}` : `b:${bezeichnung.trim().toLowerCase()}`
}

/** Bis zu welchem Bestand nachgezählt wird (Chris 08.12.2026: «10 Stück oder weniger»). */
export const PRUEFEN_BIS = 10
