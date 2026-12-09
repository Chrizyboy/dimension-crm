import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'

/** Wo die Kette gerade geöffnet ist. */
export type KettenArt = 'lead' | 'offerte' | 'werkvertrag' | 'projekt' | 'rechnung' | 'service' | 'wartung'

/** Ein Datensatz in der Kette eines Auftrags. */
export interface KettenEintrag {
  id: string
  nummer: string | null
}

/**
 * Alles, was zu einem Auftrag gehört, vom Lead bis zum Service-Fall. Leer, was es (noch) nicht gibt oder die
 * Person nicht sehen darf (RLS); die Kette zeigt dann nur den Rest.
 */
export interface Auftragskette {
  kundeId: string | null
  kunde: string | null
  lead: KettenEintrag | null
  offerte: KettenEintrag | null
  werkvertrag: KettenEintrag | null
  projekt: KettenEintrag | null
  rechnungen: KettenEintrag[]
  service: KettenEintrag[]
  /** Wartungsverträge der Anlage (nach der Inbetriebnahme, Chris 9.12.2026: «alles verknüpft»). */
  wartung: KettenEintrag[]
}

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

interface Anker {
  leadId: string | null
  offerteId: string | null
  projektId: string | null
  werkvertragId: string | null
  kundeId: string | null
}

/** Findet von einem beliebigen Glied aus Lead, Offerte, Projekt und Werkvertrag (je ein Schritt über die Fremdschlüssel). */
async function ankerVon(art: KettenArt, id: string): Promise<Anker> {
  const a: Anker = { leadId: null, offerteId: null, projektId: null, werkvertragId: null, kundeId: null }
  if (art === 'lead') a.leadId = id
  if (art === 'offerte') a.offerteId = id
  if (art === 'projekt') a.projektId = id
  if (art === 'werkvertrag') {
    const { data } = await db()
      .from('werkvertraege')
      .select('offerte_id, projekt_id, kontakt_id')
      .eq('id', id)
      .maybeSingle()
    a.werkvertragId = id
    a.offerteId = data?.offerte_id ?? null
    a.projektId = data?.projekt_id ?? null
    a.kundeId = data?.kontakt_id ?? null
  }
  if (art === 'rechnung' || art === 'service' || art === 'wartung') {
    const tabelle = art === 'rechnung' ? 'rechnungen' : art === 'service' ? 'service_faelle' : 'wartungsvertraege'
    const { data } = await db().from(tabelle).select('projekt_id, kontakt_id').eq('id', id).maybeSingle()
    a.projektId = data?.projekt_id ?? null
    a.kundeId = data?.kontakt_id ?? null
  }
  if (a.projektId) {
    const { data } = await db()
      .from('projekte')
      .select('offerte_id, verkaufschance_id, kontakt_id')
      .eq('id', a.projektId)
      .maybeSingle()
    a.offerteId ??= data?.offerte_id ?? null
    a.leadId ??= data?.verkaufschance_id ?? null
    a.kundeId ??= data?.kontakt_id ?? null
  }
  if (a.leadId && !a.offerteId) {
    const { data } = await db()
      .from('offerten')
      .select('id')
      .eq('verkaufschance_id', a.leadId)
      .is('geloescht_am', null)
      .order('erstellt_am', { ascending: false })
      .limit(1)
    a.offerteId = data?.[0]?.id ?? null
  }
  return a
}

/** Lädt die ganze Kette zu einem Datensatz. */
export async function ladeAuftragskette(art: KettenArt, id: string): Promise<Auftragskette> {
  const a = await ankerVon(art, id)
  const k = db()
  const offerte = a.offerteId
    ? (await k.from('offerten').select('id, nummer, verkaufschance_id, kontakt_id').eq('id', a.offerteId).maybeSingle())
        .data
    : null
  a.leadId ??= offerte?.verkaufschance_id ?? null
  a.kundeId ??= offerte?.kontakt_id ?? null
  const projekt = a.projektId
    ? (await k.from('projekte').select('id, nummer, kontakt_id').eq('id', a.projektId).maybeSingle()).data
    : a.offerteId
      ? (
          await k
            .from('projekte')
            .select('id, nummer, kontakt_id')
            .eq('offerte_id', a.offerteId)
            .is('geloescht_am', null)
            .limit(1)
        ).data?.[0]
      : null
  a.kundeId ??= projekt?.kontakt_id ?? null
  const [lead, werkvertrag, rechnungen, service, wartung] = await Promise.all([
    a.leadId ? k.from('verkaufschancen').select('id, nummer, kontakt_id').eq('id', a.leadId).maybeSingle() : null,
    a.werkvertragId
      ? k.from('werkvertraege').select('id, nummer').eq('id', a.werkvertragId).maybeSingle()
      : a.offerteId || projekt
        ? k
            .from('werkvertraege')
            .select('id, nummer')
            .or(
              [a.offerteId ? `offerte_id.eq.${a.offerteId}` : '', projekt ? `projekt_id.eq.${projekt.id}` : '']
                .filter(Boolean)
                .join(','),
            )
            .is('geloescht_am', null)
            .neq('status', 'storniert')
            .order('erstellt_am', { ascending: false })
            .limit(1)
            .maybeSingle()
        : null,
    projekt
      ? k
          .from('rechnungen')
          .select('id, nummer')
          .eq('projekt_id', projekt.id)
          .is('geloescht_am', null)
          .neq('status', 'storniert')
          .order('erstellt_am')
      : null,
    projekt
      ? k
          .from('service_faelle')
          .select('id, nummer')
          .eq('projekt_id', projekt.id)
          .is('geloescht_am', null)
          .order('erstellt_am', { ascending: false })
      : null,
    projekt
      ? k
          .from('wartungsvertraege')
          .select('id, nummer')
          .eq('projekt_id', projekt.id)
          .is('geloescht_am', null)
          .order('erstellt_am', { ascending: false })
      : art === 'wartung'
        ? k.from('wartungsvertraege').select('id, nummer').eq('id', id)
        : null,
  ])
  const kundeId = a.kundeId ?? lead?.data?.kontakt_id ?? null
  const kontakt = kundeId
    ? (await k.from('kontakte').select('vorname, nachname, firma').eq('id', kundeId).maybeSingle()).data
    : null
  const name = kontakt ? kontakt.firma || [kontakt.vorname, kontakt.nachname].filter(Boolean).join(' ') || null : null
  const eintrag = (x: { id: string; nummer: string | null } | null | undefined): KettenEintrag | null =>
    x ? { id: x.id, nummer: x.nummer } : null
  return {
    kundeId,
    kunde: name,
    lead: eintrag(lead?.data),
    offerte: eintrag(offerte),
    werkvertrag: eintrag(werkvertrag?.data),
    projekt: eintrag(projekt),
    rechnungen: (rechnungen?.data ?? []).map((r) => ({ id: r.id, nummer: r.nummer })),
    service: (service?.data ?? []).map((s) => ({ id: s.id, nummer: s.nummer })),
    wartung: (wartung?.data ?? []).map((w) => ({ id: w.id, nummer: w.nummer })),
  }
}

/** Kette eines Auftrags für die Kopfzeile der Akten (Lead, Offerte, Werkvertrag, Projekt, Rechnung, Service-Fall). */
export function useAuftragskette(art: KettenArt, id: string | null | undefined) {
  return useQuery({
    queryKey: ['auftragskette', art, id],
    queryFn: () => ladeAuftragskette(art, id ?? ''),
    enabled: !!id,
    staleTime: 30_000,
  })
}
