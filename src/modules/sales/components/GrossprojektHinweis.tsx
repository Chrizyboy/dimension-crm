import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useGrossprojektZuLead } from '@/hooks/useGrossprojektVorgang'

/**
 * Hinweis in der Lead-Akte, wenn der Lead zu einem Grossprojekt gehört: Lead und Grossprojekt sind ein Vorgang, der
 * nächste Schritt wird im Grossprojekt geführt. Ohne Grossprojekt zeigt der Baustein nichts.
 */
export function GrossprojektHinweis({ leadId }: { leadId: string | null }) {
  const { t } = useTranslation()
  const gp = useGrossprojektZuLead(leadId).data
  if (!gp) return null
  return (
    <p className="bg-info-soft text-info flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-3 py-2 text-sm">
      <span className="flex min-w-0 items-center gap-2">
        <Building2 className="size-4 shrink-0" aria-hidden="true" />
        {t('verkauf.akte.grossprojekt.text', { nummer: gp.nummer ?? '', name: gp.name })}
      </span>
      <a href={`#/contracting?projekt=${gp.id}`} className="font-semibold underline underline-offset-2">
        {t('verkauf.akte.grossprojekt.oeffnen')}
      </a>
    </p>
  )
}
