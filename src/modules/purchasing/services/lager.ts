import type { Json } from '@/types/datenbank'
import type {
  ArtikelStammZeile,
  BestellZeile,
  GreiferKopf,
  GreiferZeile,
  GreiferZiel,
  LagerArt,
  LagerImportErgebnis,
  Lagerort,
  LagerZeile,
  Lieferant,
} from '../types'
import type { LagerDaten } from '../lib/lagerImport'
import type { RuestZeile } from '../lib/lagerTypen'
import { bestellSchluessel } from '../lib/bestellliste'
import { db } from './bestellungen'
import { ladeBestellliste, ladePruefenOffen } from './bestellliste'

/** Datenzugriff für Lager und Lieferanten. Buchungen laufen über `lager_buchen` (mit Bewegung). */

/** Bestand aller Lagerorte. */
export async function ladeLager(): Promise<LagerZeile[]> {
  const { data, error } = await db().from('lager_uebersicht').select('*').order('artikel')
  if (error) throw error
  return data as unknown as LagerZeile[]
}

/** Artikelstamm: jeder Artikel einmal (Preisliste + Lager), ohne Archivierte. */
export async function ladeArtikelStamm(): Promise<ArtikelStammZeile[]> {
  const { data, error } = await db().from('artikel_stamm').select('*').is('archiviert_am', null).order('name')
  if (error) throw error
  return data as unknown as ArtikelStammZeile[]
}

/** Zwei Artikel zu einem zusammenlegen (gleiche Ware, andere Lieferanten-Nummer); `doppelt` = Bestand nur einmal. */
export async function artikelZusammenfuehren(behalten: string, weg: string, doppelt: boolean): Promise<void> {
  const { error } = await db().rpc('artikel_zusammenfuehren', { p_behalten: behalten, p_weg: weg, p_doppelt: doppelt })
  if (error) throw error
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

/** Name des Kunden aus dem Kontakt einer Offerte oder eines Projekts. */
function kundeAus(k: { vorname: string | null; nachname: string | null; firma: string | null } | null): string {
  return k ? (k.firma ?? [k.vorname, k.nachname].filter(Boolean).join(' ')) : ''
}

/** Zettel-Zeilen mit «nachzählen» und ihrer Zeile auf der Bestellliste ergänzen. */
async function ergaenze(zeilen: GreiferZeile[], passt: (b: BestellZeile) => boolean): Promise<GreiferZeile[]> {
  const ids = [...new Set(zeilen.flatMap((z) => (z.artikel_id ? [z.artikel_id] : [])))]
  const [pruefen, liste] = await Promise.all([ladePruefenOffen(ids), ladeBestellliste(true)])
  const meine = new Map(liste.filter(passt).map((b) => [bestellSchluessel(b.artikel_id, b.bezeichnung), b]))
  return zeilen.map((z) => ({
    ...z,
    pruefen: !!z.artikel_id && pruefen.has(z.artikel_id),
    bestellung: meine.get(bestellSchluessel(z.artikel_id, z.artikel ?? z.bezeichnung)) ?? null,
  }))
}

/**
 * Greiferzettel laden. Bei einer Offerte mit Auftrag gilt die Materialliste des Auftrags (dort lassen sich Artikel
 * von Hand dazusetzen); ohne Auftrag die Eturnity-Stückliste der Offerte.
 */
export async function ladeGreiferzettel(
  ziel: GreiferZiel,
): Promise<{ kopf: GreiferKopf | null; zeilen: GreiferZeile[] }> {
  let projektId = ziel.art === 'projekt' ? ziel.id : null
  if (!projektId) {
    const { data, error } = await db()
      .from('projekte')
      .select('id')
      .eq('offerte_id', ziel.id)
      .is('geloescht_am', null)
      .order('erstellt_am', { ascending: false })
      .limit(1)
    if (error) throw error
    projektId = data[0]?.id ?? null
  }
  if (projektId) {
    const [kopf, zeilen] = await Promise.all([
      db()
        .from('projekte')
        .select('nummer, kontakt:kontakte!projekte_kontakt_id_fkey(vorname, nachname, firma)')
        .eq('id', projektId)
        .maybeSingle(),
      db().rpc('projekt_greiferzettel', { p_projekt: projektId }),
    ])
    if (kopf.error) throw kopf.error
    if (zeilen.error) throw zeilen.error
    const k = kopf.data?.kontakt as NonNullable<typeof kopf.data>['kontakt'] | null | undefined
    return {
      kopf: kopf.data ? { nummer: kopf.data.nummer, kunde: kundeAus(k ?? null), projektId } : null,
      zeilen: await ergaenze(zeilen.data, (b) => b.projekt_id === projektId),
    }
  }
  const [kopf, zeilen] = await Promise.all([
    db()
      .from('offerten')
      .select('nummer, kontakt:kontakte!offerten_kontakt_id_fkey(vorname, nachname, firma)')
      .eq('id', ziel.id)
      .maybeSingle(),
    db().rpc('offerte_greiferzettel', { p_offerte: ziel.id }),
  ])
  if (kopf.error) throw kopf.error
  if (zeilen.error) throw zeilen.error
  // Kontakt ist bei jeder Offerte Pflicht; ohne Leserecht auf Kontakte bleibt der Name leer.
  const k = kopf.data?.kontakt as NonNullable<typeof kopf.data>['kontakt'] | null | undefined
  return {
    kopf: kopf.data ? { nummer: kopf.data.nummer, kunde: kundeAus(k ?? null), projektId: null } : null,
    zeilen: await ergaenze(zeilen.data, (b) => b.offerte_id === ziel.id && !b.projekt_id),
  }
}

/** Artikel aus dem Lager von Hand auf den Greiferzettel eines Auftrags setzen; Freies wird gleich reserviert. */
export async function projektMaterialHinzufuegen(projektId: string, artikelId: string, menge: number): Promise<void> {
  const { error } = await db().rpc('projekt_material_hinzufuegen', {
    p_projekt: projektId,
    p_artikel: artikelId,
    p_menge: menge,
  })
  if (error) throw error
}

/** Von Hand gesetzte Zeile wieder vom Greiferzettel nehmen (Reservierung geht zurück ins Lager). */
export async function projektMaterialEntfernen(materialId: string): Promise<void> {
  const { error } = await db().rpc('projekt_material_entfernen', { p_material: materialId })
  if (error) throw error
}

/** Eturnity-Bezeichnung einem Artikel zuordnen; der Greiferzettel findet ihn danach sicher. */
export async function artikelEturnityMerken(artikelId: string, bezeichnung: string): Promise<void> {
  const { error } = await db().rpc('artikel_eturnity_merken', { p_artikel: artikelId, p_bezeichnung: bezeichnung })
  if (error) throw error
}

/** «Bestand stimmt nicht» melden (gezählte Menge, wenn bekannt); die Glocke geht an die Administration. */
export async function lagerBestandMelden(artikelId: string, menge: number | null, notiz: string | null): Promise<void> {
  const { error } = await db().rpc('lager_bestand_melden', {
    p_artikel: artikelId,
    p_menge: menge,
    p_notiz: notiz,
  } as never)
  if (error) throw error
}

/** Meldung erledigen, ohne zu buchen (der Bestand stimmt doch). */
export async function lagerMeldungErledigt(artikelId: string): Promise<void> {
  const { error } = await db().rpc('lager_meldung_erledigt', { p_artikel: artikelId })
  if (error) throw error
}
