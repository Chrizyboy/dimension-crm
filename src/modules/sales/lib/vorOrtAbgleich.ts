import type { VorOrtDaten } from './vorOrt'

/**
 * Welche Eingaben gelten beim Öffnen: die Kopie im Gerät, wenn sie neuer ist (ohne Netz erfasst, noch nicht
 * übertragen), sonst die aus der Datenbank. `offen` = die Kopie im Gerät muss noch gesendet werden.
 */
export function startDaten(
  geraet: { daten: VorOrtDaten; uebertragen: boolean } | undefined,
  server: VorOrtDaten | null,
): { daten: VorOrtDaten; offen: boolean } {
  if (geraet && (geraet.daten.geaendert ?? '') > (server?.geaendert ?? '')) {
    return { daten: geraet.daten, offen: !geraet.uebertragen }
  }
  return { daten: server ?? {}, offen: false }
}

/** Zustand der Übertragung für die Leiste unten. */
export type VorOrtNetz = 'uebertragen' | 'geraet' | 'offline' | 'fehler'

/** Was die Leiste zeigt: ohne Netz «im Gerät», mit offenen Fotos/Eingaben «wird übertragen», Fehler zuerst. */
export function netzStand(a: { online: boolean; datenOffen: boolean; fotos: number; fehler: number }): VorOrtNetz {
  if (a.fehler > 0) return 'fehler'
  if (!a.datenOffen && a.fotos === 0) return 'uebertragen'
  return a.online ? 'geraet' : 'offline'
}

/** Datum in `tage` Tagen als JJJJ-MM-TT (Fälligkeit einer Aufgabe). */
export function tagIn(tage: number, jetzt: Date = new Date()): string {
  return new Date(jetzt.getTime() + tage * 86_400_000).toISOString().slice(0, 10)
}
