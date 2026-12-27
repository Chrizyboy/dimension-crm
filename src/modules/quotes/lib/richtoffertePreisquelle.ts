import type { StuecklistenPosition } from '../types'
import type { RichtoffertePreise } from './richtoffertePreise'

/**
 * Echte Preise für die Richtofferte (Chris 27.12.2026: «alle Offerten aus Eturnity und die Preise aus der
 * Bibliothek»). Reihenfolge wie in der Übergabe Kap. 2/5: zuerst die Preisliste (Eturnity-Bibliothek, Artikel),
 * dann die jüngste Eturnity-Offerte mit dieser Position (Detailkosten), sonst der Richtwert aus der Übergabe.
 * Jeder Preis merkt sich seine Quelle, damit Andy sieht, woher er kommt.
 */

export type PreisSchluessel = Exclude<keyof RichtoffertePreise, 'wechselrichter'>

export interface Preisquelle {
  art: 'preisliste' | 'offerte' | 'richtwert'
  /** Artikelname oder Offertnummer. */
  name?: string
  datum?: string | null
}

export interface QuellOfferte {
  nummer: string
  datum: string | null
  stueckliste: StuecklistenPosition[]
}

export interface QuellArtikel {
  name: string
  artikelnummer: string | null
  vkRappen: number | null
}

interface Regel {
  muster: RegExp
  /** Auch in der Preisliste suchen (Material). Leistungen gibt es nur in Offerten. */
  artikel?: boolean
  /** Nur Positionen dieser Gruppe (z. B. «Montage»). */
  gruppe?: RegExp
  /** Preis pro Modul: steht die Position einmal da, durch die Anzahl Module der Offerte teilen. */
  proModul?: boolean
}

const REGELN: Partial<Record<PreisSchluessel, Regel>> = {
  modul_aufdach: { muster: /aiko.*neostar.*49\d|neostar.*49\d\s*w/i, artikel: true },
  modul_indach: { muster: /swiss\s*solar\s*roof|\bSSR\b.*47\d/i, artikel: true },
  uk_pro_modul: { muster: /\bK2\b/i, artikel: false, proModul: true, gruppe: /unterkonstruktion/i },
  marzari_platte: { muster: /marzari.*platte|metalldachplatte/i, artikel: true },
  marzari_durchfuehrung: { muster: /kabeldurchf/i, artikel: true },
  transport_material: { muster: /^transport\s+material/i },
  hebezeug: { muster: /hebezeug|autokran/i },
  montage_pro_modul: { muster: /module?\s*\+?\s*(und\s*)?unterkonstruktion|montage\s+module/i, gruppe: /montage/i },
  montage_wr: { muster: /wechselrichter.*(inbetriebnahme|überspannung)/i, gruppe: /montage/i },
  leerrohr: { muster: /leerrohr/i },
  anmeldung: { muster: /anmeldung.*(schema|niv)|niv.*sicherheitsnachweis/i },
  anschluss_verteiler: { muster: /anschluss\s+(des\s+)?wechselrichters|anschluss\s+wr\b/i },
  erdung: { muster: /erdung|potentialausgleich/i, gruppe: /elektr/i },
  administration: { muster: /^administration/i },
  batterie_modul: { muster: /BAT\s*10/i, artikel: true },
  batterie_installation: { muster: /installation.*batter|batterie.*(installation|montage)/i },
  ladestation: { muster: /EV\s*AC\s*Charger/i, artikel: true },
}

/** Muster für einen Wechselrichter aus seinem Namen («SigenStor EC 25.0 TP» → «EC 25»). */
function wrMuster(name: string): RegExp {
  const m = /EC\s*(\d+)/i.exec(name)
  return m ? new RegExp(String.raw`EC\s*${m[1]}(?:\.0)?\s*TP`, 'i') : new RegExp(name, 'i')
}

const anzahlModule = (o: QuellOfferte) =>
  o.stueckliste.filter((p) => p.typ === 'modul' && !p.optional).reduce((s, p) => s + p.menge, 0)

function ausArtikel(muster: RegExp, artikel: readonly QuellArtikel[]): { rappen: number; quelle: Preisquelle } | null {
  const a = artikel.find((x) => x.vkRappen && muster.test(`${x.name} ${x.artikelnummer ?? ''}`))
  return a?.vkRappen ? { rappen: a.vkRappen, quelle: { art: 'preisliste', name: a.name } } : null
}

function ausOfferten(r: Regel, offerten: readonly QuellOfferte[]): { rappen: number; quelle: Preisquelle } | null {
  for (const o of offerten) {
    const p = o.stueckliste.find(
      (x) => !x.optional && x.epRappen > 0 && r.muster.test(x.bezeichnung) && (!r.gruppe || r.gruppe.test(x.gruppe)),
    )
    if (!p) continue
    let rappen = p.epRappen
    if (r.proModul && p.menge <= 1) {
      const n = anzahlModule(o)
      if (n === 0) continue
      rappen = Math.round(p.preisRappen / n)
    }
    return { rappen, quelle: { art: 'offerte', name: o.nummer, datum: o.datum } }
  }
  return null
}

export interface EturnityPreise {
  preise: RichtoffertePreise
  quellen: Partial<Record<PreisSchluessel | `wr:${string}`, Preisquelle>>
  anzahlOfferten: number
  anzahlArtikel: number
}

/**
 * Setzt die Preise aus Preisliste und Offerten ein. `offerten` neueste zuerst; leere Stücklisten zählen nicht.
 */
export function preiseAusEturnity(
  standard: RichtoffertePreise,
  offerten: readonly QuellOfferte[],
  artikel: readonly QuellArtikel[],
): EturnityPreise {
  const mitListe = offerten.filter((o) => o.stueckliste.length > 0)
  const preise: RichtoffertePreise = { ...standard, wechselrichter: [] }
  const quellen: EturnityPreise['quellen'] = {}
  for (const [k, r] of Object.entries(REGELN) as [PreisSchluessel, Regel][]) {
    const treffer = (r.artikel ? ausArtikel(r.muster, artikel) : null) ?? ausOfferten(r, mitListe)
    if (treffer) preise[k] = treffer.rappen
    quellen[k] = treffer?.quelle ?? { art: 'richtwert' }
  }
  for (const w of standard.wechselrichter) {
    const muster = wrMuster(w.name)
    const treffer = ausArtikel(muster, artikel) ?? ausOfferten({ muster }, mitListe)
    const rappen = treffer?.rappen ?? w.rappen
    // Ohne Preis (weder Eturnity noch Richtwert) wird dieser Wechselrichter nicht vorgeschlagen.
    if (rappen > 0) preise.wechselrichter.push({ ...w, rappen })
    quellen[`wr:${w.name}`] = treffer?.quelle ?? { art: 'richtwert' }
  }
  return { preise, quellen, anzahlOfferten: mitListe.length, anzahlArtikel: artikel.length }
}
