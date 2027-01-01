import { useQuery } from '@tanstack/react-query'
import { grossprojektZuLead, ladeEinVorgangMandate } from '@/services/grossprojektVorgang'
import { supabase } from '@/services/supabase'
import { useMandat } from '@/stores/mandat'

/** Grossprojekt, zu dem ein Lead gehört (für den Hinweis in der Lead-Akte); `null` = gehört zu keinem. */
export const useGrossprojektZuLead = (leadId: string | null) =>
  useQuery({
    queryKey: ['grossprojekte', 'zuLead', leadId],
    enabled: supabase !== null && leadId !== null,
    queryFn: () => grossprojektZuLead(leadId ?? ''),
    staleTime: 60_000,
  })

/** Läuft im aktiven Mandat ein eigener Fund als ein Vorgang im Grossprojekt (Entscheid 0073)? */
export function useEinVorgang(): boolean {
  const mandat = useMandat((z) => z.aktiv)
  const mandate = useQuery({
    queryKey: ['grossprojekte', 'einVorgang'],
    enabled: supabase !== null,
    queryFn: ladeEinVorgangMandate,
    staleTime: 10 * 60_000,
  })
  return (mandate.data ?? []).includes(mandat)
}
