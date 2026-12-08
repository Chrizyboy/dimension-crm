import type { Json } from '@/types/datenbank'
import type { GreiferZeile, LagerArt, LagerImportErgebnis, Lagerort, LagerZeile, Lieferant } from '../types'
import type { LagerDaten } from '../lib/lagerImport'
import type { RuestZeile } from '../lib/lagerTypen'
import { db } from './bestellungen'

/** Datenzugriff für Lager und Lieferanten. Buchungen laufen über `lager_buchen` (mit Bewegung). */

/** Bestand aller Lagerorte. */
export async function ladeLager(): Promise<LagerZeile[]> {
  const { data, error } = await db().from('lager_uebersicht').select('*').order('artikel')
  if (error) throw error
  return data as unknown as LagerZeile[]
}

/** Bestand eines Artikels in allen Lagern (frei, Platz, EKP), für die Planung eines Auftrags. */
export async function ladeLagerFuerArtikel(artikelId: string): Promise<LagerZeile[]> {
  const { data, error } = await db().from('lager_uebersicht').select('*').eq('artikel_id', artikelId).order('lagerort')
  if (error) throw error
  return data as unknown as LagerZeile[]
}

/** Aktive Lagerorte (Bulle und Muri). */
export async function ladeLagerorte(): Promise<Lagerort[]> {
  const { data, error } = await db()
    .from('lagerorte')
    .select('id, name, adresse')
    .eq('aktiv', true)
    .is('geloescht_am', null)
    .order('name')
  if (error) throw error
  return data
}

/** Lager buchen: Eingang, Korrektur, Inventur, Reservierung, Freigabe oder Entnahme. */
export async function lagerBuchen(p: {
  art: LagerArt
  /** Ohne Lagerort nimmt die Datenbank das Lager am Standort des Projekts. */
  lagerort_id?: string
  artikel_id: string
  menge: number
  projekt_material_id?: string
  notiz?: string
}): Promise<void> {
  const { error } = await db().rpc('lager_buchen', { p })
  if (error) throw error
}

/** Mindestmenge setzen (leer = keine Warnung). */
export async function mindestmengeSetzen(id: string, menge: number | null): Promise<void> {
  const { error } = await db().from('lagerbestand').update({ mindestmenge: menge }).eq('id', id)
  if (error) throw error
}

/** Artikel unter Mindestmenge als Entwürfe bestellen. */
export async function nachbestellen(lagerortId: string): Promise<{ bestellungen: string[]; ohne_lieferant: number }> {
  const { data, error } = await db().rpc('lager_nachbestellen', { p_lagerort: lagerortId })
  if (error) throw error
  return data as unknown as { bestellungen: string[]; ohne_lieferant: number }
}

/** Lieferanten (aktive zuerst). */
export async function ladeLieferanten(): Promise<Lieferant[]> {
  const { data, error } = await db()
    .from('lieferanten')
    .select(
      'id, name, email_bestellung, kundennummer_bei_lieferant, telefon, sprache, aktiv, notiz, fracht_frei_ab_rappen, fracht_rappen, mindestbestellwert_rappen, lieferzeit_tage, zahlungsziel_tage, skonto_prozent, skonto_tage, bestellschluss, bestellweg, webshop_url',
    )
    .is('geloescht_am', null)
    .order('aktiv', { ascending: false })
    .order('name')
  if (error) throw error
  return data as Lieferant[]
}

/** Lieferant anlegen oder ändern. */
export async function lieferantSpeichern(l: Omit<Lieferant, 'id'> & { id?: string }): Promise<void> {
  const { id, ...felder } = l
  const { error } = id
    ? await db().from('lieferanten').update(felder).eq('id', id)
    : await db().from('lieferanten').insert(felder)
  if (error) throw error
}

/** Lagerplatz eines Artikels setzen (freier Text wie «Regal 2 oben»), leer = keiner. */
export async function lagerplatzSetzen(lagerortId: string, artikelId: string, platz: string): Promise<void> {
  const { error } = await db().rpc('lagerplatz_setzen', {
    p_lagerort: lagerortId,
    p_artikel: artikelId,
    p_platz: platz,
  })
  if (error) throw error
}

/** Rüstliste eines Projekts, nach Lagerplatz sortiert. */
export async function ladeRuestliste(projektId: string): Promise<RuestZeile[]> {
  const { data, error } = await db().rpc('ruestliste', { p_projekt: projektId })
  if (error) throw error
  return data
}

/** Gerüstetes an die Baustelle ausgeben. Gibt die Zahl der Buchungen zurück. */
export async function ruesten(
  projektId: string,
  zeilen: { id: string; menge: number; lagerort_id: string | null }[],
): Promise<number> {
  const { data, error } = await db().rpc('projekt_ruesten', { p_projekt: projektId, p: zeilen })
  if (error) throw error
  return data
}

/** Inventur buchen: nur Abweichungen werden als Korrektur gebucht. Gibt die Zahl der Korrekturen zurück. */
export async function inventurBuchen(
  lagerortId: string,
  zeilen: { artikel_id: string; menge: number }[],
  notiz: string,
): Promise<number> {
  const { data, error } = await db().rpc('inventur_buchen', { p_lagerort: lagerortId, p: zeilen, p_notiz: notiz })
  if (error) throw error
  return data
}

/** Einstandspreis (EKP) eines Artikels setzen, leer = keiner. Nur mit Recht «preise». */
export async function ekpSetzen(artikelId: string, rappen: number | null): Promise<void> {
  const { error } = await db().from('artikel').update({ lager_ekp_rappen: rappen }).eq('id', artikelId)
  if (error) throw error
}

/** Artikelnummer eines Artikels setzen (Recht «preise», wie alle Artikel-Stammdaten), leer = keine. */
export async function artikelnummerSetzen(artikelId: string, nummer: string | null): Promise<void> {
  const { error } = await db().from('artikel').update({ artikelnummer: nummer }).eq('id', artikelId)
  if (error) throw error
}

/** Bemerkung zu einem Artikel im Lager setzen. */
export async function lagerNotizSetzen(id: string, notiz: string | null): Promise<void> {
  const { error } = await db().from('lagerbestand').update({ notiz }).eq('id', id)
  if (error) throw error
}

/** Bereich eines Artikels im Lager setzen (Schlüssel aus «lagerbereich»), leer = keiner. */
export async function lagerBereichSetzen(lagerortId: string, artikelId: string, bereich: string | null): Promise<void> {
  const { error } = await db()
    .from('lagerbestand')
    .update({ bereich })
    .eq('lagerort_id', lagerortId)
    .eq('artikel_id', artikelId)
    .is('geloescht_am', null)
  if (error) throw error
}

/** Lagertabelle importieren; mit `probe` wird nur gezählt (nichts gespeichert). */
export async function lagerImport(lagerortId: string, daten: LagerDaten, probe: boolean): Promise<LagerImportErgebnis> {
  const { data, error } = await db().rpc('lager_import', {
    p_lagerort: lagerortId,
    p: daten as unknown as Json,
    p_probe: probe,
  })
  if (error) throw error
  return data as unknown as LagerImportErgebnis
}

/** Gemerkte Codes (EAN der Packung) je Artikel, für den Scan am Handy. */
export async function ladeLagerCodes(): Promise<Map<string, string[]>> {
  const { data, error } = await db().from('artikel').select('id, lager_codes').filter('lager_codes', 'neq', '{}')
  if (error) throw error
  return new Map(data.map((a) => [a.id, a.lager_codes]))
}

/** Gescannten Code an einen Artikel hängen (ein Code gehört nur einem Artikel). */
export async function artikelCodeMerken(artikelId: string, code: string): Promise<void> {
  const { error } = await db().rpc('artikel_code_merken', { p_artikel: artikelId, p_code: code })
  if (error) throw error
}

/** Greiferzettel einer Offerte: Material der Eturnity-Stückliste mit Platz, Bestand und was zu bestellen ist. */
export async function ladeGreiferzettel(offerteId: string): Promise<GreiferZeile[]> {
  const { data, error } = await db().rpc('offerte_greiferzettel', { p_offerte: offerteId })
  if (error) throw error
  return data
}

/** Kopf des Greiferzettels: Nummer, Titel und Kunde der Offerte. */
export async function ladeOfferteKopf(offerteId: string): Promise<{ nummer: string; kunde: string } | null> {
  const { data, error } = await db()
    .from('offerten')
    .select('nummer, kontakt:kontakte!offerten_kontakt_id_fkey(vorname, nachname, firma)')
    .eq('id', offerteId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  // Kontakt ist bei jeder Offerte Pflicht; ohne Leserecht auf Kontakte bleibt der Name leer.
  const k = data.kontakt as typeof data.kontakt | null
  const kunde = k ? (k.firma ?? [k.vorname, k.nachname].filter(Boolean).join(' ')) : ''
  return { nummer: data.nummer, kunde }
}

/** Eturnity-Bezeichnung einem Artikel zuordnen; der Greiferzettel findet ihn danach sicher. */
export async function artikelEturnityMerken(artikelId: string, bezeichnung: string): Promise<void> {
  const { error } = await db().rpc('artikel_eturnity_merken', { p_artikel: artikelId, p_bezeichnung: bezeichnung })
  if (error) throw error
}

/** «Bestand stimmt nicht» melden (gezählte Menge, wenn bekannt); die Glocke geht an die Administration. */
export async function lagerBestandMelden(artikelId: string, menge: number | null, notiz: string | null): Promise<void> {
  const { error } = await db().rpc('lager_bestand_melden', { p_artikel: artikelId, p_menge: menge, p_notiz: notiz })
  if (error) throw error
}

/** Meldung erledigen, ohne zu buchen (der Bestand stimmt doch). */
export async function lagerMeldungErledigt(artikelId: string): Promise<void> {
  const { error } = await db().rpc('lager_meldung_erledigt', { p_artikel: artikelId })
  if (error) throw error
}
