import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import { useMandat } from '@/stores/mandat'
import { ladeGrossprojekte, ladePersonen, ladeRegeln, ladeSucheStand, ladeVerlauf } from '../services/grossprojekte'

const mitDb = supabase !== null

/** Alle Grossprojekte (die Reiter filtern in der App, damit die Zahlen auf den Reitern stimmen). */
export const useGrossprojekte = (aktiv = true) =>
  useQuery({ queryKey: ['grossprojekte', 'liste'], enabled: mitDb && aktiv, queryFn: ladeGrossprojekte })

/** Verlauf eines Grossprojekts. */
export const useVerlauf = (id: string) =>
  useQuery({ queryKey: ['grossprojekte', 'verlauf', id], enabled: mitDb, queryFn: () => ladeVerlauf(id) })

/** Annahmen und Schwellen (selten geändert). */
export const useRegeln = () =>
  useQuery({ queryKey: ['grossprojekte', 'regeln'], enabled: mitDb, queryFn: ladeRegeln, staleTime: 10 * 60_000 })

/** Stand der Dachsuche. */
export const useSucheStand = () =>
  useQuery({ queryKey: ['grossprojekte', 'suche'], enabled: mitDb, queryFn: ladeSucheStand })

/** Aktive Personen (für «verantwortlich»). */
export const usePersonen = () =>
  useQuery({ queryKey: ['grossprojekte', 'personen'], enabled: mitDb, queryFn: ladePersonen, staleTime: 10 * 60_000 })

/** Nach einer Änderung alles im Bereich neu laden. */
export function useNeuLaden() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['grossprojekte'] })
}

/**
 * Gilt im aktiven Mandat der Ablauf «kein Fall bleibt liegen» (Entscheid 0073)? Die Datenbank entscheidet nach
 * derselben Einstellung; die Oberfläche zeigt damit nur die passenden Hinweise und Sperren.
 */
export function useAutomatik(): boolean {
  const mandat = useMandat((z) => z.aktiv)
  return (useRegeln().data?.pipeline?.automatik?.mandate ?? []).includes(mandat)
}

/**
 * Darf die angemeldete Person Treffer übernehmen (Administration, `bewilligen` oder Vertretung)? Gleiche Regel wie
 * `intern.gp_darf_bewilligen`; die Datenbank prüft selbst, die Oberfläche blendet nur Knöpfe aus.
 */
export function useDarfUebernehmen(): boolean {
  const ich = useAnmeldung((z) => z.ich)
  const regeln = useRegeln().data
  return (
    hatRecht(ich, 'admin') ||
    [...(regeln?.bewilligen ?? []), ...(regeln?.bewilligen_vertretung ?? [])].includes(ich?.kuerzel ?? '')
  )
}
