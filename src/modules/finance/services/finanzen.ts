import { supabase } from '@/services/supabase'
import type { Json, TablesInsert, TablesUpdate } from '@/types/datenbank'
import type {
  Eingang,
  Finanzdaten,
  Firma,
  Fixkosten,
  Konto,
  LiquiditaetEinstellungen,
  MaterialPosition,
  MwstZeile,
  OffeneRechnung,
  Zahlung,
  OffeneTranche,
  Zahllauf,
} from '../types'

/**
 * Datenzugriff der Finanzen. Alle Tabellen hier liest und ändert nur, wer das Recht «finanzen» hat
 * (prüft die Datenbank). Gelöscht wird nie hart, sondern in den Papierkorb (geloescht_am).
 */
function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

const EINSTELLUNG = 'vorlage.main'

/** Alles für Cockpit, Listen und Liquidität in einem Zug (MWST-Schätzung seit 27.11.2026 ausgeblendet). */
export async function ladeFinanzen(): Promise<Finanzdaten> {
  const [ko, fi, pf, mw, zl, pe] = await Promise.all([
    db().from('finanz_konten').select('*').is('geloescht_am', null).order('reihenfolge').order('name'),
    db().from('firmen').select('id, kuerzel, name').is('geloescht_am', null).order('kuerzel'),
    db().from('finanz_projekt_firma').select('projekt_id, firma_id'),
    // MWST-Schätzung ausgeblendet (27.11.2026, nie besprochen; MWST läuft in AbaNinja).
    Promise.resolve({ data: [] as unknown[], error: null }),
    db().from('zahllaeufe').select('*').is('geloescht_am', null).order('ausfuehren_am', { ascending: false }).limit(60),
    db().from('personen').select('id, name').is('geloescht_am', null),
  ])
  for (const x of [ko, fi, pf, mw, zl, pe]) if (x.error) throw x.error
  const [z, m, f, e, r, t, s, entwuerfe, eb] = await Promise.all([
    db().from('kreditor_zahlungen').select('*').is('geloescht_am', null),
    db().from('material_zahlungen').select('*').is('geloescht_am', null),
    db().from('fixkosten').select('*').is('geloescht_am', null).order('gruppe').order('bezeichnung'),
    db().from('erwartete_eingaenge').select('*').is('geloescht_am', null),
    db()
      .from('rechnungen_liste')
      .select('id, nummer, kunde, projekt_nummer, titel, offen_rappen, faellig_am, firma_id, projekt_id')
      .in('status', ['gestellt', 'teilbezahlt']),
    db()
      .from('offene_tranchen')
      .select('id, kunde, projekt_nummer, bezeichnung, betrag_rappen, faellig_am, projekt_id'),
    db().from('finanz_einstellungen').select('wert').eq('schluessel', EINSTELLUNG).maybeSingle(),
    db()
      .from('rechnungen_liste')
      .select('zahlungsplan_id, kunde, projekt_nummer, projekt_id')
      .eq('status', 'entwurf')
      .not('zahlungsplan_id', 'is', null),
    // Freigegebene Eingangsrechnungen, die noch keine Kreditor-Zahlung haben (Prüfrunde 6, N8).
    db()
      .from('eingangsrechnungen')
      .select('id, betrag_rappen, offen_rappen, faellig_am')
      .eq('status', 'bereit')
      .is('kreditor_zahlung_id', null)
      .is('geloescht_am', null),
  ])
  for (const x of [z, m, f, e, r, t, s, entwuerfe, eb]) if (x.error) throw x.error
  // Tranchen mit Rechnungs-ENTWURF fehlen in «offene_tranchen» und sind noch keine offene Rechnung: als «noch nicht
  // verrechnet» mitzählen, damit jeder Franken in genau einer Liste steht (Prüfung 1.1.2027).
  const zpIds = (entwuerfe.data ?? []).map((x) => x.zahlungsplan_id).filter((x): x is string => Boolean(x))
  const zp = zpIds.length
    ? await db()
        .from('zahlungsplan')
        .select('id, bezeichnung, betrag_rappen, faellig_am')
        .in('id', zpIds)
        .is('geloescht_am', null)
        .is('bezahlt_am', null)
    : { data: [], error: null }
  if (zp.error) throw zp.error
  const mitEntwurf = zp.data.map((x) => {
    const w = (entwuerfe.data ?? []).find((y) => y.zahlungsplan_id === x.id)
    return {
      ...x,
      kunde: w?.kunde ?? null,
      projekt_nummer: w?.projekt_nummer ?? null,
      projekt_id: w?.projekt_id ?? null,
    }
  })
  const einstellungen = (s.data?.wert ?? {}) as LiquiditaetEinstellungen
  const seit = einstellungen.saldo?.datum
  let kundenzahlungen: Finanzdaten['kundenzahlungen'] = []
  if (seit) {
    const k = await db()
      .from('rechnung_zahlungen')
      .select('datum, betrag_rappen')
      .is('geloescht_am', null)
      .gt('datum', seit)
    if (k.error) throw k.error
    kundenzahlungen = k.data
  }
  const bestellIds = [...new Set((z.data ?? []).map((x) => x.bestellung_id).filter((x): x is string => Boolean(x)))]
  const be = bestellIds.length
    ? await db().from('bestellungen').select('id, nummer, total_rappen, bestellt_am').in('id', bestellIds)
    : { data: [], error: null }
  if (be.error) throw be.error
  return {
    konten: ko.data as Konto[],
    firmen: fi.data as Firma[],
    projektFirma: Object.fromEntries(
      (pf.data ?? []).filter((x) => x.projekt_id && x.firma_id).map((x) => [x.projekt_id, x.firma_id]),
    ) as Record<string, string>,
    mwst: mw.data as unknown as MwstZeile[],
    zahllaeufe: zl.data as Zahllauf[],
    bestellungen: Object.fromEntries(
      be.data.map((b) => [b.id, { nummer: b.nummer, total_rappen: b.total_rappen, bestellt_am: b.bestellt_am }]),
    ),
    personen: Object.fromEntries((pe.data ?? []).map((p) => [p.id, p.name])),
    zahlungen: (z.data ?? []) as Zahlung[],
    eingangBereit: (eb.data ?? []).map((x) => ({
      betrag_rappen: x.offen_rappen ?? x.betrag_rappen,
      faellig_am: x.faellig_am,
    })),
    material: (m.data ?? []).map((x) => ({
      ...x,
      positionen: x.positionen as unknown as MaterialPosition[],
    })),
    fixkosten: f.data as Fixkosten[],
    eingaenge: e.data as Eingang[],
    rechnungen: r.data as unknown as OffeneRechnung[],
    tranchen: [...(t.data ?? []), ...mitEntwurf] as unknown as OffeneTranche[],
    kundenzahlungen,
    einstellungen,
  }
}

/** Einstellungen der Liquidität ändern (Kontostand, Wochen, Vorlauf, Reserve, Anpassungen). */
export async function einstellungenSpeichern(alt: LiquiditaetEinstellungen, neu: Partial<LiquiditaetEinstellungen>) {
  const wert = { ...alt, ...neu }
  const { data, error } = await db()
    .from('finanz_einstellungen')
    .update({ wert: wert as never })
    .eq('schluessel', EINSTELLUNG)
    .select('id')
  if (error) throw error
  if (data.length === 0) {
    const neuEintrag = await db()
      .from('finanz_einstellungen')
      .insert({ schluessel: EINSTELLUNG, wert: wert as never })
    if (neuEintrag.error) throw neuEintrag.error
  }
}

/** Zahlung anlegen (id null) oder ändern. */
export async function zahlungSpeichern(id: string | null, p: TablesUpdate<'kreditor_zahlungen'>): Promise<void> {
  const { error } = id
    ? await db().from('kreditor_zahlungen').update(p).eq('id', id)
    : await db()
        .from('kreditor_zahlungen')
        .insert({ quelle: 'crm', geprueft: true, ...p } as TablesInsert<'kreditor_zahlungen'>)
  if (error) throw error
}

/** Zahlungen als bezahlt markieren (auch mehrere aus dem Zahllauf). */
export async function zahlungenBezahlt(ids: string[], datum: string): Promise<void> {
  const { error } = await db()
    .from('kreditor_zahlungen')
    .update({ status: 'bezahlt', bezahlt_am: datum, offen_rappen: 0 })
    .in('id', ids)
  if (error) throw error
}

/** Zahlungen für ein Datum einplanen (Zahllauf, «Datum»). */
export async function zahlungenPlanen(ids: string[], datum: string | null): Promise<void> {
  const { error } = await db().from('kreditor_zahlungen').update({ geplant_am: datum }).in('id', ids)
  if (error) throw error
}

/**
 * Fixkosten eines Monats bezahlt oder verschoben: wird als Zahlung mit Bezug auf die Fixkosten erfasst,
 * damit der Termin in der Vorschau nicht doppelt erscheint.
 */
export async function fixkostenErfassen(
  f: Fixkosten,
  monat: string,
  a: { bezahlt_am: string } | { geplant_am: string },
): Promise<void> {
  const bezahlt = 'bezahlt_am' in a
  const { error } = await db()
    .from('kreditor_zahlungen')
    .insert({
      firma: f.bezeichnung ?? f.gruppe ?? '',
      text: [f.gruppe, f.detail].filter(Boolean).join(' · ') || null,
      kategorie: f.gruppe === 'Löhne' ? 'Lohn' : (f.gruppe ?? 'Sonstiges'),
      betrag_rappen: f.betrag_rappen,
      faellig_am: `${monat}-${String(Math.min(28, Math.max(1, f.tag ?? 25))).padStart(2, '0')}`,
      fixkosten_id: f.id,
      monat,
      quelle: 'fixkosten',
      geprueft: true,
      status: bezahlt ? 'bezahlt' : 'offen',
      ...(bezahlt ? { bezahlt_am: a.bezahlt_am, offen_rappen: 0 } : { geplant_am: a.geplant_am }),
    })
  if (error) throw error
}

/** Material einer Baustelle anlegen oder ändern (Positionen als Ganzes). */
export async function materialSpeichern(
  id: string | null,
  p: Omit<TablesUpdate<'material_zahlungen'>, 'positionen'> & { positionen?: MaterialPosition[] },
): Promise<void> {
  const { positionen, ...rest } = p
  const daten = { ...rest, ...(positionen ? { positionen: positionen as unknown as Json[] } : {}) }
  const { error } = id
    ? await db().from('material_zahlungen').update(daten).eq('id', id)
    : await db()
        .from('material_zahlungen')
        .insert({ quelle: 'crm', ...daten } as TablesInsert<'material_zahlungen'>)
  if (error) throw error
}

/** Fixkosten anlegen oder ändern. */
export async function fixkostenSpeichern(id: string | null, p: TablesUpdate<'fixkosten'>): Promise<void> {
  const { error } = id
    ? await db().from('fixkosten').update(p).eq('id', id)
    : await db()
        .from('fixkosten')
        .insert({ quelle: 'crm', ...p } as TablesInsert<'fixkosten'>)
  if (error) throw error
}

/** Erwarteten Eingang anlegen oder ändern. */
export async function eingangSpeichern(id: string | null, p: TablesUpdate<'erwartete_eingaenge'>): Promise<void> {
  const { error } = id
    ? await db().from('erwartete_eingaenge').update(p).eq('id', id)
    : await db()
        .from('erwartete_eingaenge')
        .insert({ quelle: 'crm', geprueft: true, ...p } as TablesInsert<'erwartete_eingaenge'>)
  if (error) throw error
}

const TABELLEN = {
  zahlung: 'kreditor_zahlungen',
  material: 'material_zahlungen',
  fix: 'fixkosten',
  eingang: 'erwartete_eingaenge',
} as const

/** In den Papierkorb (wiederherstellbar). */
export async function inPapierkorb(art: keyof typeof TABELLEN, id: string): Promise<void> {
  const { error } = await db().from(TABELLEN[art]).update({ geloescht_am: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

/** Projekte für Zuordnung und Nachkalkulation (Nummer, Titel, Kunde). */
export async function ladeProjekte(): Promise<
  { id: string; nummer: string; titel: string | null; kunde: string | null }[]
> {
  const { data, error } = await db()
    .from('projekte')
    .select('id, nummer, titel, kontakt:kontakte(vorname, nachname, firma)')
    .is('geloescht_am', null)
    .order('nummer', { ascending: false })
    .limit(2000)
  if (error) throw error
  return data.map((p) => ({
    id: p.id,
    nummer: p.nummer,
    titel: p.titel,
    kunde: p.kontakt.firma || [p.kontakt.vorname, p.kontakt.nachname].filter(Boolean).join(' ') || null,
  }))
}

/** Nachkalkulation eines Projekts (Soll aus Kalkulation, Ist aus Material, Zeiten, Nachträgen, Rechnungen). */
export async function ladeNachkalkulation(projektId: string): Promise<Nachkalkulation> {
  const { data, error } = await db().rpc('nachkalkulation', { p_projekt: projektId })
  if (error) throw error
  return data as unknown as Nachkalkulation
}

/** Ergebnis von public.nachkalkulation. */
export interface Nachkalkulation {
  projekt_id: string
  nummer: string
  soll: {
    verkauf_rappen: number | null
    einkauf_rappen: number | null
    werktage: number | null
    stunden: number | null
  }
  ist: {
    vertrag_rappen: number
    nachtraege_rappen: number
    umsatz_rappen: number
    verrechnet_rappen: number
    material_rappen: number
    material_quelle: string
    stunden: number
    arbeit_rappen: number
    marge_rappen: number
  }
}
