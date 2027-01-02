import { rundeAuf5Rappen } from '@/lib/format'
import type { RichtoffertePreise, RichtofferteRegeln } from './richtoffertePreise'

/**
 * Rechner der Richtofferte nach der Übergabe «Richtofferten Halora» (27.12.2026): Anlage aus Dach und Verbrauch
 * dimensionieren, Material mit Grund wählen, Positionen je Block, MWST, Förderung, Bandbreite und CHF/kWp-Kontrolle.
 * Rein rechnend; Texte sind i18n-Schlüssel (offerten.ro.…), damit PDF und Fenster DE und FR können.
 */

/** Ein Text als i18n-Schlüssel mit Werten. */
export interface Text {
  k: string
  w?: Record<string, string | number>
}

export interface RoPosition {
  text: Text
  rappen: number
  /** Intern für Andy: warum diese Wahl. */
  warum?: Text
  /** Von Hand geändert oder ergänzt. */
  eigene?: boolean
}

export interface RoBlock {
  art: 'solar' | 'speicher' | 'ladestation' | 'weitere'
  titel: Text
  positionen: RoPosition[]
}

export interface RoEingabe {
  system: 'aufdach' | 'indach'
  /** Geeignete Dachfläche (sonnendach.ch) oder eingezeichnetes Feld. */
  flaecheM2: number | null
  /** Möglicher Ertrag laut sonnendach.ch. */
  ertragKwh: number | null
  verbrauchKwh: number | null
  gebaeude: 'efh' | 'mfh' | 'gewerbe'
  ziegeldach: boolean
  waermepumpe: boolean
  /** Von Hand gesetzt, sonst aus der Fläche. */
  module: number | null
  solar: boolean
  speicher: boolean
  /** Von Hand gesetzt, sonst nach Verbrauch. 0 = kein Speicher. */
  speicherModule: number | null
  ladestation: boolean
  ladestationMeter: number
  klima: boolean
  /** Wärmepumpe als Richtpreis (Spanne, nie im Total). */
  wp: 'keine' | 'luft' | 'sonde'
  /** Dachsanierung als Richtpreis je m² (Spanne, nie im Total). */
  dach: 'keine' | 'eindeckung' | 'daemmung'
  /** Dachfläche für die Dachsanierung; ohne Angabe die Fläche aus sonnendach.ch. */
  dachM2: number | null
  /** Varianten A/B/C zeigen (Solar, mit Speicher, mit Ladestation), sobald es mehr als eine gibt. */
  varianten: boolean
  /** Eigene Positionen (z. B. Speicher-Nachrüstung eines bestimmten Produkts). */
  weitere: { text: string; rappen: number }[]
  mwstProzent: number
}

export interface RoErgebnis {
  module: number
  kwp: number
  ertragKwh: number | null
  speicherModule: number
  speicherKwh: number
  bloecke: RoBlock[]
  exklRappen: number
  mwstRappen: number
  inklRappen: number
  eivRappen: number
  investitionRappen: number
  bandbreite: [number, number]
  /** Solaranlage pro kWp in CHF, und ob sie in der Kontrolle liegt. */
  chfProKwp: number | null
  kontrolleOk: boolean
  /** Optionen: nie im Total, Beträge inkl. MWST. `richtwert`: gewünschte Leistung mit Spanne (Klima, WP, Dach). */
  optionen: { text: Text; vonRappen: number; bisRappen?: number; ab?: boolean; richtwert?: boolean }[]
  annahmen: Text[]
  hinweise: Text[]
}

const pos = (k: string, rappen: number, w?: Text['w'], warum?: Text): RoPosition => ({
  text: w ? { k: `offerten.ro.pos.${k}`, w } : { k: `offerten.ro.pos.${k}` },
  rappen: Math.round(rappen),
  ...(warum ? { warum } : {}),
})
const warum = (k: string, w?: Text['w']): Text =>
  w ? { k: `offerten.ro.warum.${k}`, w } : { k: `offerten.ro.warum.${k}` }
const text = (k: string, w?: Text['w']): Text => (w ? { k, w } : { k })

const aufFranken = (rappen: number) => Math.round(rappen / 100) * 100
const aufTausend = (rappen: number) => Math.round(rappen / 100_000) * 100_000
const zwei = (n: number) => Math.round(n * 100) / 100

/** Anzahl Module aus der Fläche (Kap. 3.1). */
export function moduleAusFlaeche(e: Pick<RoEingabe, 'system' | 'flaecheM2'>, r: RichtofferteRegeln): number {
  if (!e.flaecheM2 || e.flaecheM2 <= 0) return 0
  const m2 = e.system === 'indach' ? r.modul_m2_indach : r.modul_m2_aufdach
  return Math.floor((e.flaecheM2 * r.belegung) / m2)
}

/** Speichermodule nach Verbrauch und Heizung (Kap. 4): EFH 1–2, grosser Verbrauch oder WP 2–3. */
export function speicherAusVerbrauch(e: Pick<RoEingabe, 'verbrauchKwh' | 'waermepumpe'>): number {
  const v = e.verbrauchKwh ?? 0
  if (v > 40_000) return 3
  if (e.waermepumpe || v > 15_000) return 2
  return 1
}

/** Wechselrichter, dessen PV-Eingang die DC-Leistung fasst; sonst mehrere der grössten. */
export function waehleWechselrichter(
  kwp: number,
  p: RichtoffertePreise,
): { name: string; max_kw: number; rappen: number; anzahl: number } {
  const mitPreis = p.wechselrichter.filter((w) => w.rappen > 0)
  // DC höchstens so gross wie der PV-Eingang und höchstens 1.3 × die Nennleistung (Zahl im Namen, «EC 25» = 25 kW):
  // so wählt die Übergabe für 25.5 kWp den EC 25, nicht den EC 17.
  const nenn = (w: { name: string; max_kw: number }) => Number(/(\d+(?:\.\d+)?)/.exec(w.name)?.[1] ?? w.max_kw)
  const passend = mitPreis.find((w) => kwp <= w.max_kw && kwp <= nenn(w) * 1.3)
  if (passend) return { ...passend, anzahl: 1 }
  const gross = mitPreis.at(-1) ?? { name: '–', max_kw: 1, rappen: 0 }
  return { ...gross, anzahl: Math.ceil(kwp / gross.max_kw) }
}

/** Einmalvergütung (Pronovo): 360 CHF/kWp bis 30 kWp, darüber 300 (Kap. 5.4, Stand heute, nicht garantiert). */
export function einmalverguetung(kwp: number, r: RichtofferteRegeln): number {
  if (kwp <= 0) return 0
  const bis30 = Math.min(kwp, 30) * r.eiv_bis_30
  const darueber = Math.max(kwp - 30, 0) * r.eiv_ab_30
  return Math.round((bis30 + darueber) * 100)
}

function solarBlock(e: RoEingabe, module: number, kwp: number, p: RichtoffertePreise, r: RichtofferteRegeln): RoBlock {
  const wr = waehleWechselrichter(kwp, p)
  const vierMpp = kwp > 20
  const dc = vierMpp ? p.dc_4mpp : p.dc_2mpp
  const kabel = kwp <= 15 ? p.kabel_klein : kwp <= 30 ? p.kabel_mittel : p.kabel_gross
  const wrPos = pos(
    'wechselrichter',
    wr.rappen * wr.anzahl,
    { count: wr.anzahl, name: wr.name },
    warum('wechselrichter', { name: wr.name, kwp: zwei(kwp), max: wr.max_kw }),
  )
  const dcPos = pos('dc', dc, undefined, warum(vierMpp ? 'dc4' : 'dc2'))
  const elektro = pos('elektro', p.anmeldung + p.anschluss_verteiler + p.erdung)
  const admin = pos('administration', p.administration)
  const positionen: RoPosition[] = []
  if (e.system === 'indach') {
    const m2 = Math.round(module * r.modul_m2_indach)
    positionen.push(
      pos('modulIndach', module * p.modul_indach, { anzahl: module }, warum('modulIndach', { anzahl: module, m2 })),
      pos('indachSystem', module * p.indach_system_pro_modul),
      pos('transportSoltop', p.indach_transport),
      wrPos,
      dcPos,
      pos('montageIndach', m2 * p.indach_montage_pro_m2, { m2 }, warum('montageIndach')),
      pos('geruest', p.geruest_indach),
      pos('hebezeug', p.transport_material + p.hebezeug),
      elektro,
      admin,
    )
  } else {
    const platten = Math.ceil(module * 2.5)
    positionen.push(
      pos(
        'modulAufdach',
        module * p.modul_aufdach,
        { anzahl: module },
        // Prüfrunde 6 (Kundin N6): ohne bekannte Dachfläche keine «0 m²» im PDF.
        e.flaecheM2 && e.flaecheM2 > 0
          ? warum('modulAufdach', { anzahl: module, m2: e.flaecheM2 })
          : warum('modulAufdachOhne', { anzahl: module }),
      ),
      wrPos,
      pos('uk', module * p.uk_pro_modul),
    )
    if (e.ziegeldach)
      positionen.push(
        pos(
          'marzari',
          platten * p.marzari_platte + 8 * p.marzari_durchfuehrung,
          { platten, durch: 8 },
          warum('marzari'),
        ),
      )
    const geruest = e.gebaeude === 'efh' ? p.geruest_efh : p.geruest_gross
    positionen.push(
      dcPos,
      pos(
        'transportGeruest',
        p.transport_material + p.hebezeug + geruest,
        undefined,
        warum(e.gebaeude === 'efh' ? 'geruestEfh' : 'geruestGross'),
      ),
      pos('montage', module * p.montage_pro_modul + p.montage_wr + kabel + p.leerrohr),
      elektro,
      admin,
    )
  }
  return { art: 'solar', titel: text('offerten.ro.block.solar', { kwp: zwei(kwp) }), positionen }
}

/**
 * Passt die Eingabe zusammen? Von Hand gesetzte Module brauchen Platz auf der angegebenen Dachfläche
 * (Prüfung 1.1.2027: «99999 Module auf 0 m²» ergab CHF 22 Mio.). Ergibt den Fehler-Schlüssel oder null.
 */
export function richtofferteFehler(e: RoEingabe, r: RichtofferteRegeln): string | null {
  if (!e.solar || !e.module || e.module <= 0 || e.flaecheM2 === null) return null
  if (e.flaecheM2 <= 0) return 'offerten.ro.fehler.ohneFlaeche'
  const m2 = e.system === 'indach' ? r.modul_m2_indach : r.modul_m2_aufdach
  return e.module * m2 > e.flaecheM2 ? 'offerten.ro.fehler.zuVieleModule' : null
}

/** Rechnet die ganze Richtofferte. Ohne Solaranlage (z. B. nur Speicher-Nachrüstung) bleibt nur der Rest. */
export function rechneRichtofferte(e: RoEingabe, p: RichtoffertePreise, r: RichtofferteRegeln): RoErgebnis {
  const module = e.solar ? (e.module ?? moduleAusFlaeche(e, r)) : 0
  const kwp = zwei(module * (e.system === 'indach' ? r.modul_kwp_indach : r.modul_kwp_aufdach))
  const bloecke: RoBlock[] = []
  const hinweise: Text[] = []
  if (module > 0) bloecke.push(solarBlock(e, module, kwp, p, r))

  const speicherModule = e.speicher ? Math.min(e.speicherModule ?? speicherAusVerbrauch(e), 6) : 0
  const speicherKwh = Math.round(speicherModule * r.batterie_kwh * 10) / 10
  if (speicherModule > 0)
    bloecke.push({
      art: 'speicher',
      titel: text('offerten.ro.block.speicher', { kwh: speicherKwh }),
      positionen: [
        pos(
          'batterie',
          speicherModule * p.batterie_modul,
          { count: speicherModule },
          warum(e.waermepumpe ? 'batterieWp' : 'batterie', { anzahl: speicherModule, kw: zwei(speicherModule * 4.6) }),
        ),
        pos('batterieInstallation', p.batterie_installation),
      ],
    })
  if (e.ladestation)
    bloecke.push({
      art: 'ladestation',
      titel: text('offerten.ro.block.ladestation'),
      positionen: [
        pos('ladestation', p.ladestation, undefined, warum('ladestation')),
        pos('ladestationAnschluss', e.ladestationMeter * p.ladestation_pro_m, { m: e.ladestationMeter }),
      ],
    })
  const weitere = e.weitere.filter((w) => w.text.trim() && w.rappen)
  if (weitere.length > 0)
    bloecke.push({
      art: 'weitere',
      titel: text('offerten.ro.block.weitere'),
      positionen: weitere.map((w) => ({
        text: text('offerten.ro.pos.frei', { text: w.text.trim() }),
        rappen: w.rappen,
        eigene: true,
      })),
    })

  const exkl = bloecke.reduce((s, b) => s + b.positionen.reduce((t, x) => t + x.rappen, 0), 0)
  const mwst = rundeAuf5Rappen((exkl * e.mwstProzent) / 100)
  const inkl = exkl + mwst
  const eiv = einmalverguetung(kwp, r)
  const investition = aufFranken(inkl - eiv)
  const band = e.system === 'indach' ? r.bandbreite_indach : r.bandbreite_aufdach

  const solar = bloecke.find((b) => b.art === 'solar')
  const solarRappen = solar?.positionen.reduce((s, x) => s + x.rappen, 0) ?? 0
  const chfProKwp = kwp > 0 ? Math.round(solarRappen / 100 / kwp) : null
  const [von, bis] = e.system === 'indach' ? r.kontrolle_indach : r.kontrolle_aufdach
  const kontrolleOk = chfProKwp === null || (chfProKwp >= von && chfProKwp <= bis)
  if (!kontrolleOk) hinweise.push(text('offerten.ro.hinweis.kontrolle', { chf: chfProKwp, von, bis }))

  let ertragKwh: number | null = null
  if (kwp > 0) {
    // Vorgabe «Richtofferten Halora» 3.3: kWh/kWp aus sonnendach.ch (möglicher Ertrag bei 17 % Wirkungsgrad),
    // begrenzt auf 850–1'250. Ein Modul mit 24.5 % darf darum mehr bringen als «das ganze Dach» laut sonnendach.
    const bezug = e.flaecheM2 && e.ertragKwh ? e.ertragKwh / (e.flaecheM2 * 0.17) : r.ertrag_ohne_dach
    const spez = Math.min(Math.max(bezug, 850), 1250) * (e.system === 'indach' ? r.indach_abschlag : 1)
    ertragKwh = Math.round((kwp * spez) / 1000) * 1000
  }
  if (e.verbrauchKwh && kwp > (r.kwp_pro_1000_kwh * e.verbrauchKwh) / 1000 + 0.5)
    hinweise.push(
      text('offerten.ro.hinweis.variante', { kwp: Math.round((r.kwp_pro_1000_kwh * e.verbrauchKwh) / 1000) }),
    )
  if (module > 0 && !e.flaecheM2 && e.module === null) hinweise.push(text('offerten.ro.hinweis.keinDach'))

  const optionen: RoErgebnis['optionen'] = []
  if (speicherModule > 0 && speicherModule < 6)
    optionen.push({
      text: text('offerten.ro.option.speicher', { kwh: Math.round((speicherModule + 1) * r.batterie_kwh * 10) / 10 }),
      vonRappen: Math.round((p.batterie_modul * (100 + e.mwstProzent)) / 100),
    })
  if (e.klima) {
    optionen.push({
      text: text('offerten.ro.option.klimaSplit'),
      vonRappen: p.klima_split_ab,
      ab: true,
      richtwert: true,
    })
    optionen.push({
      text: text('offerten.ro.option.klimaMulti'),
      vonRappen: p.klima_multi_von,
      bisRappen: p.klima_multi_bis,
      richtwert: true,
    })
  }
  if (e.wp !== 'keine')
    optionen.push({
      text: text(`offerten.ro.option.wp_${e.wp}`),
      vonRappen: e.wp === 'luft' ? p.wp_luft_von : p.wp_sonde_von,
      bisRappen: e.wp === 'luft' ? p.wp_luft_bis : p.wp_sonde_bis,
      richtwert: true,
    })
  const dachM2 = Math.round(e.dachM2 ?? e.flaecheM2 ?? 0)
  if (e.dach !== 'keine' && dachM2 > 0) {
    const [von, bis] =
      e.dach === 'eindeckung'
        ? [p.dach_eindeckung_m2_von, p.dach_eindeckung_m2_bis]
        : [p.dach_daemmung_m2_von, p.dach_daemmung_m2_bis]
    optionen.push({
      text: text(`offerten.ro.option.dach_${e.dach}`, { m2: dachM2 }),
      vonRappen: aufTausend(von * dachM2),
      bisRappen: aufTausend(bis * dachM2),
      richtwert: true,
    })
  }

  const annahmen: Text[] = []
  if (module > 0 && e.system === 'aufdach' && e.ziegeldach)
    annahmen.push(
      e.flaecheM2 && e.flaecheM2 > 0
        ? text('offerten.ro.annahme.ziegeldach', { m2: Math.round(e.flaecheM2) })
        : text('offerten.ro.annahme.ziegeldachOhne'),
    )
  if (module > 0 && e.system === 'indach') {
    annahmen.push(text('offerten.ro.annahme.unterdach'))
    annahmen.push(text('offerten.ro.annahme.indachMontage'))
  }
  if (module > 0 || speicherModule > 0) annahmen.push(text('offerten.ro.annahme.verteiler'))
  if (module > 0) annahmen.push(text('offerten.ro.annahme.geruest'))
  if (e.gebaeude === 'mfh' && module > 0) annahmen.push(text('offerten.ro.annahme.zev'))
  if (e.ladestation) annahmen.push(text('offerten.ro.annahme.ladestation', { m: e.ladestationMeter }))
  if (e.wp !== 'keine') annahmen.push(text('offerten.ro.annahme.wp'))
  if (e.dach !== 'keine' && dachM2 > 0) annahmen.push(text('offerten.ro.annahme.dach'))

  return {
    module,
    kwp,
    ertragKwh,
    speicherModule,
    speicherKwh,
    bloecke,
    exklRappen: exkl,
    mwstRappen: mwst,
    inklRappen: inkl,
    eivRappen: eiv,
    investitionRappen: investition,
    bandbreite: [aufTausend(investition * (1 - band)), aufTausend(investition * (1 + band))],
    chfProKwp,
    kontrolleOk,
    optionen,
    annahmen,
    hinweise,
  }
}

/** Summe eines Blocks in Rappen. */
export const blockSumme = (b: RoBlock) => b.positionen.reduce((s, x) => s + x.rappen, 0)

/**
 * Was Andy vor dem Anlegen prüft (Kap. 9), je nach Offerte. Nur Hinweise, kein Abhaken mehr (Chris 1.1.2027: eine
 * gemeinsame Liste); dass das PDF angesehen ist, merkt der Dialog selbst.
 */
export function checkliste(e: RoEingabe, r: RoErgebnis): string[] {
  const k = ['dach', 'ausrichtung', 'preise', 'foerderung', 'fragen']
  if (r.module > 0) k.splice(2, 0, 'geruest')
  if (e.system === 'indach') k.splice(1, 0, 'unterdach')
  if (e.ladestation) k.push('leitung')
  if (e.gebaeude === 'mfh') k.push('zev')
  return k.map((x) => `offerten.ro.check.${x}`)
}

/** Vorschlag der Eingaben aus Lead und Gebäude; Andy ändert danach, was er besser weiss. */
export function eingabeAusLead(
  g: {
    flaecheM2: number | null
    ertragKwh: number | null
    verbrauchKwh: number | null
    gebaeudeart: string | null
    interesse: string[]
    heizung: string | null
  },
  mwstProzent: number,
): RoEingabe {
  // Nur Wärmepumpe, Klima oder Dach gewünscht: keine Solaranlage vorschlagen (Prüfung 1.1.2027).
  const keine = g.interesse.length === 0
  return {
    system: 'aufdach',
    flaecheM2: g.flaecheM2,
    ertragKwh: g.ertragKwh,
    verbrauchKwh: g.verbrauchKwh,
    gebaeude: g.gebaeudeart === 'mehrfamilienhaus' ? 'mfh' : g.gebaeudeart === 'gewerbe' ? 'gewerbe' : 'efh',
    ziegeldach: true,
    waermepumpe: g.interesse.includes('waermepumpe') || /w[äa]rmepumpe|pompe/i.test(g.heizung ?? ''),
    module: null,
    solar: keine || g.interesse.includes('pv'),
    speicher: g.interesse.includes('batterie'),
    speicherModule: null,
    ladestation: g.interesse.includes('wallbox'),
    ladestationMeter: 15,
    klima: g.interesse.includes('klima'),
    wp: g.interesse.includes('waermepumpe') ? 'luft' : 'keine',
    dach: g.interesse.includes('dach') ? 'eindeckung' : 'keine',
    dachM2: null,
    varianten: true,
    weitere: [],
    mwstProzent,
  }
}

/** Eine Variante der Richtofferte (A Solar, B mit Speicher, C mit Ladestation). */
export interface RoVariante {
  k: string
  titel: Text
  eingabe: RoEingabe
  ergebnis: RoErgebnis
}

/**
 * Varianten aus derselben Eingabe (Chris 1.1.2027): A nur die Solaranlage, dann schrittweise Speicher und
 * Ladestation dazu, so wie Andy sie angekreuzt hat. Die letzte ist die angekreuzte, vollständige Offerte.
 * Weniger als zwei Varianten oder ohne Solaranlage: keine.
 */
export function richtofferteVarianten(e: RoEingabe, p: RichtoffertePreise, r: RichtofferteRegeln): RoVariante[] {
  if (!e.varianten || !e.solar || (!e.speicher && !e.ladestation)) return []
  const stufen: { titel: string; eingabe: RoEingabe }[] = [
    { titel: 'solar', eingabe: { ...e, speicher: false, ladestation: false } },
  ]
  if (e.speicher) stufen.push({ titel: 'speicher', eingabe: { ...e, ladestation: false } })
  if (e.ladestation) stufen.push({ titel: e.speicher ? 'beides' : 'ladestation', eingabe: e })
  const varianten = stufen.map((s, i) => ({
    k: String.fromCharCode(65 + i),
    titel: text(`offerten.ro.variante.${s.titel}`),
    eingabe: s.eingabe,
    ergebnis: rechneRichtofferte(s.eingabe, p, r),
  }))
  return varianten.every((v) => v.ergebnis.module > 0) ? varianten : []
}
