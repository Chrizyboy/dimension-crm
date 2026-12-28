import { useQuery } from '@tanstack/react-query'
import { medienAdressen } from '../services/medien'

/** Adressen und Art der Fotos und Videos; die Links gelten 5 Minuten, darum gleich lange im Speicher. */
export function useMedien(ids: readonly string[]) {
  return useQuery({
    queryKey: ['marketing', 'medien', [...ids].sort()],
    queryFn: () => medienAdressen(ids),
    enabled: ids.length > 0,
    staleTime: 4 * 60_000,
  })
}
