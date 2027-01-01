import type { VertragFreigabeStand } from '../services/freigabe'
import type { Werkvertrag } from '../types'

/**
 * Darf die Person den Vertrag senden und «versendet» setzen? Ohne Regel im Mandat alle wie bisher; kennt die
 * Datenbank die Regel noch nicht (älterer Stand), ebenfalls.
 */
export function darfSenden(f: VertragFreigabeStand | undefined): boolean {
  return !f?.regel || f.darf
}

/** «Unterschrieben» eintragen geht für alle anderen erst, wenn der Vertrag freigegeben oder versendet ist. */
export function darfUnterschriebenSetzen(f: VertragFreigabeStand | undefined, w: Werkvertrag): boolean {
  return darfSenden(f) || w.status === 'versendet' || f?.stand === 'freigegeben'
}
