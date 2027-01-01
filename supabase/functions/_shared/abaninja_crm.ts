// CRM-Seite von AbaNinja, gemeinsam für die Edge Function «abaninja» und den Zeitplan: Kunde lesen und eine
// gestellte Rechnung als Entwurf an das AbaNinja-Konto ihres Mandats übergeben.

import * as aba from './abaninja.ts'
import { dienst, gemessen } from './datenbank.ts'
import { DienstFehler } from './http.ts'

export interface KontaktZeile extends aba.CrmKunde {
  id: string
  abaninja_id: string | null
  mandant: string
}

/** Kunde mit Adresse vom neuesten Objekt (Kontakte selbst haben keine Adresse). */
export async function kontakt(id: string): Promise<KontaktZeile> {
  const [k] = await dienst.lies<KontaktZeile[]>(
    `kontakte?id=eq.${encodeURIComponent(id)}&geloescht_am=is.null&select=id,art,anrede,vorname,nachname,firma,email,telefon,sprache,kundennummer,abaninja_id,mandant`,
  )
  if (!k) throw new DienstFehler('nicht_gefunden', 404, 'Kontakt')
  // Adresse vom neuesten Objekt des Kunden (Kontakte selbst haben keine Adresse)
  const [o] = await dienst.lies<{ strasse: string | null; plz: string | null; ort: string | null }[]>(
    `objekte?kontakt_id=eq.${k.id}&geloescht_am=is.null&select=strasse,plz,ort&order=erstellt_am.desc&limit=1`,
  )
  return { ...k, ...(o ?? {}) }
}

export async function anreden(): Promise<Record<string, string>> {
  const [z] = await dienst.lies<{ einstellungen: { anreden?: Record<string, string> } }[]>(
    'integrationen?dienst=eq.abaninja&select=einstellungen',
  )
  return z?.einstellungen.anreden ?? {}
}

/**
 * Gestellte Rechnung als Entwurf an AbaNinja, ins Konto ihres Mandats. Ohne UUID (Warteschlange) findet der
 * nächste Abgleich die Rechnung über die Referenz. personId null = Zeitplan.
 */
export async function rechnungUebergeben(id: string, personId: string | null): Promise<string | null> {
  const [r] = await dienst.lies<
    (aba.CrmRechnung & { kontakt_id: string; status: string; abaninja_uuid: string | null; mandant: string })[]
  >(
    `rechnungen?id=eq.${encodeURIComponent(id)}&geloescht_am=is.null&select=nummer,titel,datum,faellig_am,inkl_mwst,mwst_satz,positionen,kontakt_id,status,abaninja_uuid,mandant`,
  )
  if (!r) throw new DienstFehler('nicht_gefunden', 404, 'Rechnung')
  if (r.status === 'entwurf' || r.status === 'storniert' || !r.nummer)
    throw new DienstFehler('nicht_gestellt', 409, 'Erst stellen')
  if (r.abaninja_uuid) throw new DienstFehler('schon_uebergeben', 409, 'Schon in AbaNinja')
  return await aba.imMandat(r.mandant, async () => {
    const k = await kontakt(r.kontakt_id)
    // Halora (1.1.2027): Kunde fehlt im Konto → dort anlegen, damit die Rechnung ohne Handgriff hinübergeht.
    let kundeUuid = k.abaninja_id
    if (!kundeUuid && r.mandant === 'halora') {
      kundeUuid = await aba.kundeAnlegen(aba.kundeFuerAbaninja(k, await anreden()))
      await dienst.aendere(`kontakte?id=eq.${encodeURIComponent(k.id)}`, {
        abaninja_id: kundeUuid,
        abaninja_abgeglichen_am: new Date().toISOString(),
      })
    }
    if (!kundeUuid) throw new DienstFehler('nicht_verknuepft', 409, 'Kunde nicht in AbaNinja')
    const uuid = await gemessen('abaninja', 'rechnung', personId, async () => {
      const kunde = await aba.kundeHolen(kundeUuid)
      if (!kunde.kundennummer) throw new DienstFehler('abaninja_daten', 422, 'Kunde ohne Kundennummer')
      return aba.rechnungAnlegen(aba.rechnungFuerAbaninja(r, kunde.kundennummer))
    })
    await dienst.aendere(`rechnungen?id=eq.${encodeURIComponent(id)}`, {
      abaninja_uuid: uuid,
      abaninja_status: uuid ? 'draft' : 'warteschlange',
      abaninja_abgeglichen_am: new Date().toISOString(),
    })
    return uuid
  })
}
