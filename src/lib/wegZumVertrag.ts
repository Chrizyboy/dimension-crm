/**
 * Eine gemeinsame Liste vom Termin bis zum Vertrag (Chris 1.1.2027 «Eine gemeinsame Liste», Prüfung M7/S5).
 * Vorher hatten Vor Ort, Besichtigung, Unterlagen der Offerte, Richtofferte und Vertragsversand je eine eigene
 * Liste zum Ankreuzen. Jetzt rechnet diese Datei aus den Tatsachen eines Verkaufs (`weg_zum_vertrag()`), was erledigt
 * ist und was fehlt. Nichts wird von Hand abgehakt: was im Termin erfasst ist, gilt auch für Offerte und Vertrag.
 */

/** Tatsachen eines Verkaufs, wie sie `weg_zum_vertrag()` liefert. */
export interface WegDaten {
  lead: {
    id: string
    stand: string | null
    termin_am: string | null
    vor_ort_ergebnis: string | null
    vor_ort_am: string | null
    vor_ort_offen: string | null
  } | null
  offerte: {
    id: string
    nummer: string | null
    status: string | null
    richtofferte: boolean
    betrag: boolean
    pdf: boolean
    varianten: number
    variante: string | null
    angebot_am: string | null
    email: string | null
  } | null
  vertrag: {
    id: string
    status: string | null
    art: string
    ziele: number
    beginn: string | null
    pdf: boolean
    versendet_am: string | null
    unterschrieben_am: string | null
    projekt: boolean
  } | null
}

/** Die drei Schritte der Liste. */
export type WegSchrittArt = 'termin' | 'offerte' | 'vertrag'

/** Ein Punkt der Liste; `text` ist ein Text-Schlüssel unter `weg.punkt`. */
export interface WegPunkt {
  schluessel: string
  erledigt: boolean
  /** Freier Zusatz (z. B. was nach dem Termin noch offen ist), nicht übersetzt. */
  zusatz?: string | null
}

/** Ein Schritt mit seinen Punkten. */
export interface WegSchritt {
  art: WegSchrittArt
  punkte: WegPunkt[]
  fertig: boolean
}

/** Die ganze Liste: Schritte, der aktuelle Schritt und ob der Verkauf ohne Auftrag beendet ist. */
export interface Weg {
  schritte: WegSchritt[]
  aktuell: WegSchrittArt | null
  beendet: boolean
}

const VERSENDET = new Set(['offeriert', 'angenommen'])
const OHNE_AUFTRAG = new Set(['kein', 'kein_interesse', 'verloren'])

const schritt = (art: WegSchrittArt, punkte: WegPunkt[]): WegSchritt => ({
  art,
  punkte,
  fertig: punkte.every((p) => p.erledigt),
})

function terminSchritt(d: WegDaten): WegSchritt | null {
  const l = d.lead
  if (!l) return null
  // Eine schon versendete Offerte heisst: der Weg ging weiter, auch ohne erfassten Termin (z. B. Richtofferte am
  // Telefon oder Übernahme aus dem alten CRM). Dann ist der Termin kein offener Punkt mehr.
  const weiter = VERSENDET.has(d.offerte?.status ?? '') || !!d.vertrag
  const ergebnis = l.vor_ort_ergebnis
  return schritt('termin', [
    { schluessel: 'termin', erledigt: weiter || !!l.termin_am || !!ergebnis },
    { schluessel: 'vorOrt', erledigt: weiter || !!ergebnis },
    {
      schluessel: 'offertbereit',
      erledigt: weiter || ergebnis === 'offertbereit',
      zusatz: ergebnis && ergebnis !== 'offertbereit' ? l.vor_ort_offen : null,
    },
  ])
}

function offerteSchritt(d: WegDaten): WegSchritt {
  const o = d.offerte
  const verbindlich = !!o && !o.richtofferte
  const punkte: WegPunkt[] = [
    { schluessel: o?.richtofferte ? 'verbindlich' : 'angelegt', erledigt: verbindlich },
    { schluessel: 'preis', erledigt: !!o?.betrag },
    { schluessel: 'pdf', erledigt: !!o?.pdf },
  ]
  // Varianten: angenommen werden kann erst, wenn eine gewählt ist (Trigger variante_pruefen).
  if ((o?.varianten ?? 0) > 1) punkte.push({ schluessel: 'variante', erledigt: !!o?.variante })
  punkte.push(
    { schluessel: 'versendet', erledigt: verbindlich && VERSENDET.has(o.status ?? '') },
    { schluessel: 'angenommen', erledigt: verbindlich && o.status === 'angenommen' },
  )
  return schritt('offerte', punkte)
}

function vertragSchritt(d: WegDaten): WegSchritt {
  const w = d.vertrag
  const bestaetigung = w?.art === 'auftragsbestaetigung'
  const versendet = !!w && (!!w.versendet_am || w.status === 'versendet' || w.status === 'unterschrieben')
  const punkte: WegPunkt[] = [
    { schluessel: 'vorbereitet', erledigt: !!w },
    { schluessel: 'ziele', erledigt: (w?.ziele ?? 0) > 0 },
    { schluessel: 'beginn', erledigt: !!w?.beginn },
    { schluessel: 'email', erledigt: !!w && !!d.offerte?.email },
    { schluessel: 'vertragVersendet', erledigt: versendet },
  ]
  // Eine Auftragsbestätigung unterschreibt der Kunde nicht (Entscheid 0062).
  if (!bestaetigung) {
    punkte.push({ schluessel: 'unterschrieben', erledigt: !!w && (!!w.unterschrieben_am || w.projekt) })
  }
  return schritt('vertrag', punkte)
}

/** Rechnet die gemeinsame Liste aus den Tatsachen eines Verkaufs. */
export function wegZumVertrag(d: WegDaten): Weg {
  const schritte = [terminSchritt(d), offerteSchritt(d), vertragSchritt(d)].filter((s): s is WegSchritt => !!s)
  const beendet = !d.vertrag && (d.offerte?.status === 'verloren' || OHNE_AUFTRAG.has(d.lead?.stand ?? '') || false)
  return { schritte, aktuell: beendet ? null : (schritte.find((s) => !s.fertig)?.art ?? null), beendet }
}

/** Offene Punkte eines Schritts, z. B. für einen Hinweis vor dem Senden. */
export function offenIn(weg: Weg, art: WegSchrittArt): WegPunkt[] {
  return weg.schritte.find((s) => s.art === art)?.punkte.filter((p) => !p.erledigt) ?? []
}
