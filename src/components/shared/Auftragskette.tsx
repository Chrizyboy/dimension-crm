import { ChevronRight } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSichtbareModule } from '@/hooks/useSichtbareModule'
import { cn } from '@/lib/utils'
import { type KettenArt, type KettenEintrag, useAuftragskette } from '@/services/auftragskette'

interface Glied {
  schluessel: string
  art: KettenArt | 'kunde'
  text: string
  nummer?: string | null
  href?: string
  aktuell?: boolean
  /** Schritt, den es noch nicht gibt: blass, ohne Link. */
  spaeter?: boolean
}

const MODUL: Record<Glied['art'], string> = {
  kunde: 'customers',
  lead: 'sales',
  offerte: 'quotes',
  werkvertrag: 'workcontracts',
  projekt: 'projects',
  rechnung: 'invoices',
  service: 'aftersales',
  wartung: 'contracts',
}

const ADRESSE: Record<Glied['art'], (id: string) => string> = {
  kunde: (id) => `#/customers?kunde=${id}`,
  lead: (id) => `#/sales?lead=${id}`,
  offerte: (id) => `#/quotes?offerte=${id}`,
  werkvertrag: (id) => `#/workcontracts?vertrag=${id}`,
  projekt: (id) => `#/projects?projekt=${id}`,
  rechnung: (id) => `#/invoices?rechnung=${id}`,
  service: (id) => `#/aftersales?fall=${id}`,
  wartung: (id) => `#/contracts?vertrag=${id}`,
}

/**
 * Eine Zeile oben in jeder Akte des Auftrags: Kunde › Lead › Offerte › Werkvertrag › Projekt › Rechnung › Service ›
 * Wartungsvertrag.
 * Jeder Teil öffnet seine Akte mit einem Klick, der offene ist hervorgehoben, noch fehlende Schritte stehen blass
 * dahinter (Chris 2.12.2026: «das ganze Programm muss in sich verknüpft sein»). Bereiche, die die Person nicht
 * sieht, erscheinen ohne Link. Ohne Nachbarn (nur der offene Datensatz) zeigt sie nichts.
 */
export function Auftragskette({
  art,
  id,
  className,
}: {
  art: KettenArt
  id: string | null | undefined
  className?: string
}) {
  const { t } = useTranslation()
  const sichtbar = new Set(useSichtbareModule().map((m) => m.id))
  const k = useAuftragskette(art, id).data
  if (!k || !id) return null

  const haupt: { art: KettenArt; eintraege: KettenEintrag[] }[] = [
    { art: 'lead', eintraege: k.lead ? [k.lead] : [] },
    { art: 'offerte', eintraege: k.offerte ? [k.offerte] : [] },
    { art: 'werkvertrag', eintraege: k.werkvertrag ? [k.werkvertrag] : [] },
    { art: 'projekt', eintraege: k.projekt ? [k.projekt] : [] },
    { art: 'rechnung', eintraege: k.rechnungen },
    { art: 'service', eintraege: k.service },
    { art: 'wartung', eintraege: k.wartung },
  ]
  // Der offene Datensatz gehört immer dazu, auch wenn die Abfrage ihn (z. B. ohne Recht) nicht liefert.
  const offen = haupt.find((h) => h.art === art)
  if (offen && !offen.eintraege.some((e) => e.id === id)) offen.eintraege = [{ id, nummer: null }, ...offen.eintraege]

  const erster = haupt.findIndex((h) => h.eintraege.length > 0)
  const glieder: Glied[] = []
  if (k.kundeId)
    glieder.push({
      schluessel: 'kunde',
      art: 'kunde',
      text: k.kunde ?? t('kette.kunde'),
      href: ADRESSE.kunde(k.kundeId),
    })
  haupt.forEach((h, i) => {
    if (i < erster) return
    if (h.eintraege.length === 0) {
      // Service und Wartung sind keine Pflichtschritte; fehlende Schritte zeigen, wie weit der Auftrag ist.
      if (h.art !== 'service' && h.art !== 'wartung')
        glieder.push({ schluessel: h.art, art: h.art, text: t(`kette.${h.art}`), spaeter: true })
      return
    }
    // Viele Rechnungen oder Fälle: die ersten drei mit Nummer, der Rest über die Akte.
    for (const e of h.eintraege.slice(0, 3)) {
      glieder.push({
        schluessel: `${h.art}-${e.id}`,
        art: h.art,
        text: t(`kette.${h.art}`),
        nummer: e.nummer,
        href: ADRESSE[h.art](e.id),
        aktuell: h.art === art && e.id === id,
      })
    }
  })
  if (glieder.filter((g) => !g.spaeter && !g.aktuell).length === 0) return null

  return (
    <nav aria-label={t('kette.titel')} className={cn('flex flex-wrap items-center gap-x-1 gap-y-1 text-xs', className)}>
      {glieder.map((g, i) => (
        <Fragment key={g.schluessel}>
          {i > 0 && <ChevronRight className="text-muted-foreground size-3 shrink-0" aria-hidden="true" />}
          <GliedAnzeige g={g} link={!!g.href && !g.aktuell && sichtbar.has(MODUL[g.art])} />
        </Fragment>
      ))}
    </nav>
  )
}

function GliedAnzeige({ g, link }: { g: Glied; link: boolean }) {
  const inhalt: ReactNode = (
    <>
      {g.art !== 'kunde' && <span className={cn(!g.spaeter && 'text-muted-foreground')}>{g.text}</span>}
      {g.art === 'kunde' ? (
        <span className="font-medium">{g.text}</span>
      ) : (
        g.nummer && <span className="font-mono">{g.nummer}</span>
      )}
    </>
  )
  const basis = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5'
  if (g.aktuell)
    return (
      <span aria-current="page" className={cn(basis, 'bg-accent-soft text-accent-ink font-medium')}>
        {inhalt}
      </span>
    )
  if (g.spaeter) return <span className={cn(basis, 'text-muted-foreground/70 border border-dashed')}>{inhalt}</span>
  if (!link) return <span className={cn(basis, 'bg-surface-2')}>{inhalt}</span>
  return (
    <a href={g.href} className={cn(basis, 'bg-surface-2 hover:bg-accent-soft hover:text-accent-ink transition-colors')}>
      {inhalt}
    </a>
  )
}
