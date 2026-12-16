import { useIstAdmin } from '@/hooks/useIstAdmin'
import type { MandatEintrag } from '@/services/mandate'
import { useMandat } from '@/stores/mandat'

/**
 * Das andere Mandat, in das die angemeldete Person eine Akte verschieben darf: nur Administration, die in beiden
 * Mandaten arbeitet (Entscheid 0068). Ohne Recht `undefined`, dann zeigt die Akte keinen Knopf.
 */
export function useMandatZiel(): MandatEintrag | undefined {
  const admin = useIstAdmin()
  const ziel = useMandat((z) => z.mandate.find((m) => m.schluessel !== z.aktiv))
  return admin ? ziel : undefined
}
