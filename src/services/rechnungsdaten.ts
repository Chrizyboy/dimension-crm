import { supabase } from './supabase'
import type { Empfaenger, Position, Rechnung, RechnungVoll, Zahlung } from '@/types/rechnung'

/**
 * Eine Rechnung laden und ihr PDF ablegen. Gemeinsam für das Modul Rechnungen und für Werkverträge, die
 * die Anzahlungsrechnung mit dem Vertrag senden (Module importieren sich nie gegenseitig, Regel 2).
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Spalten der Firma für Rechnung und QR-Zahlteil. */
export const FIRMA_SPALTEN =
  'id, kuerzel, name, strasse, plz, ort, sprache, mwst_nr, uid_nr, iban, bank, telefon, email, zahlungsfrist_tage, mandant'

/**
 * Firmenangaben für einen Beleg. Über die Funktion statt direkt: Eine vor dem Umzug gestellte Rechnung trägt die
 * Firma des anderen Mandats, und die ist nur für den Beleg lesbar (Entscheid 0072). Kennt die Datenbank die Funktion
 * noch nicht (App vor dem Cloud-Update), liest die App wie bisher direkt.
 */
async function ladeFirmaFuerBeleg(firmaId: string): Promise<RechnungVoll['firma_daten']> {
  const r = await db().rpc('firma_fuer_beleg', { p_firma: firmaId })
  if (!r.error && r.data) return r.data as unknown as RechnungVoll['firma_daten']
  const f = await db().from('firmen').select(FIRMA_SPALTEN).eq('id', firmaId).single()
  if (f.error) throw f.error
  return f.data
}

/** Eine Rechnung mit Positionen, Firma, Empfänger-Adresse und Zahlungen. */
export async function ladeRechnung(id: string): Promise<RechnungVoll> {
  const [l, r, z] = await Promise.all([
    db().from('rechnungen_liste').select('*').eq('id', id).single(),
    db()
      .from('rechnungen')
      .select(
        'positionen, mwst_satz, notiz, storniert_grund, visum_am, visum_bemerkung, visum_von_person:personen!rechnungen_visum_von_fkey(name)',
      )
      .eq('id', id)
      .single(),
    db()
      .from('rechnung_zahlungen')
      .select('id, datum, betrag_rappen, quelle, notiz')
      .eq('rechnung_id', id)
      .is('geloescht_am', null)
      .order('datum'),
  ])
  if (l.error) throw l.error
  if (r.error) throw r.error
  if (z.error) throw z.error
  const liste = l.data as unknown as Rechnung
  const [f, k, o] = await Promise.all([
    ladeFirmaFuerBeleg(liste.firma_id),
    db().from('kontakte').select('anrede, email').eq('id', liste.kontakt_id).single(),
    db()
      .from('objekte')
      .select('strasse, plz, ort')
      .eq('kontakt_id', liste.kontakt_id)
      .is('geloescht_am', null)
      .order('erstellt_am', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])
  // Abweichende Rechnungsadresse (Verwaltung) geht vor; ohne Adresse dort bleibt die des Kunden.
  const an = liste.rechnung_an ?? {}
  const eigeneAdresse = Boolean(an.strasse || an.ort)
  const empfaenger: Empfaenger = {
    name: an.name?.trim() || liste.kunde,
    zusatz: an.zusatz?.trim() || null,
    anrede: an.name ? null : (k.data?.anrede ?? null),
    email: an.email?.trim() || (k.data?.email ?? null),
    strasse: eigeneAdresse ? (an.strasse ?? null) : (o.data?.strasse ?? null),
    plz: eigeneAdresse ? (an.plz ?? null) : (o.data?.plz ?? null),
    ort: eigeneAdresse ? (an.ort ?? null) : (o.data?.ort ?? null),
  }
  return {
    ...liste,
    positionen: r.data.positionen as unknown as Position[],
    mwst_satz: r.data.mwst_satz,
    notiz: r.data.notiz,
    storniert_grund: r.data.storniert_grund,
    visum: {
      am: r.data.visum_am,
      bemerkung: r.data.visum_bemerkung,
      name: r.data.visum_von_person?.name ?? null,
    },
    firma_daten: f,
    empfaenger,
    zahlungen: z.data as Zahlung[],
  }
}

/** PDF hochladen und bei der Rechnung ablegen; gibt Dokument-ID und Dateiname zurück. */
export async function rechnungPdfAblegen(
  r: RechnungVoll,
  bytes: Uint8Array,
  mahnstufe = 0,
): Promise<{ id: string; name: string }> {
  const name = `${r.nummer ?? 'Entwurf'}${mahnstufe ? `-Mahnung-${String(mahnstufe)}` : ''}.pdf`
  const pfad = `rechnungen/${r.id}/${String(Date.now())}-${name}`
  const datei = new Blob([bytes as BlobPart], { type: 'application/pdf' })
  const hoch = await db().storage.from('dokumente').upload(pfad, datei, { contentType: 'application/pdf' })
  if (hoch.error) throw hoch.error
  const { data, error } = await db()
    .from('dokumente')
    .insert({
      name,
      mime_typ: 'application/pdf',
      bytes: bytes.byteLength,
      ordner: 'rechnungen',
      speicher: 'intern',
      speicher_pfad: pfad,
      bezug_tabelle: 'rechnungen',
      bezug_id: r.id,
    })
    .select('id')
    .single()
  if (error) throw error
  if (!mahnstufe) await db().from('rechnungen').update({ dokument_id: data.id }).eq('id', r.id)
  return { id: data.id, name }
}
