// Edge Function «abaninja»: Kunde in AbaNinja suchen, verknüpfen, anlegen, aktualisieren, trennen und
// Rechnungen lesen (V139–V145). Phase 10: gestellte Rechnung als Entwurf übergeben und Abgleich lesen.
// Rechnungen nur mit Recht «finanzen». Versendet wird in AbaNinja nichts; das macht die Buchhaltung dort.

import * as aba from '../_shared/abaninja.ts'
import { dienst, gemessen, type Ich } from '../_shared/datenbank.ts'
import { starte, textFeld } from '../_shared/funktion.ts'
import { DienstFehler } from '../_shared/http.ts'
import { anreden, kontakt, rechnungUebergeben } from '../_shared/abaninja_crm.ts'

/** Aktives Mandat der Person (Suchen und Abgleich gehen an das AbaNinja-Konto dieses Mandats). */
async function meinMandat(ich: Ich): Promise<string> {
  const [p] = await dienst.lies<{ mandant_aktiv: string | null }[]>(
    `personen?id=eq.${encodeURIComponent(ich.id)}&select=mandant_aktiv`,
  )
  return p?.mandant_aktiv || 'dimension'
}

const verknuepfe = (id: string, uuid: string | null) =>
  dienst.aendere(`kontakte?id=eq.${encodeURIComponent(id)}`, {
    abaninja_id: uuid,
    abaninja_abgeglichen_am: uuid ? new Date().toISOString() : null,
  })

starte({
  suchen: {
    recht: 'basis',
    f: async (e, ich) => ({
      kunden: await aba.imMandat(await meinMandat(ich), () =>
        gemessen('abaninja', 'suchen', ich.id, () => aba.kundenSuchen(textFeld(e, 'begriff'))),
      ),
    }),
  },
  verknuepfen: {
    recht: 'basis',
    f: async (e, ich) => {
      const k = await kontakt(textFeld(e, 'kontakt_id'))
      const kunde = await aba.imMandat(k.mandant, () =>
        gemessen('abaninja', 'lesen', ich.id, () => aba.kundeHolen(textFeld(e, 'uuid'))),
      )
      await verknuepfe(k.id, kunde.uuid)
      return { kunde }
    },
  },
  anlegen: {
    recht: 'basis',
    f: async (e, ich) => {
      const k = await kontakt(textFeld(e, 'kontakt_id'))
      if (k.abaninja_id) throw new DienstFehler('schon_verknuepft', 409, 'Schon verknüpft')
      const uuid = await aba.imMandat(k.mandant, () =>
        gemessen('abaninja', 'anlegen', ich.id, async () =>
          aba.kundeAnlegen(aba.kundeFuerAbaninja(k, await anreden())),
        ),
      )
      await verknuepfe(k.id, uuid)
      return { uuid }
    },
  },
  aktualisieren: {
    recht: 'basis',
    f: async (e, ich) => {
      const k = await kontakt(textFeld(e, 'kontakt_id'))
      if (!k.abaninja_id) throw new DienstFehler('nicht_verknuepft', 409, 'Nicht verknüpft')
      await aba.imMandat(k.mandant, () =>
        gemessen('abaninja', 'aktualisieren', ich.id, async () =>
          aba.kundeAktualisieren(k.abaninja_id!, aba.kundeFuerAbaninja(k, await anreden())),
        ),
      )
      await verknuepfe(k.id, k.abaninja_id)
      return {}
    },
  },
  trennen: {
    recht: 'basis',
    f: async (e) => {
      await verknuepfe(textFeld(e, 'kontakt_id'), null)
      return {}
    },
  },
  kunde: {
    recht: 'basis',
    f: async (e, ich) => {
      const k = await kontakt(textFeld(e, 'kontakt_id'))
      if (!k.abaninja_id) return { kunde: null }
      return {
        kunde: await aba.imMandat(k.mandant, () =>
          gemessen('abaninja', 'lesen', ich.id, () => aba.kundeHolen(k.abaninja_id!)),
        ),
      }
    },
  },
  rechnung_uebergeben: {
    recht: 'finanzen',
    f: async (e, ich) => ({ uuid: await rechnungUebergeben(textFeld(e, 'rechnung_id'), ich.id) }),
  },
  // Liest Rechnungen und Lieferantenrechnungen; die App wendet sie mit dem eigenen Login an
  // (abaninja_abgleich_anwenden), damit die Rechte der Person gelten.
  abgleich: {
    recht: 'finanzen',
    f: async (e, ich) => {
      const seit = typeof e.seit === 'string' && e.seit ? e.seit : undefined
      return await aba.imMandat(await meinMandat(ich), () =>
        gemessen('abaninja', 'abgleich', ich.id, () => aba.abgleichDaten(seit)),
      )
    },
  },
  rechnungen: {
    recht: 'finanzen',
    f: async (e, ich) => {
      const k = await kontakt(textFeld(e, 'kontakt_id'))
      if (!k.abaninja_id) return { rechnungen: [] }
      return {
        rechnungen: await aba.imMandat(k.mandant, () =>
          gemessen('abaninja', 'rechnungen', ich.id, () => aba.rechnungen(k.abaninja_id!)),
        ),
      }
    },
  },
})
