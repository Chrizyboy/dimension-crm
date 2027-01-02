import { supabase } from '@/services/supabase'
import type { Json } from '@/types/datenbank'
import { alleSeiten } from '@/services/seiten'
import { useMandat } from '@/stores/mandat'
import { einstellungFuerMandat, einstellungZumSpeichern } from '../lib/vertragspartei'
import { angabenAus, EINSTELLUNG_STANDARD, standortVon, vertragAusZeile } from '../lib/vertragZeile'
import { ladePositionen } from './auftragsdaten'

export { angabenAus, vertragAusZeile }
import type {
  AuftragsOfferte,
  EigeneRate,
  VertragAngaben,
  Werkvertrag,
  WerkvertragEinstellung,
  WerkvertragStatus,
} from '../types'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Alle Werkverträge, neueste Nummer zuerst. */
export async function ladeVertraege(): Promise<Werkvertrag[]> {
  const data = await alleSeiten((von, bis) =>
    db().from('werkvertraege_liste').select('*').order('nummer', { ascending: false }).order('id').range(von, bis),
  )
  return data.map(vertragAusZeile)
}

/** Die Offerte für «Auftrag erstellen» (aus der gemeinsamen Offert-Ansicht der Datenbank). */
export async function ladeAuftragsOfferte(offerteId: string): Promise<AuftragsOfferte | null> {
  const { data, error } = await db()
    .from('offerten_liste')
    .select(
      'id, nummer, name, standort_id, standort, sprache, betrag_rappen, leistung_kwp, anzahl_module, batterie, status, projekt_id, ort, wechselrichter, titel',
    )
    .eq('id', offerteId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  // Bestehender Vertrag (für «Bearbeiten»): Angaben, Wert inkl. MWST, Datum der Unterzeichnung.
  const v = await db()
    .from('werkvertraege_liste')
    .select('id, angaben, betrag_rappen, status, unterschrieben_am')
    .eq('offerte_id', offerteId)
    .neq('status', 'storniert')
    .order('erstellt_datum', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (v.error) throw v.error
  const p = data.projekt_id
    ? await db().from('projekte').select('unterzeichnet_am').eq('id', data.projekt_id).maybeSingle()
    : null
  const positionen = await ladePositionen(offerteId)
  return {
    id: data.id ?? offerteId,
    nummer: data.nummer ?? '',
    name: data.name ?? '–',
    standortId: data.standort_id,
    standort: standortVon(data.standort),
    sprache: data.sprache === 'fr' ? 'fr' : 'de',
    betragRappen: data.betrag_rappen,
    kwp: data.leistung_kwp,
    anzahlModule: data.anzahl_module,
    batterie: data.batterie,
    status: data.status ?? '',
    projektId: data.projekt_id,
    ort: data.ort,
    wechselrichter: data.wechselrichter,
    titel: data.titel,
    positionen,
    vertrag: v.data
      ? {
          id: v.data.id,
          angaben: angabenAus(v.data.angaben),
          betragRappen: v.data.betrag_rappen,
          // Im Portal unterschrieben, aber ohne Projekt (Anlegen scheiterte): das Datum der Unterschrift gilt.
          unterzeichnet:
            p?.data?.unterzeichnet_am ?? (v.data.status === 'unterschrieben' ? v.data.unterschrieben_am : null),
          unterschrieben: v.data.status === 'unterschrieben',
        }
      : null,
  }
}

/** Standorte Muri und Bulle mit ihrer Firma und Sprache. */
export async function ladeStandorte(): Promise<{ id: string; kuerzel: string; name: string; sprache: string }[]> {
  const { data, error } = await db()
    .from('standorte')
    .select('id, kuerzel, name, sprache')
    .is('geloescht_am', null)
    .order('name')
  if (error) throw error
  return data
}

/** «Auftrag erstellen» (V232): Projekt, Zahlungsplan und Werkvertrag in einem Schritt; gibt den Vertrag zurück. */
export async function erstelleAuftrag(
  offerteId: string,
  a: {
    standort_id: string
    sprache: 'de' | 'fr'
    kondition: string
    vertragswert_rappen: number
    unterzeichnet_am: string
    werkvertrag: boolean
    anzahlung_rappen?: number | null
    raten?: EigeneRate[] | null
    angaben?: VertragAngaben
  },
): Promise<string> {
  const { error } = await db().rpc('auftrag_erstellen', { p_offerte: offerteId, p: a as unknown as Json })
  if (error) throw error
  // Die Funktion gibt das Projekt zurück; die Akte braucht den Werkvertrag.
  const v = await db()
    .from('werkvertraege')
    .select('id')
    .eq('offerte_id', offerteId)
    .is('geloescht_am', null)
    .neq('status', 'storniert')
    .order('erstellt_am', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (v.error) throw v.error
  return v.data?.id ?? ''
}

/**
 * Werkvertrag nur vorbereiten (Chris 1.1.2027): Projekt, Datum «Unterschrieben» und Raten entstehen erst mit der
 * letzten Unterschrift (Portal oder von Hand). Gibt den Werkvertrag zurück.
 */
export async function vorbereiteAuftrag(
  offerteId: string,
  a: Omit<Parameters<typeof erstelleAuftrag>[1], 'unterzeichnet_am' | 'werkvertrag'>,
): Promise<string> {
  const { data, error } = await db().rpc('auftrag_vorbereiten', { p_offerte: offerteId, p: a as unknown as Json })
  if (error) throw error
  return data
}

/** Stand des Werkvertrags: erstellt, versendet, unterschrieben (datum), storniert (grund). */
export async function setzeVertragStatus(
  id: string,
  ziel: WerkvertragStatus,
  angaben: { datum?: string; grund?: string } = {},
) {
  const { error } = await db().rpc('werkvertrag_status', { p_id: id, p_ziel: ziel, p: angaben as Json })
  if (error) throw error
}

/** Dateien zum Vertrag und zur Offerte (für den Mail-Versand), neueste zuerst. */
export async function ladeVertragDateien(w: Werkvertrag): Promise<{ id: string; name: string }[]> {
  const bezuege = [w.id, ...(w.offerteId ? [w.offerteId] : [])]
  const { data, error } = await db()
    .from('dokumente')
    .select('id, name')
    .in('bezug_id', bezuege)
    .is('geloescht_am', null)
    .order('erstellt_am', { ascending: false })
    .limit(30)
  if (error) throw error
  return data
}

/** Roher Wert der Einstellung «werkvertrag» (gemeinsame Angaben und die Blöcke je Mandat). */
async function ladeEinstellungRoh(): Promise<unknown> {
  const { data, error } = await db().from('einstellungen').select('wert').eq('schluessel', 'werkvertrag').maybeSingle()
  if (error) throw error
  return data?.wert
}

/**
 * Einstellung «werkvertrag» für das aktive Mandat (Vertragspartei, Unterzeichner, Ansprechperson,
 * Standard-Bedingungen). Im Mandat Halora lautet der Vertrag auf die Halora Energie AG.
 */
export async function ladeEinstellung(): Promise<WerkvertragEinstellung> {
  return einstellungFuerMandat(EINSTELLUNG_STANDARD, await ladeEinstellungRoh(), useMandat.getState().aktiv)
}

/** Einstellung ändern (nur Administration; die Datenbank prüft das). Angaben eines Mandats bleiben bei ihm. */
export async function speichereEinstellung(e: WerkvertragEinstellung): Promise<void> {
  const wert = einstellungZumSpeichern(await ladeEinstellungRoh(), e, useMandat.getState().aktiv)
  const { error } = await db().from('einstellungen').update({ wert: wert }).eq('schluessel', 'werkvertrag')
  if (error) throw error
}

/** Anzahlungsrechnung zum Vertrag anlegen und stellen (oder die bestehende); gibt die Rechnungs-ID zurück. */
export async function anzahlungsrechnung(werkvertragId: string): Promise<string> {
  const { data, error } = await db().rpc('werkvertrag_anzahlungsrechnung', { p_werkvertrag: werkvertragId })
  if (error) throw error
  return data
}

/** Vertrags-PDF hochladen und beim Werkvertrag ablegen; gibt Dokument-ID und Dateiname zurück. */
export async function vertragPdfAblegen(w: Werkvertrag, bytes: Uint8Array): Promise<{ id: string; name: string }> {
  const ab = w.angaben.art === 'auftragsbestaetigung'
  const art =
    w.sprache === 'fr'
      ? ab
        ? 'Confirmation-commande'
        : 'Contrat-entreprise'
      : ab
        ? 'Auftragsbestaetigung'
        : 'Werkvertrag'
  const name = `${art}-${w.nummer}${w.version > 1 ? `-V${String(w.version)}` : ''}.pdf`
  const pfad = `werkvertraege/${w.id}/${String(Date.now())}-${name}`
  const hoch = await db()
    .storage.from('dokumente')
    .upload(pfad, new Blob([bytes as BlobPart], { type: 'application/pdf' }), { contentType: 'application/pdf' })
  if (hoch.error) throw hoch.error
  const { data, error } = await db()
    .from('dokumente')
    .insert({
      name,
      mime_typ: 'application/pdf',
      bytes: bytes.byteLength,
      ordner: 'vertraege',
      speicher: 'intern',
      speicher_pfad: pfad,
      bezug_tabelle: 'werkvertraege',
      bezug_id: w.id,
    })
    .select('id')
    .single()
  if (error) throw error
  await db().from('werkvertraege').update({ dokument_id: data.id }).eq('id', w.id)
  return { id: data.id, name }
}
