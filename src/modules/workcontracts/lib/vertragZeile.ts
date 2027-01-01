import type { Database, Json } from '@/types/datenbank'
import {
  WERKVERTRAG_STATUS,
  type Anzahlung,
  type Tranche,
  type VertragAngaben,
  type Werkvertrag,
  type WerkvertragEinstellung,
  type WerkvertragStatus,
} from '../types'

// Zeile der Datenbank → Werkvertrag der App, ohne jede Verbindung zur Datenbank. So liest auch der Server des
// Kundenportals einen Vertrag genau gleich wie die App (er erzeugt daraus dasselbe PDF).

type Zeile = Database['public']['Views']['werkvertraege_liste']['Row']

/** Kürzel des Standorts, nur die bekannten. */
export function standortVon(s: string | null): 'muri' | 'bulle' | null {
  return s === 'muri' || s === 'bulle' ? s : null
}

function tranchenAus(roh: Json | null): Tranche[] {
  if (!Array.isArray(roh)) return []
  return roh.flatMap((x) => {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return []
    const r = x as Record<string, unknown>
    return [
      {
        bezeichnung: typeof r.bezeichnung === 'string' ? r.bezeichnung : '',
        betragRappen: Number(r.betrag_rappen ?? 0),
        faelligAm: typeof r.faellig_am === 'string' ? r.faellig_am : null,
        bezahltAm: typeof r.bezahlt_am === 'string' ? r.bezahlt_am : null,
      },
    ]
  })
}

/** Zeile der Ansicht in die App-Form. */
export function vertragAusZeile(z: Zeile): Werkvertrag {
  const status = (WERKVERTRAG_STATUS as readonly string[]).includes(z.status ?? '')
    ? (z.status as WerkvertragStatus)
    : 'entwurf'
  return {
    id: z.id ?? '',
    nummer: z.nummer ?? '',
    status,
    sprache: z.sprache === 'fr' ? 'fr' : 'de',
    version: z.version ?? 1,
    betragRappen: z.betrag_rappen,
    erstelltDatum: z.erstellt_datum,
    versendetAm: z.versendet_am,
    unterschriebenAm: z.unterschrieben_am,
    notiz: z.notiz,
    offerteId: z.offerte_id,
    projektId: z.projekt_id,
    kontaktId: z.kontakt_id ?? '',
    name: z.name ?? '–',
    kundennummer: z.kundennummer ?? 0,
    anrede: z.anrede,
    vorname: z.vorname,
    nachname: z.nachname,
    kontaktFirma: z.kontakt_firma,
    email: z.email,
    telefon: z.telefon,
    kontaktAdresse: { strasse: z.kontakt_strasse, plz: z.kontakt_plz, ort: z.kontakt_ort },
    objekt: { strasse: z.objekt_strasse, plz: z.objekt_plz, ort: z.objekt_ort },
    firma: {
      name: z.firma_name,
      strasse: z.firma_strasse,
      plz: z.firma_plz,
      ort: z.firma_ort,
      mwstNr: z.firma_mwst_nr,
      telefon: z.firma_telefon,
      email: z.firma_email,
    },
    offerteNummer: z.offerte_nummer,
    angebotAm: z.angebot_am,
    titel: z.titel,
    kwp: z.leistung_kwp,
    anzahlModule: z.anzahl_module,
    wechselrichter: z.wechselrichter,
    batterie: z.batterie,
    baubeginn: z.baubeginn,
    kondition: z.zahlungskonditionen,
    standort: standortVon(z.standort),
    zahlungsplan: tranchenAus(z.zahlungsplan),
    suchtext: z.suchtext ?? '',
    angaben: angabenAus(z.angaben),
    anzahlung: anzahlungAus(z.anzahlung),
  }
}

function objekt(roh: Json | null): Record<string, unknown> | null {
  return roh && typeof roh === 'object' && !Array.isArray(roh) ? roh : null
}

/** Angaben des Vertrags aus der Datenbank (jsonb), nur bekannte Felder. */
export function angabenAus(roh: Json | null): VertragAngaben {
  const a = objekt(roh) ?? {}
  const text = (k: string) => (typeof a[k] === 'string' ? a[k] : undefined)
  const o = objekt((a.optionen ?? null) as Json)
  const z = objekt((a.zahlung ?? null) as Json)
  const r: VertragAngaben = {}
  for (const k of ['gegenstand', 'material', 'beginn', 'fertig', 'ansprechperson'] as const) {
    const t = text(k)
    if (t) r[k] = t
  }
  if (o) {
    r.optionen = {
      monitoring: o.monitoring === true,
      wartung: o.wartung === true,
      ...(typeof o.divers === 'string' ? { divers: o.divers } : {}),
    }
  }
  if (a.art === 'werkvertrag' || a.art === 'auftragsbestaetigung') r.art = a.art
  const bemerkungen = text('bemerkungen')
  if (bemerkungen) r.bemerkungen = bemerkungen
  const liste = (k: string) =>
    Array.isArray(a[k]) ? (a[k] as unknown[]).filter((x): x is string => typeof x === 'string' && !!x.trim()) : []
  if (liste('ziele').length) r.ziele = liste('ziele')
  if (liste('gewaehlt').length) r.gewaehlt = liste('gewaehlt')
  if (z && typeof z.kondition === 'string') {
    r.zahlung = {
      kondition: z.kondition,
      ...(typeof z.anzahlung_rappen === 'number' ? { anzahlung_rappen: z.anzahlung_rappen } : {}),
      ...(Array.isArray(z.raten)
        ? {
            raten: z.raten.flatMap((x) => {
              const r = objekt(x as Json)
              return r && typeof r.text === 'string' && typeof r.prozent === 'number'
                ? [{ text: r.text, prozent: r.prozent }]
                : []
            }),
          }
        : {}),
    }
  }
  return r
}

function anzahlungAus(roh: Json | null): Anzahlung | null {
  const a = objekt(roh)
  if (!a) return null
  const s = (k: string) => (typeof a[k] === 'string' ? a[k] : null)
  return {
    betragRappen: Number(a.betrag_rappen ?? 0),
    rechnungNr: s('rechnung_nr'),
    rechnungId: s('rechnung_id'),
    rechnungStatus: s('rechnung_status'),
    bezahltAm: s('bezahlt_am'),
    abaninja: a.abaninja === true,
  }
}

/** Standard der Einstellung «werkvertrag», bevor die Angaben der Firma und des Mandats dazukommen. */
export const EINSTELLUNG_STANDARD: WerkvertragEinstellung = {
  unterzeichner: 'Chris Rosenberg',
  ansprechperson: '',
  telefon_de: null,
  telefon_fr: null,
  email: null,
  adresse: '',
  // Chris 1.1.2027: automatisch 50/30/20, 70/30 zur Auswahl, sonst eigene Raten (bis 4).
  kondition_pv: 'normal',
  kondition_batterie: 'normal',
  konditionen: ['normal', '70_30', 'eigene'],
  max_raten: 4,
}
