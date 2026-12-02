import type { PlanAbwesenheit, PlanDaten, PlanEintrag, PlanPerson } from '../types'

/** Was in einem Feld des Plans steht: Feiertag, Abwesenheit, Einträge und ob die Person an dem Tag arbeitet. */
export interface PlanFeld {
  feiertag: string | null
  abwesenheit: PlanAbwesenheit | null
  eintraege: PlanEintrag[]
  /** Arbeitstag mit Soll und ohne ganztägige Abwesenheit: hier fehlt sonst eine Einteilung. */
  frei: boolean
}

/** Inhalt eines Feldes (Person, Tag). */
export function planFeld(daten: PlanDaten, person: PlanPerson, tag: string): PlanFeld {
  const t = person.tage.find((x) => x.tag === tag)
  const abwesenheit = daten.abwesenheiten.find((a) => a.person_id === person.id && a.von <= tag && a.bis >= tag) ?? null
  const eintraege = daten.eintraege.filter((e) => e.person_id === person.id && e.tag === tag)
  const ganzWeg = Boolean(abwesenheit && !abwesenheit.halbtag && abwesenheit.status === 'bewilligt')
  return {
    feiertag: t?.feiertag ?? null,
    abwesenheit,
    eintraege,
    frei: Boolean(t && t.soll_h > 0 && !t.feiertag && !ganzWeg),
  }
}

/** Woche einer Person: Arbeitstage und davon eingeteilte (für «3 / 4» rechts). */
export function planWoche(
  daten: PlanDaten,
  person: PlanPerson,
  tage: readonly string[],
): { tage: number; eingeteilt: number } {
  let n = 0
  let eingeteilt = 0
  for (const tag of tage) {
    const f = planFeld(daten, person, tag)
    if (!f.frei) continue
    n += 1
    if (f.eintraege.length > 0) eingeteilt += 1
  }
  return { tage: n, eingeteilt }
}

/** Personen nach Standort (Muri, Bulle, übrige), wie im Bild vom 2.12.2026. */
export function planGruppen(personen: readonly PlanPerson[]): { standort: string | null; personen: PlanPerson[] }[] {
  const reihe = ['muri', 'bulle']
  const schluessel = [...new Set(personen.map((p) => p.standort))].sort(
    (a, b) => (a && reihe.includes(a) ? reihe.indexOf(a) : 9) - (b && reihe.includes(b) ? reihe.indexOf(b) : 9),
  )
  return schluessel.map((s) => ({ standort: s, personen: personen.filter((p) => p.standort === s) }))
}

/** Farbe je Art, nur über Tokens: Projekt blau, Service orange, Büro/Lager grau, Abwesenheit, Feiertag grün. */
export const PLAN_FARBE = {
  projekt: 'bg-info-soft text-info',
  service: 'bg-warn-soft text-warn',
  posten: 'bg-muted text-foreground',
  abwesend: 'bg-accent-soft text-accent-ink',
  krank: 'bg-bad-soft text-bad',
  feiertag: 'bg-ok-soft text-ok',
} as const

/** Was eingeteilt werden soll; Projekt und Service brauchen noch die Wahl im Dialog. */
export type PlanWahl = { art: 'projekt' | 'service' } | { art: 'posten'; ziel: string } | { art: 'abwesenheit' }
