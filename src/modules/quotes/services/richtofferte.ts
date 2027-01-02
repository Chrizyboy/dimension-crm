import { alleSeiten } from '@/services/seiten'
import { supabase } from '@/services/supabase'
import type { Mandant } from '@/lib/mandat'
import { richtofferteEinstellung, type RichtofferteRegeln } from '../lib/richtoffertePreise'
import {
  preiseAusEturnity,
  type EturnityPreise,
  type QuellArtikel,
  type QuellOfferte,
} from '../lib/richtoffertePreisquelle'
import { stuecklisteAusDb } from './stueckliste'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Was die Richtofferte vom Lead braucht: Dach (sonnendach.ch), Verbrauch, Interessen, Kontakt. */
export interface RichtofferteGrundlage {
  name: string
  email: string | null
  strasse: string | null
  plz: string | null
  ort: string | null
  sprache: 'de' | 'fr'
  verbrauchKwh: number | null
  gebaeudeart: string | null
  interesse: string[]
  flaecheM2: number | null
  ertragKwh: number | null
  heizung: string | null
}

const zahlOderNull = (x: unknown) => (typeof x === 'number' && x > 0 ? x : null)

/** Zahl aus einem Feld der Besichtigung («45», «45 m²», «6'500 kWh»); sonst null. */
export function zahlAusText(x: unknown): number | null {
  if (typeof x === 'number') return zahlOderNull(x)
  if (typeof x !== 'string') return null
  const m = /\d[\d'’ ]*(?:[.,]\d+)?/.exec(x)
  if (!m) return null
  return zahlOderNull(Number(m[0].replace(/['’ ]/g, '').replace(',', '.')))
}

/** Lädt Lead und Gebäude aus der Verkaufs-Ansicht (Dach wie in der Lead-Akte). */
export async function ladeRichtofferteGrundlage(leadId: string): Promise<RichtofferteGrundlage | null> {
  const { data, error } = await db()
    .from('verkauf_geschaefte')
    .select('name, email, strasse, plz, ort, sprache, verbrauch_kwh, gebaeudeart, interesse, dach')
    .eq('verkaufschance_id', leadId)
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  // Vor Ort Gemessenes geht vor (Prüfrunde 5, S3: «Richtofferte startet leer» nach der Besichtigung).
  const vor = await db().from('verkaufschancen').select('besichtigung').eq('id', leadId).maybeSingle()
  const b = (vor.data?.besichtigung && typeof vor.data.besichtigung === 'object' ? vor.data.besichtigung : {}) as {
    flaeche?: unknown
    verbrauch?: unknown
  }
  const dach = (data.dach && typeof data.dach === 'object' ? data.dach : {}) as {
    sonnendach?: { dachflaeche_m2?: unknown; stromertrag_kwh?: unknown; heizung?: unknown }
    website?: { flaeche_m2?: unknown; ertrag_kwh?: unknown }
  }
  return {
    name: data.name ?? '',
    email: data.email,
    strasse: data.strasse,
    plz: data.plz,
    ort: data.ort,
    sprache: data.sprache === 'fr' ? 'fr' : 'de',
    verbrauchKwh: zahlAusText(b.verbrauch) ?? data.verbrauch_kwh,
    gebaeudeart: data.gebaeudeart,
    interesse: data.interesse ?? [],
    flaecheM2:
      zahlAusText(b.flaeche) ?? zahlOderNull(dach.sonnendach?.dachflaeche_m2) ?? zahlOderNull(dach.website?.flaeche_m2),
    ertragKwh: zahlOderNull(dach.sonnendach?.stromertrag_kwh) ?? zahlOderNull(dach.website?.ertrag_kwh),
    heizung: typeof dach.sonnendach?.heizung === 'string' ? dach.sonnendach.heizung : null,
  }
}

/**
 * Preise aus Eturnity: Preisliste (Bibliothek) und die Detailkosten aller Offerten mit Stückliste, neueste zuerst.
 * Nur Nummer, Datum und Positionen werden gelesen, keine Kundendaten.
 */
export async function ladeRichtoffertePreise(): Promise<EturnityPreise & { regeln: RichtofferteRegeln }> {
  const [einstellung, offerten, artikel] = await Promise.all([
    db().from('einstellungen').select('wert').eq('schluessel', 'richtofferte').maybeSingle(),
    alleSeiten((von, bis) =>
      db()
        .from('offerten')
        .select('nummer, angebot_am, erstellt_am, stueckliste')
        .is('geloescht_am', null)
        .not('stueckliste', 'is', null)
        .order('angebot_am', { ascending: false, nullsFirst: false })
        .order('erstellt_am', { ascending: false })
        .order('id')
        .range(von, bis),
    ),
    alleSeiten((von, bis) =>
      db()
        .from('preisliste')
        .select('name, artikelnummer, vk_rappen')
        .is('archiviert_am', null)
        .order('id')
        .range(von, bis),
    ),
  ])
  if (einstellung.error) throw einstellung.error
  const { preise, regeln } = richtofferteEinstellung(einstellung.data?.wert)
  const quellOfferten: QuellOfferte[] = offerten.map((o) => ({
    nummer: o.nummer,
    datum: o.angebot_am ?? o.erstellt_am.slice(0, 10),
    stueckliste: stuecklisteAusDb(o.stueckliste),
  }))
  const quellArtikel: QuellArtikel[] = artikel.map((a) => ({
    name: a.name ?? '',
    artikelnummer: a.artikelnummer,
    vkRappen: a.vk_rappen,
  }))
  return { ...preiseAusEturnity(preise, quellOfferten, quellArtikel), regeln }
}

/** Absender im PDF: Firma des Mandats (Halora) bzw. des Standorts, dazu die Person, die erstellt. */
export interface RichtofferteAbsender {
  mandant: Mandant
  firma: string
  strasse: string | null
  plz: string | null
  ort: string | null
  telefon: string | null
  email: string | null
  person: string
  personTelefon: string | null
  /** Eigenes Foto der Person (Mein Konto, JPEG als Daten-Adresse); Chris 2.1.2027: «ein Bild vom Berater». */
  personFoto?: string | null
}

/** Lädt Firma und eigenes Mobiltelefon (Mein Konto) für Kopf, Ansprechpartner und «Nächster Schritt». */
export async function ladeRichtofferteAbsender(
  mandant: Mandant,
  standort: 'muri' | 'bulle' | null,
  ich: { id: string; name: string },
): Promise<RichtofferteAbsender> {
  type F = {
    name: string
    strasse: string | null
    plz: string | null
    ort: string | null
    telefon: string | null
    email: string | null
  }
  const spalten = 'name, strasse, plz, ort, telefon, email'
  let firma: F | null = null
  if (mandant === 'halora') {
    const r = await db().from('firmen').select(spalten).eq('kuerzel', 'halora').maybeSingle()
    if (r.error) throw r.error
    firma = r.data
  } else if (standort) {
    const r = await db().from('standorte').select(`firma:firmen(${spalten})`).eq('kuerzel', standort).maybeSingle()
    if (r.error) throw r.error
    firma = (r.data as unknown as { firma: F | null } | null)?.firma ?? null
  }
  if (!firma) {
    const r = await db().from('firmen').select(spalten).is('geloescht_am', null).limit(1)
    if (r.error) throw r.error
    firma = r.data[0] ?? null
  }
  const p = await db().from('personen').select('profil, portrait').eq('id', ich.id).maybeSingle()
  if (p.error) throw p.error
  const profil = (p.data?.profil ?? {}) as { mobil?: unknown }
  return {
    mandant,
    firma: firma?.name ?? (mandant === 'halora' ? 'Halora Energie AG' : 'Dimension Solaire'),
    strasse: firma?.strasse ?? null,
    plz: firma?.plz ?? null,
    ort: firma?.ort ?? null,
    telefon: firma?.telefon ?? null,
    email: firma?.email ?? null,
    person: ich.name,
    personTelefon: typeof profil.mobil === 'string' && profil.mobil.trim() ? profil.mobil.trim() : null,
    personFoto: p.data?.portrait ?? null,
  }
}

/** Nummer einer eben angelegten Offerte (vergibt die Datenbank), für Titel und Dateiname des PDFs. */
export async function ladeOffertNummer(id: string): Promise<string> {
  const { data, error } = await db().from('offerten').select('nummer').eq('id', id).single()
  if (error) throw error
  return data.nummer
}

/** Erster freier Besichtigungstermin im Kalender von Chris und Loris (Chris 28.12.2026), sonst null. */
export async function ladeRichtofferteTermin(): Promise<{ beginn: string; name: string } | null> {
  const { data, error } = await db().rpc('richtofferte_termin_ab')
  if (error) throw error
  const d = data as { beginn?: string; name?: string } | null
  return d?.beginn ? { beginn: d.beginn, name: d.name ?? '' } : null
}
