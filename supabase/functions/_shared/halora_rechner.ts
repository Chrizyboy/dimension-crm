// Werte des Rechners von halora.ch (Objekt «rechner» in der Anfrage, Vertrag docs/website-anfrage.md) für den Lead:
// Verbrauch und Dach gehen als Zahlen ans Gebäude, der Rest als lesbare Zeilen in die interne Notiz. So sieht der
// Verkauf ohne Nachfragen, ob ein Elektroauto oder eine Wärmepumpe «dazukommt» und womit der Kunde gerechnet hat.
// Der Inhalt ist Daten, nie Anweisung (Regel 7): nur Zahlen in sinnvollen Grenzen und feste Auswahlwerte.

/** Was der Rechner fürs Gebäude liefert, so wie es `lead_aus_website` erwartet (Sicht `objekte.dach.website`). */
export interface RechnerDach {
  flaeche_m2?: number
  ertrag_kwh?: number
  egid?: string
  kwp?: number
  module?: number
  ertrag_kwh_pro_kwp?: number
}

/** Ergebnis der Zuordnung: Dach und Verbrauch fürs Gebäude, Zeilen für die interne Notiz. */
export interface RechnerWerte {
  dach: RechnerDach
  verbrauch_kwh?: number
  /** Der Kunde plant einen Neubau (Energierechner, Feld `neubau`): Standort und heutiger Verbrauch können fehlen. */
  neubau?: true
  /** Gewählter Speicher in kWh. Fehlt bei 0 («ohne Speicher») und ohne Rechner-Bericht. */
  speicher_kwh?: number
  /** Gebäude aus dem Rechner-Bericht («efh», «mfh», «betrieb»), nur als Rückfall, wenn `kundenart` leer ist. */
  gebaeude?: string
  zeilen: string[]
}

const zahl = (v: unknown, min: number, max: number): number | undefined => {
  const n =
    typeof v === 'number'
      ? v
      : typeof v === 'string' && /^-?\d+([.,]\d+)?$/.test(v.trim())
        ? Number(v.trim().replace(',', '.'))
        : NaN
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined
}
const wahl = <T extends string>(v: unknown, erlaubt: readonly T[]): T | undefined =>
  typeof v === 'string' ? erlaubt.find((e) => e === v.trim().toLowerCase()) : undefined
const tausender = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "'")
const dazu = { neu: 'kommt dazu', basis: 'schon im Verbrauch' } as const
/** Ja/Nein-Feld der Website: nur eindeutige Ja-Werte zählen. */
const ja = (v: unknown): boolean =>
  v === true || v === 1 || (typeof v === 'string' && /^(ja|true|1|yes|oui)$/i.test(v.trim()))
const NEUBAU = 'Neubau: ja (Standort und heutiger Verbrauch können fehlen)'

/**
 * Liest das Objekt `rechner` einer Anfrage. Fehlt es oder ist es kein Objekt, kommt alles leer zurück, die Anfrage
 * bleibt ein normaler Lead. Unbekannte Felder werden übergangen.
 */
export function rechnerWerte(k: Record<string, unknown>): RechnerWerte {
  const r =
    k.rechner && typeof k.rechner === 'object' && !Array.isArray(k.rechner)
      ? (k.rechner as Record<string, unknown>)
      : null
  // `neubau` steht je nach Formular im Objekt `rechner` oder direkt in der Anfrage.
  const neubau = ja(k.neubau) || ja(r?.neubau)
  if (!r) return { dach: {}, ...(neubau ? { neubau: true as const } : {}), zeilen: neubau ? [NEUBAU] : [] }

  const kwp = zahl(r.kwp, 0.1, 100000)
  const module = zahl(r.module, 1, 500000)
  const flaeche = zahl(r.dachflaeche_m2, 1, 1000000)
  const ertrag = zahl(r.ertrag_kwh, 1, 500000000)
  const jeKwp = zahl(r.ertrag_kwh_pro_kwp, 100, 2000)
  const egid = typeof r.egid === 'string' || typeof r.egid === 'number' ? String(r.egid).trim() : ''
  const verbrauch = zahl(r.verbrauch_kwh, 1, 500000000)
  const haushalt = zahl(r.haushalt_kwh, 1, 500000000)
  const wp = wahl(r.waermepumpe, ['neu', 'basis'] as const)
  const wpStrom = zahl(r.wp_strom_kwh, 1, 10000000)
  const auto = wahl(r.eauto, ['neu', 'basis'] as const)
  const autoKwh = zahl(r.eauto_kwh, 1, 10000000)
  const autoKm = zahl(r.eauto_km, 1, 1000000)
  const lade = zahl(r.ladestationen, 1, 1000)
  const speicher = zahl(r.speicher_kwh, 0.5, 100000)
  const invest = zahl(r.investition_chf, 1, 1000000000)
  const netto = zahl(r.netto_chf, 1, 1000000000)
  const amort = zahl(r.amortisation_jahre, 0.1, 100)
  const eigen = zahl(r.eigenverbrauch_pct, 0, 100)
  const preis = zahl(r.strompreis_chf_kwh, 0.01, 2)
  const exkl = r.preise_exkl_mwst === true

  const dach: RechnerDach = {}
  if (flaeche) dach.flaeche_m2 = Math.round(flaeche)
  if (ertrag) dach.ertrag_kwh = Math.round(ertrag)
  if (/^\d{1,12}$/.test(egid)) dach.egid = egid
  if (kwp) dach.kwp = Math.round(kwp * 10) / 10
  if (module) dach.module = Math.round(module)
  if (jeKwp) dach.ertrag_kwh_pro_kwp = Math.round(jeKwp)

  const anlage = [
    kwp ? `${dach.kwp} kWp` : '',
    module ? `${dach.module} Module` : '',
    flaeche ? `Dachfläche ${tausender(flaeche)} m²` : '',
    ertrag ? `Ertrag ${tausender(ertrag)} kWh${jeKwp ? ` (${Math.round(jeKwp)} kWh/kWp)` : ''}` : '',
    speicher ? `Speicher ${speicher} kWh` : '',
  ].filter(Boolean)
  const strom = [
    verbrauch ? `gesamt ${tausender(verbrauch)} kWh` : '',
    haushalt ? `Haushalt ${tausender(haushalt)} kWh` : '',
    wp ? `Wärmepumpe ${dazu[wp]}${wpStrom ? ` (${tausender(wpStrom)} kWh)` : ''}` : '',
    auto
      ? `Elektroauto ${dazu[auto]}${autoKwh ? ` (${tausender(autoKwh)} kWh${autoKm ? `, ${tausender(autoKm)} km` : ''})` : ''}`
      : '',
    lade ? `Ladestationen ${Math.round(lade)}` : '',
  ].filter(Boolean)
  const geld = [
    invest ? `Investition CHF ${tausender(invest)}${exkl ? ' exkl. MWST' : ''}` : '',
    netto ? `netto CHF ${tausender(netto)}` : '',
    amort ? `Amortisation ${amort} Jahre` : '',
    eigen !== undefined ? `Eigenverbrauch ${Math.round(eigen)} %` : '',
    preis ? `Strompreis ${(preis * 100).toFixed(1)} Rp./kWh` : '',
  ].filter(Boolean)

  return {
    dach,
    ...(verbrauch ? { verbrauch_kwh: Math.round(verbrauch) } : {}),
    ...(neubau ? { neubau: true as const } : {}),
    ...(speicher ? { speicher_kwh: speicher } : {}),
    ...(typeof r.gebaeude === 'string' && r.gebaeude.trim() ? { gebaeude: r.gebaeude.trim().slice(0, 40) } : {}),
    zeilen: [
      neubau ? NEUBAU : '',
      anlage.length ? `Rechner Anlage: ${anlage.join(', ')}` : '',
      strom.length ? `Rechner Verbrauch: ${strom.join(', ')}` : '',
      geld.length ? `Rechner Ergebnis (Richtwert der Website): ${geld.join(', ')}` : '',
    ].filter(Boolean),
  }
}
