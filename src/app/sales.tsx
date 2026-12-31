import { createFileRoute } from '@tanstack/react-router'
import { Suspense, useEffect } from 'react'
import { KeinZugriff } from '@/layouts/KeinZugriff'
import { useLetzteAnsicht } from '@/hooks/useLetzteAnsicht'
import { darfModul } from '@/lib/rechte'
import { meta, SICHTBARE_ANSICHTEN, Verkauf, type VerkaufAnsicht } from '@/modules/sales'
import { useAnmeldung } from '@/stores/anmeldung'

interface VerkaufSuche {
  ansicht?: VerkaufAnsicht
  lead?: string
  neu?: boolean
  /** Lead aus einer Mail im Posteingang anlegen. */
  ausMail?: string
  /** Vor-Ort-Modus fürs Tablet (Kachel «Vor Ort» unter Apps). */
  vorort?: boolean
}

// Nur sichtbare Ansichten; eine alte Adresse (z. B. ?ansicht=pipeline) öffnet die zuletzt benutzte.
const ANSICHTEN = new Set<string>(SICHTBARE_ANSICHTEN)

/**
 * Leads wie im alten CRM: Leads, Route, Kalender, Monatsbericht.
 * Ansicht und offener Lead stehen in der Adresse (#/sales?ansicht=liste&lead=…), «neu» öffnet das Formular,
 * «ausMail» liest eine Mail aus dem Posteingang mit der KI und legt daraus den Lead an.
 */
export const Route = createFileRoute('/sales')({
  validateSearch: (s: Record<string, unknown>): VerkaufSuche => ({
    ...(typeof s.ansicht === 'string' && ANSICHTEN.has(s.ansicht) ? { ansicht: s.ansicht as VerkaufAnsicht } : {}),
    ...(typeof s.lead === 'string' && s.lead ? { lead: s.lead } : {}),
    ...(s.neu === true || s.neu === 'true' || s.neu === 1 ? { neu: true } : {}),
    ...(typeof s.ausMail === 'string' && s.ausMail ? { ausMail: s.ausMail } : {}),
    ...(s.vorort === true || s.vorort === 'true' || s.vorort === 1 || s.vorort === '1' ? { vorort: true } : {}),
  }),
  component: function VerkaufSeite() {
    const { ansicht, lead, neu, ausMail, vorort } = Route.useSearch()
    const navigate = Route.useNavigate()
    const ich = useAnmeldung((z) => z.ich)
    // Ohne Ansicht in der Adresse: die zuletzt benutzte, beim ersten Mal die Liste wie in V234 (19.11.2026).
    const [letzte, merke] = useLetzteAnsicht<VerkaufAnsicht>('sales', 'liste', SICHTBARE_ANSICHTEN)
    useEffect(() => {
      if (ansicht && ansicht !== letzte) merke(ansicht)
    }, [ansicht, letzte, merke])
    if (!darfModul(meta, ich)) return <KeinZugriff />
    const ziel = ansicht ?? letzte
    return (
      <Suspense>
        <Verkauf
          ansicht={ziel}
          leadId={lead ?? null}
          neu={neu ?? false}
          ausMail={ausMail ?? null}
          vorOrt={vorort ?? false}
          onAdresse={(a) => {
            // Wer eine andere Ansicht oder einen anderen Lead öffnet, verlässt den Vor-Ort-Modus.
            const n = {
              ansicht: ziel,
              lead: lead ?? null,
              neu: false,
              ausMail: null as string | null,
              vorOrt: false,
              ...a,
            }
            void navigate({
              search: {
                ansicht: n.ansicht,
                ...(n.lead ? { lead: n.lead } : {}),
                ...(n.neu ? { neu: true } : {}),
                ...(n.ausMail ? { ausMail: n.ausMail } : {}),
                ...(n.vorOrt ? { vorort: true } : {}),
              },
            })
          }}
        />
      </Suspense>
    )
  },
})
