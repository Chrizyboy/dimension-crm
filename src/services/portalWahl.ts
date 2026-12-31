import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Eine optionale Komponente der Offerte, wie Eturnity sie liefert. Der Preis ist der Kundenpreis. */
export interface WahlOption {
  /** Schlüssel aus Gruppe und Bezeichnung: bleibt gleich, wenn dieselbe Offerte nochmals eingelesen wird. */
  k: string
  name: string
  gruppe: string
  preis_rappen: number
  preis_inkl_rappen: number
}

/** Was der Berater zur Auswahl im Kundenportal sieht und einstellt (Entscheid 0077). */
export interface PortalWahl {
  optionen: WahlOption[]
  /** «Geht nur mit»: Komponente → mindestens eine davon muss auch gewählt sein. */
  braucht: Record<string, string[]>
  /** «Geht nicht zusammen mit»: Paare. */
  nicht_mit: [string, string][]
  empfohlen: string[]
  /** Die Fassung der Offerte, die der Kunde gerade sieht (ohne sie gibt es nichts freizuschalten). */
  fassung_id: string | null
  /** Sieht der Kunde die Auswahl jetzt? Gilt nur für genau die Fassung, für die freigeschaltet wurde. */
  aktiv: boolean
}

/** Die Regeln, wie die App sie der Datenbank übergibt. */
export type WahlRegeln = Pick<PortalWahl, 'braucht' | 'nicht_mit' | 'empfohlen'>

/** Optionale Komponenten, Regeln und Stand der Auswahl einer Offerte. */
export async function ladePortalWahl(offerteId: string): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl', { p_offerte: offerteId })
  if (error) throw error
  return data as unknown as PortalWahl
}

/** Schaltet die Auswahl für die freigegebene Fassung frei. Die Datenbank lehnt Regeln ab, die sich widersprechen. */
export async function portalWahlFreischalten(offerteId: string, regeln: WahlRegeln): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl_setzen', { p_offerte: offerteId, p_regeln: regeln })
  if (error) throw error
  return data as unknown as PortalWahl
}

/** Schaltet die Auswahl im Portal aus. Die Regeln bleiben als Vorschlag stehen. */
export async function portalWahlAus(offerteId: string): Promise<PortalWahl> {
  const { data, error } = await db().rpc('offerte_portal_wahl_setzen', {
    p_offerte: offerteId,
    p_regeln: { aus: true },
  })
  if (error) throw error
  return data as unknown as PortalWahl
}

/** Stehen zwei Komponenten als Paar in «geht nicht zusammen mit»? */
export function schliesstAus(paare: [string, string][], a: string, b: string): boolean {
  return paare.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** Setzt oder löst ein Paar in «geht nicht zusammen mit». */
export function setzePaar(paare: [string, string][], a: string, b: string, an: boolean): [string, string][] {
  const ohne = paare.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)))
  return an ? [...ohne, [a, b]] : ohne
}
