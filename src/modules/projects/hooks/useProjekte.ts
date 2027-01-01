import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import * as pl from '../services/planung'
import * as s from '../services/projekte'
import * as le from '../services/leitstand'
import * as su from '../services/subunternehmer'
import * as ub from '../services/uebernahme'
import type { ProjektStatus } from '../types'

const an = Boolean(supabase)

/** Projekte in den gewählten Status. */
export const useProjekte = (status: ProjektStatus[]) =>
  useQuery({ queryKey: ['projekte', 'liste', status], enabled: an, queryFn: () => s.ladeProjekte(status) })

/** Ein Projekt mit Fahrplan. */
export function useProjekt(id: string | null) {
  const aktiv = an && Boolean(id)
  const p = id ?? ''
  return {
    projekt: useQuery({ queryKey: ['projekte', 'projekt', id], enabled: aktiv, queryFn: () => s.ladeProjekt(p) }),
    fahrplan: useQuery({ queryKey: ['projekte', 'fahrplan', id], enabled: aktiv, queryFn: () => s.ladeFahrplan(p) }),
  }
}

/** Bewilligungs-Schritte aller Projekte. */
export const useBewilligungen = () =>
  useQuery({ queryKey: ['projekte', 'bewilligungen'], enabled: an, queryFn: s.ladeBewilligungen })

/** Einsätze im Zeitraum. */
export const useEinsaetze = (von: string, bis: string) =>
  useQuery({ queryKey: ['projekte', 'einsaetze', von, bis], enabled: an, queryFn: () => pl.ladeEinsaetze(von, bis) })

/** Service-Termine im Zeitraum. */
export const useServiceTermine = (von: string, bis: string) =>
  useQuery({
    queryKey: ['projekte', 'service', von, bis],
    enabled: an,
    queryFn: () => pl.ladeServiceTermine(von, bis),
  })

/** Einsätze eines Projekts. */
export const useProjektEinsaetze = (id: string) =>
  useQuery({
    queryKey: ['projekte', 'einsaetze', 'projekt', id],
    enabled: an,
    queryFn: () => pl.ladeProjektEinsaetze(id),
  })

/** Abwesenheiten im Zeitraum. */
export const useAbwesenheiten = (von: string, bis: string) =>
  useQuery({
    queryKey: ['projekte', 'abwesenheiten', von, bis],
    enabled: an,
    queryFn: () => pl.ladeAbwesenheiten(von, bis),
  })

/** Aktive Personen (ändern sich selten). */
export const usePersonen = () =>
  useQuery({ queryKey: ['projekte', 'personen'], enabled: an, queryFn: pl.ladePersonen, staleTime: 10 * 60_000 })

/** Mitarbeitende, für die ich als direkte Vorgesetzte Abwesenheiten erfassen darf. */
export const useMeineMitarbeitenden = () =>
  useQuery({
    queryKey: ['projekte', 'mitarbeitende'],
    enabled: an,
    queryFn: pl.ladeMeineMitarbeitenden,
    staleTime: 10 * 60_000,
  })

/** Lieferfrist aus den Einstellungen Einkauf (für den Material-Blocker). */
export const useLieferfrist = () =>
  useQuery({ queryKey: ['projekte', 'lieferfrist'], enabled: an, queryFn: s.ladeLieferfrist, staleTime: 30 * 60_000 })

/** Standorte Muri und Bulle. */
export const useStandorte = () =>
  useQuery({ queryKey: ['projekte', 'standorte'], enabled: an, queryFn: s.ladeStandorte, staleTime: 30 * 60_000 })

/** Feiertage am Standort des Projekts (leer, solange sie laden): Bautermin und Einsätze nie an Neujahr. */
export function useFeiertage(projektId: string) {
  const heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
  return useQuery({
    queryKey: ['projekte', 'feiertage', projektId, heute.slice(0, 4)],
    enabled: an && Boolean(projektId),
    queryFn: () => s.ladeFeiertage(projektId, `${heute.slice(0, 4)}-01-01`),
    staleTime: 60 * 60_000,
    // Fehlt die Funktion (Cloud noch ohne Update), ohne Warten weiter wie bisher: dann nur Wochenenden.
    retry: false,
  })
}

/** Ablauf-Vorlagen. */
export const useAblaeufe = () =>
  useQuery({ queryKey: ['projekte', 'ablaeufe'], enabled: an, queryFn: s.ladeAblaeufe, staleTime: 30 * 60_000 })

/** Alle Subunternehmer. */
export const useSubunternehmer = () =>
  useQuery({ queryKey: ['projekte', 'subunternehmer'], enabled: an, queryFn: su.ladeSubunternehmer })

/** Aufträge an Subunternehmer zu einem Projekt. */
export const useSubauftraege = (projektId: string) =>
  useQuery({
    queryKey: ['projekte', 'subauftraege', projektId],
    enabled: an,
    queryFn: () => su.ladeSubauftraege(projektId),
  })

/** Signale aller laufenden Projekte für den Leitstand. */
export const useSignale = () => useQuery({ queryKey: ['projekte', 'signale'], enabled: an, queryFn: le.ladeSignale })

/** Alles zu einem Projekt für die Akte. */
export const useAkte = (id: string) =>
  useQuery({ queryKey: ['projekte', 'akte', id], enabled: an, queryFn: () => le.ladeAkte(id) })

/** Fällige Schritte bis zum Datum (Meine Woche). */
export const useFaelligeSchritte = (bis: string) =>
  useQuery({ queryKey: ['projekte', 'faellig', bis], enabled: an, queryFn: () => le.ladeFaelligeSchritte(bis) })

/** Nachkalkulation, nur wenn die Person Preise oder Finanzen sehen darf. */
export const useNachkalkulation = (id: string, erlaubt: boolean) =>
  useQuery({
    queryKey: ['projekte', 'nachkalkulation', id],
    enabled: an && erlaubt,
    queryFn: () => le.ladeNachkalkulation(id),
  })

/** Nach einer Änderung alles zu den Projekten neu laden (auch Kunden, deren Stand vom Projekt abhängt). */
export function useNeuLaden() {
  const qc = useQueryClient()
  return () =>
    Promise.all([qc.invalidateQueries({ queryKey: ['projekte'] }), qc.invalidateQueries({ queryKey: ['kontakte'] })])
}

/** Angenommene Offerten ohne Auftrag (zum Übernehmen in die Bauplanung). */
export const useOffertenOhneAuftrag = () =>
  useQuery({ queryKey: ['projekte', 'ohne_auftrag'], enabled: an, queryFn: ub.ladeOffertenOhneAuftrag })
