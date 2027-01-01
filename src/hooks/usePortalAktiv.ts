import { useQuery } from '@tanstack/react-query'
import { ladePortalAktiv } from '@/services/portalFassungen'
import { useMandat } from '@/stores/mandat'

/**
 * Ist das Kundenportal im aktiven Mandat eingeschaltet? Solange nicht, zeigen die Akten keinen Portal-Abschnitt
 * (Entscheid 0074: das Portal bleibt aus, bis Chris es einschaltet).
 */
export function usePortalAktiv(): boolean {
  const mandant = useMandat((z) => z.aktiv)
  const an = useQuery({
    queryKey: ['portal', 'aktiv', mandant],
    queryFn: ladePortalAktiv,
    staleTime: 5 * 60_000,
  })
  return an.data === true
}
