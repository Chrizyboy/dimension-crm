import {
  feldWert,
  gilt,
  sichtbareTeile,
  vorOrtPunkte,
  type VorOrtDaten,
  type VorOrtEinstellung,
  type VorOrtFeld,
} from './vorOrt'

type Sprache = 'de' | 'fr'

/** Eine ausgefüllte Angabe für die Übergabe an den Innendienst. */
export interface UebergabeZeile {
  schluessel: string
  teil: string
  titel: string
  wert: string
}

/** Was Andy noch nicht hat: Pflicht fehlt, «Unbekannt/Unklar» gewählt oder Foto bewusst nicht gemacht. */
export interface OffenerPunkt {
  schluessel: string
  art: 'fehlt' | 'abklaeren' | 'ohne_foto'
  text: string
}

/** Diese Angaben stehen in der Übergabe zuoberst; der Rest folgt unter «Alle Angaben». */
export const KURZ = [
  'varianten',
  'kaufkriterium',
  'finanzierung',
  'budget',
  'zeitplan',
  'verbrauch',
  'heizung_verbrauch',
  'zusagen',
  'naechster_schritt',
] as const

/** Wert so, wie ihn ein Mensch liest: Auswahl als Text, Zahl mit Einheit, Heizverbrauch mit seiner Einheit. */
export function anzeigeWert(f: VorOrtFeld, d: VorOrtDaten | null | undefined, sprache: Sprache): string {
  const w = feldWert(d, f.schluessel).trim()
  if (!w) return ''
  if (f.art === 'wahl') return f.optionen?.find((o) => o.wert === w)?.[sprache] ?? w
  if (f.art === 'datum') return w.split('-').reverse().join('.')
  if (f.schluessel === 'heizung_verbrauch') {
    const einheit = feldWert(d, 'heizung_einheit')
    const namen: Record<string, string> = { liter: 'Liter', m3: 'm³', kwh: 'kWh', ster: 'Ster/t' }
    return einheit ? `${w} ${namen[einheit] ?? einheit}` : w
  }
  return f.einheit ? `${w} ${f.einheit}` : w
}

/** Sichtbare Felder einmal, in der Reihenfolge der Seite. */
function felder(d: VorOrtDaten | null | undefined, bereiche: readonly string[], e: VorOrtEinstellung) {
  const gesehen = new Set<string>()
  const liste: { teil: string; teilText: VorOrtFeld['text']; feld: VorOrtFeld }[] = []
  for (const teil of sichtbareTeile(d, bereiche, e))
    for (const f of teil.felder) {
      if (gesehen.has(f.schluessel) || !gilt(f.wenn, d, bereiche)) continue
      gesehen.add(f.schluessel)
      liste.push({ teil: teil.schluessel, teilText: teil.text, feld: f })
    }
  return liste
}

/** Alle ausgefüllten Angaben (ohne die Einheit des Heizverbrauchs, sie steht beim Verbrauch). */
export function uebergabeZeilen(
  d: VorOrtDaten | null | undefined,
  bereiche: readonly string[],
  e: VorOrtEinstellung,
  sprache: Sprache,
): UebergabeZeile[] {
  return felder(d, bereiche, e)
    .filter(({ feld }) => feld.schluessel !== 'heizung_einheit')
    .map(({ teil, feld }) => ({
      schluessel: feld.schluessel,
      teil,
      titel: feld.text[sprache],
      wert: anzeigeWert(feld, d, sprache),
    }))
    .filter((z) => z.wert !== '')
}

/** Offene Punkte für Andy: fehlende Pflichtangaben und Fotos, Abklärungen, Fotos «geht nicht» mit Grund. */
export function offenePunkte(
  d: VorOrtDaten | null | undefined,
  bereiche: readonly string[],
  ordner: readonly (string | null)[],
  e: VorOrtEinstellung,
  sprache: Sprache,
): OffenerPunkt[] {
  const texte = new Map<string, string>()
  for (const teil of sichtbareTeile(d, bereiche, e)) {
    for (const f of teil.felder) if (!texte.has(`f:${f.schluessel}`)) texte.set(`f:${f.schluessel}`, f.text[sprache])
    for (const f of teil.fotos) if (!texte.has(`b:${f.schluessel}`)) texte.set(`b:${f.schluessel}`, f.text[sprache])
  }
  const offen: OffenerPunkt[] = []
  for (const p of vorOrtPunkte(d, bereiche, ordner, e)) {
    const name = texte.get(`${p.art === 'feld' ? 'f' : 'b'}:${p.schluessel}`) ?? p.schluessel
    if (p.ohne) offen.push({ schluessel: p.schluessel, art: 'ohne_foto', text: `${name}: ${p.ohne}` })
    else if (!p.erledigt) offen.push({ schluessel: p.schluessel, art: 'fehlt', text: name })
  }
  for (const { feld } of felder(d, bereiche, e)) {
    const o = feld.optionen?.find((x) => x.wert === feldWert(d, feld.schluessel))
    if (o?.abklaeren)
      offen.push({ schluessel: feld.schluessel, art: 'abklaeren', text: `${feld.text[sprache]}: ${o[sprache]}` })
  }
  // Abklärungen und Fotos «geht nicht» zuerst: die braucht Andy am dringendsten.
  const rang = { abklaeren: 0, ohne_foto: 1, fehlt: 2 } as const
  return offen.sort((a, b) => rang[a.art] - rang[b.art])
}

/** Die ganze Übergabe als Text, zum Einfügen in Eturnity oder in eine Mail an den Innendienst. */
export function uebergabeText(
  kopf: { name: string; adresse: string; bereiche: string; ergebnis: string; offenTitel: string },
  d: VorOrtDaten | null | undefined,
  bereiche: readonly string[],
  ordner: readonly (string | null)[],
  e: VorOrtEinstellung,
  sprache: Sprache,
): string {
  const zeilen = uebergabeZeilen(d, bereiche, e, sprache).map((z) => `${z.titel}: ${z.wert}`)
  const offen = offenePunkte(d, bereiche, ordner, e, sprache).map((p) => `- ${p.text}`)
  return [
    `${kopf.name}, ${kopf.adresse}`,
    `${kopf.bereiche} · ${kopf.ergebnis}`,
    '',
    ...zeilen,
    ...(d?.offen ? ['', d.offen] : []),
    ...(offen.length ? ['', `${kopf.offenTitel}:`, ...offen] : []),
  ].join('\n')
}
