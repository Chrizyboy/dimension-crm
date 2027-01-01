/**
 * Einheitspreise der Richtofferte in Rappen exkl. MWST (Übergabe «Richtofferten Halora», 27.12.2026, Kap. 5).
 * Quelle: Eturnity-Offerten 200042 Cavoj (17.12.2026), 200017 Hüttner, Soltop VAN010008, hyd-47 Furter. Sie gelten,
 * bis die Administration in `einstellungen.richtofferte.preise` andere Werte ablegt (Konfiguration statt Code).
 */
export interface RichtoffertePreise {
  modul_aufdach: number
  modul_indach: number
  indach_system_pro_modul: number
  indach_transport: number
  indach_montage_pro_m2: number
  /** Hybrid-Wechselrichter, aufsteigend; max_kw = grösster PV-Eingang (DC). rappen 0 = kein Preis bekannt. */
  wechselrichter: { name: string; max_kw: number; rappen: number }[]
  uk_pro_modul: number
  marzari_platte: number
  marzari_durchfuehrung: number
  dc_2mpp: number
  dc_4mpp: number
  transport_material: number
  hebezeug: number
  geruest_efh: number
  geruest_gross: number
  geruest_indach: number
  montage_pro_modul: number
  montage_wr: number
  kabel_klein: number
  kabel_mittel: number
  kabel_gross: number
  leerrohr: number
  anmeldung: number
  anschluss_verteiler: number
  erdung: number
  administration: number
  batterie_modul: number
  batterie_installation: number
  ladestation: number
  ladestation_pro_m: number
  /** Klima als Richtwert inkl. MWST, nie im Total. */
  klima_split_ab: number
  klima_multi_von: number
  klima_multi_bis: number
  /**
   * Wärmepumpe und Dach als Spanne inkl. MWST, nie im Total (Chris 1.1.2027: Richtpreise aus Eturnity, sonst online
   * recherchiert). Wärmepumpe je Einfamilienhaus inkl. Installation, vor Förderung; Dach je m² Dachfläche.
   */
  wp_luft_von: number
  wp_luft_bis: number
  wp_sonde_von: number
  wp_sonde_bis: number
  dach_eindeckung_m2_von: number
  dach_eindeckung_m2_bis: number
  dach_daemmung_m2_von: number
  dach_daemmung_m2_bis: number
}

export const RICHTOFFERTE_PREISE: RichtoffertePreise = {
  modul_aufdach: 9_970,
  modul_indach: 23_500,
  indach_system_pro_modul: 13_745,
  indach_transport: 55_000,
  indach_montage_pro_m2: 17_709,
  wechselrichter: [
    { name: 'SigenStor EC 17.0 TP', max_kw: 27.2, rappen: 295_740 },
    // EC 20 und EC 30 ohne Richtwert: nur vorgeschlagen, wenn Eturnity einen Preis hat.
    { name: 'SigenStor EC 20.0 TP', max_kw: 32, rappen: 0 },
    { name: 'SigenStor EC 25.0 TP', max_kw: 40, rappen: 363_260 },
    { name: 'SigenStor EC 30.0 TP', max_kw: 48, rappen: 0 },
  ],
  uk_pro_modul: 4_750,
  marzari_platte: 1_260,
  marzari_durchfuehrung: 5_000,
  dc_2mpp: 121_500,
  dc_4mpp: 159_605,
  transport_material: 66_500,
  hebezeug: 131_500,
  geruest_efh: 560_000,
  geruest_gross: 750_000,
  geruest_indach: 690_000,
  montage_pro_modul: 12_000,
  montage_wr: 65_000,
  kabel_klein: 47_500,
  kabel_mittel: 75_000,
  kabel_gross: 115_000,
  leerrohr: 59_500,
  anmeldung: 180_000,
  anschluss_verteiler: 270_000,
  erdung: 31_250,
  administration: 150_000,
  batterie_modul: 297_790,
  batterie_installation: 99_000,
  ladestation: 70_035,
  ladestation_pro_m: 7_500,
  klima_split_ab: 400_000,
  klima_multi_von: 1_000_000,
  klima_multi_bis: 1_600_000,
  // Vorschlag aus Schweizer Quellen (Stand 1.1.2027: EnergieSchweiz 45–60k, Anbieter 30–45k Luft-Wasser; Erdsonde mit
  // Bohrung deutlich teurer; Dach Neueindeckung 100–280, mit Dämmung 200–400 CHF/m²). Bis Andy/Chris eigene Werte in
  // `einstellungen.richtofferte.preise` ablegen.
  wp_luft_von: 3_500_000,
  wp_luft_bis: 5_000_000,
  wp_sonde_von: 5_500_000,
  wp_sonde_bis: 7_500_000,
  dach_eindeckung_m2_von: 15_000,
  dach_eindeckung_m2_bis: 28_000,
  dach_daemmung_m2_von: 25_000,
  dach_daemmung_m2_bis: 40_000,
}

/** Regeln der Richtofferte (Kap. 3 und 5.4), ebenfalls als Daten überschreibbar. */
export interface RichtofferteRegeln {
  /** Belegbarer Anteil der geeigneten Dachfläche (Randabstände, Dachfenster). */
  belegung: number
  modul_m2_aufdach: number
  modul_m2_indach: number
  modul_kwp_aufdach: number
  modul_kwp_indach: number
  kwp_pro_1000_kwh: number
  ertrag_ohne_dach: number
  indach_abschlag: number
  eiv_bis_30: number
  eiv_ab_30: number
  bandbreite_aufdach: number
  bandbreite_indach: number
  /** CHF/kWp-Kontrolle der Solaranlage (ohne Speicher). */
  kontrolle_aufdach: [number, number]
  kontrolle_indach: [number, number]
  batterie_kwh: number
}

export const RICHTOFFERTE_REGELN: RichtofferteRegeln = {
  belegung: 0.76,
  modul_m2_aufdach: 2.0,
  modul_m2_indach: 2.25,
  modul_kwp_aufdach: 0.49,
  modul_kwp_indach: 0.475,
  kwp_pro_1000_kwh: 1.15,
  ertrag_ohne_dach: 1050,
  indach_abschlag: 0.96,
  eiv_bis_30: 360,
  eiv_ab_30: 300,
  bandbreite_aufdach: 0.1,
  bandbreite_indach: 0.15,
  kontrolle_aufdach: [1300, 1800],
  kontrolle_indach: [1900, 2700],
  batterie_kwh: 9.03,
}

/** Ergänzt fehlende Werte aus dem Standard (halb ausgefüllte Einstellung oder ältere Datenbank). */
export function richtofferteEinstellung(wert: unknown): { preise: RichtoffertePreise; regeln: RichtofferteRegeln } {
  const w = (wert && typeof wert === 'object' ? wert : {}) as {
    preise?: Partial<RichtoffertePreise>
    regeln?: Partial<RichtofferteRegeln>
  }
  return { preise: { ...RICHTOFFERTE_PREISE, ...w.preise }, regeln: { ...RICHTOFFERTE_REGELN, ...w.regeln } }
}
