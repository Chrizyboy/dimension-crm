/**
 * Marketingplan (Chris 27.12.2026): reine Rechnungen für die Übersicht. Zahlen kommen aus den Leads (je Monat und
 * Herkunft) und den Kosten, Ziele aus dem Plan. Nichts wird geschätzt: fehlt eine Zahl, sagt die Ampel «offen».
 */

/** Ein Kanal des Plans mit den Herkunft-Codes, deren Leads ihm zählen. */
export interface PlanKanal {
  id: string
  gruppe: 'ohne_werbegeld' | 'kostet_geld'
  name: string
  sterne?: number
  kurz?: string
  einsatz?: string
  wer?: string
  start?: string
  ziel_text?: string
  ziel_anfragen?: number
  kosten?: string
  beispiel?: string
  stand: string
  herkunft?: string[]
}

/** Budget-Posten: Ist kommt aus der Werbe-Kontrolle (werbekanal) oder wird je Monat erfasst. */
export interface BudgetPosten {
  posten: string
  herleitung?: string
  chf: number
  werbekanal?: string
  herkunft?: string
}

export interface PlanDaten {
  jahr: number
  ziele: {
    solarguide_preis_chf: number
    solarguide_plan_pro_monat: number[]
    eigene_anfragen_ziel_pro_monat: number[]
    regel_solarguide_senken: string[]
  }
  budget: { posten: BudgetPosten[]; reserve_chf: number; reserve_text?: string }
  kanaele: PlanKanal[]
  stand_werte?: string[]
  quartale?: { zeitraum: string; thema: string; punkte: string[] }[]
  monatsfokus?: string[]
  ablauf?: { zeit: string; schritt: string; text: string }[]
  regeln?: { titel: string; text: string }[]
  offene_entscheide?: { frage: string; vorschlag: string; bis: string }[]
}

/** Zeile aus marketingplan_zahlen: ein Monat, eine Herkunft. */
export interface PlanZahl {
  monat: number
  code: string
  anfragen: number
  termine: number
  offerten: number
  auftraege: number
  auftragswert_rappen: number
  kontakt_minuten: number
  kontakt_n: number
  termin_tage: number
  termin_n: number
}

/** Zeile aus marketingplan_kosten: Werbe-Kanal oder «posten:<Name>». */
export interface PlanKosten {
  monat: number
  kanal: string
  rappen: number
}

/** Gekaufte Anfragen; alles andere zählt als «eigene». */
export const GEKAUFT = new Set(['solarguide'])

/**
 * Welche Herkunft zu welchem Kanal des Plans gehört (Vorschlag beim Einspielen, danach Daten im Plan). Kanäle ohne
 * Eintrag (z. B. Google-Profil, SEO) lassen sich an der Herkunft nicht erkennen und zeigen nur das Ziel.
 */
export const KANAL_HERKUNFT: Record<string, string[]> = {
  empf: ['empfehlung'],
  alt: ['alte-offerte'],
  rech: ['rechner'],
  einst: ['brief'],
  soc: ['social-facebook', 'social-instagram'],
  li: ['social-linkedin'],
  part: ['partner'],
  volt: ['bestandskunde'],
  gew: ['infoabend'],
  sg: ['solarguide'],
  gads: ['google-ads'],
  meta: ['meta'],
  retar: ['meta'],
  flyer: ['flyer'],
  tafel: ['bautafel'],
  auto: ['fahrzeug'],
  brief: ['brief'],
  zeit: ['zeitung'],
  messe: ['messe'],
}

/** Budget-Posten → Werbe-Kanal (Kosten automatisch) bzw. Herkunft (für Kosten pro Auftrag). */
const POSTEN: { teil: string; werbekanal?: string; herkunft?: string }[] = [
  { teil: 'solarguide', werbekanal: 'solarguide' },
  { teil: 'google', werbekanal: 'google-ads' },
  { teil: 'meta', werbekanal: 'meta' },
  { teil: 'flyer', werbekanal: 'flyer' },
  { teil: 'zeitung', werbekanal: 'zeitung' },
  { teil: 'brief', werbekanal: 'brief' },
  { teil: 'messe', werbekanal: 'messe' },
  { teil: 'fahrzeug', herkunft: 'fahrzeug' },
  { teil: 'bautafel', herkunft: 'bautafel' },
  { teil: 'empfehlung', herkunft: 'empfehlung' },
  { teil: 'infoabend', herkunft: 'infoabend' },
]

/** Datei für die Datenbank vorbereiten: Kanälen ihre Herkunft geben, Budget-Posten ihren Kanal. */
export function planVorbereiten(roh: Record<string, unknown>): Record<string, unknown> {
  const kanaele = (Array.isArray(roh.kanaele) ? roh.kanaele : []) as PlanKanal[]
  const budget = (roh.budget ?? {}) as Partial<PlanDaten['budget']>
  return {
    ...roh,
    kanaele: kanaele.map((k) => ({ ...k, herkunft: k.herkunft ?? KANAL_HERKUNFT[k.id] ?? [] })),
    budget: {
      ...budget,
      posten: (budget.posten ?? []).map((p) => {
        const m = POSTEN.find((x) => p.posten.toLowerCase().includes(x.teil))
        const werbekanal = p.werbekanal ?? m?.werbekanal
        const herkunft = p.herkunft ?? m?.herkunft ?? werbekanal
        return { ...p, ...(werbekanal ? { werbekanal } : {}), ...(herkunft ? { herkunft } : {}) }
      }),
    },
  }
}

/** Anfragen je Monat (1–12): gekauft und eigene. */
export function anfragenJeMonat(zahlen: readonly PlanZahl[]): { gekauft: number[]; eigene: number[] } {
  const gekauft = Array<number>(12).fill(0)
  const eigene = Array<number>(12).fill(0)
  for (const z of zahlen) {
    const i = z.monat - 1
    if (i < 0 || i > 11) continue
    if (GEKAUFT.has(z.code)) gekauft[i] = (gekauft[i] ?? 0) + z.anfragen
    else eigene[i] = (eigene[i] ?? 0) + z.anfragen
  }
  return { gekauft, eigene }
}

/** Summe einer Zahl über Zeilen, wahlweise nur bis Monat oder nur ein Monat. */
export function summe(
  zahlen: readonly PlanZahl[],
  feld: keyof Omit<PlanZahl, 'code'>,
  filter?: (z: PlanZahl) => boolean,
) {
  return zahlen.filter((z) => !filter || filter(z)).reduce((s, z) => s + z[feld], 0)
}

/** Kosten je Herkunft-Code (Werbe-Kanäle direkt, erfasste Posten über ihre Herkunft, sonst «sonstiges»). */
export function kostenJeHerkunft(kosten: readonly PlanKosten[], posten: readonly BudgetPosten[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const k of kosten) {
    const name = k.kanal.startsWith('posten:') ? k.kanal.slice(7) : null
    const code = name ? (posten.find((p) => p.posten === name)?.herkunft ?? 'sonstiges') : k.kanal
    m.set(code, (m.get(code) ?? 0) + k.rappen)
  }
  return m
}

/** Ist-Kosten eines Budget-Postens im Jahr. */
export function postenIst(p: BudgetPosten, kosten: readonly PlanKosten[], monat?: number): number {
  return kosten
    .filter((k) => (p.werbekanal ? k.kanal === p.werbekanal : k.kanal === `posten:${p.posten}`))
    .filter((k) => monat === undefined || k.monat === monat)
    .reduce((s, k) => s + k.rappen, 0)
}

/** Kosten pro Auftrag in Rappen, oder null ohne Auftrag. */
export function jeAuftrag(rappen: number, auftraege: number): number | null {
  return auftraege > 0 ? Math.round(rappen / auftraege) : null
}

export type Regel = boolean | null

/**
 * Ampel «Solarguide senken?» nach den drei Regeln des Plans. null = noch nicht beurteilbar (zu wenig Monate oder
 * keine Aufträge). Grün nur, wenn alle drei erfüllt sind; entscheiden tut Chris.
 */
export function solarguideAmpel(
  zahlen: readonly PlanZahl[],
  kosten: readonly PlanKosten[] | null,
  plan: PlanDaten,
  aktuellerMonat: number,
): { ziel: Regel; kosten: Regel; termin: Regel; gruen: boolean } {
  const { eigene } = anfragenJeMonat(zahlen)
  const ziele = plan.ziele.eigene_anfragen_ziel_pro_monat
  const a = aktuellerMonat - 2
  const b = aktuellerMonat - 1
  const ziel: Regel =
    a < 1 ? null : [a, b].every((m) => (eigene[m - 1] ?? 0) >= (ziele[m - 1] ?? Number.POSITIVE_INFINITY))

  let kostenRegel: Regel = null
  if (kosten) {
    const jeCode = kostenJeHerkunft(kosten, plan.budget.posten)
    let kEigen = 0
    let kGekauft = 0
    for (const [c, r] of jeCode) {
      if (GEKAUFT.has(c)) kGekauft += r
      else kEigen += r
    }
    const aEigen = summe(zahlen, 'auftraege', (z) => !GEKAUFT.has(z.code))
    const aGekauft = summe(zahlen, 'auftraege', (z) => GEKAUFT.has(z.code))
    const e = jeAuftrag(kEigen, aEigen)
    const g = jeAuftrag(kGekauft, aGekauft)
    kostenRegel = e === null ? null : g === null ? true : e <= g
  }

  const tage = summe(zahlen, 'termin_tage')
  const n = summe(zahlen, 'termin_n')
  const termin: Regel = n === 0 ? null : tage / n <= 7
  return { ziel, kosten: kostenRegel, termin, gruen: ziel === true && kostenRegel === true && termin === true }
}

/** Anfragen, Aufträge und Auftragswert eines Kanals im Jahr aus seinen Herkunft-Codes. */
export function kanalIst(k: PlanKanal, zahlen: readonly PlanZahl[]) {
  const codes = new Set(k.herkunft ?? [])
  const meine = zahlen.filter((z) => codes.has(z.code))
  return {
    erkennbar: codes.size > 0,
    anfragen: summe(meine, 'anfragen'),
    auftraege: summe(meine, 'auftraege'),
    wert: summe(meine, 'auftragswert_rappen'),
  }
}

/** Monat (1–12) aus einem Text wie «Januar», «Ende Februar, nach deinem Ja»; laufend/leer = Januar. */
export function startMonat(text: string | undefined): number {
  const t = (text ?? '').toLowerCase()
  const namen = ['jan', 'feb', 'märz', 'apr', 'mai', 'juni', 'juli', 'aug', 'sept', 'okt', 'nov', 'dez']
  const i = namen.findIndex((n) => t.includes(n))
  return i >= 0 ? i + 1 : 1
}
