import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/services/supabase'
import * as b from '../services/bestellungen'
import * as a from '../services/altlager'
import { ladeBestellliste } from '../services/bestellliste'
import * as e from '../services/einkauf'
import * as l from '../services/lager'
import * as m from '../services/material'
import * as r from '../services/reklamationen'
import * as v from '../services/lagerVerlauf'
import type { BestellFilter, GreiferZiel } from '../types'

const an = Boolean(supabase)

/** Bestellungen nach Filter, auf Wunsch nur die eines Projekts. */
export const useBestellungen = (filter: BestellFilter, projektId?: string) =>
  useQuery({
    queryKey: ['einkauf', 'bestellungen', filter, projektId ?? null],
    enabled: an,
    queryFn: () => b.ladeBestellungen(filter, projektId),
  })

/** Eine Bestellung mit Positionen. */
export const useBestellung = (id: string) =>
  useQuery({ queryKey: ['einkauf', 'bestellung', id], enabled: an, queryFn: () => b.ladeBestellung(id) })

/** Offene Projekte für «Material je Projekt», mit Zählern der Materialliste. */
export const useMaterialProjekte = () =>
  useQuery({
    queryKey: ['einkauf', 'material-projekte'],
    enabled: an,
    queryFn: async () => {
      const [projekte, zaehler] = await Promise.all([m.ladeMaterialProjekte(), m.ladeMaterialZaehler()])
      return projekte.map((p) => ({
        ...p,
        zeilen: zaehler.get(p.id)?.zeilen ?? 0,
        fehlt: zaehler.get(p.id)?.fehlt ?? 0,
      }))
    },
  })

/** Materialliste eines Projekts. */
export const useMaterial = (projektId: string) =>
  useQuery({ queryKey: ['einkauf', 'material', projektId], enabled: an, queryFn: () => m.ladeMaterial(projektId) })

/** Historie des Lagerorts (letzte Bewegungen). */
export const useLagerVerlauf = (lagerortId: string | undefined) =>
  useQuery({
    queryKey: ['einkauf', 'lager', 'verlauf', lagerortId],
    enabled: an && !!lagerortId,
    queryFn: () => v.ladeLagerVerlauf(lagerortId ?? ''),
  })

/** Artikelstamm (Preisliste + Lager, jeder Artikel einmal). */
export const useArtikelStamm = () =>
  useQuery({ queryKey: ['einkauf', 'lager', 'stamm'], enabled: an, queryFn: l.ladeArtikelStamm })

export const useLager = () => useQuery({ queryKey: ['einkauf', 'lager'], enabled: an, queryFn: l.ladeLager })

/** Bestellliste (offene, mit `alle` auch Eingetroffenes). */
export const useBestellliste = (alle: boolean) =>
  useQuery({ queryKey: ['einkauf', 'bestellliste', alle], enabled: an, queryFn: () => ladeBestellliste(alle) })

/** Greiferzettel einer Offerte oder eines Auftrags (Material mit Platz, Bestand, zu bestellen). */
export const useGreiferzettel = (ziel: GreiferZiel | null) =>
  useQuery({
    queryKey: ['einkauf', 'greiferzettel', ziel?.art, ziel?.id],
    enabled: an && !!ziel,
    queryFn: () => l.ladeGreiferzettel(ziel ?? { art: 'offerte', id: '' }),
  })

/** Gemerkte Strichcodes je Artikel (Scan am Handy). */
export const useLagerCodes = () =>
  useQuery({ queryKey: ['einkauf', 'lager', 'codes'], enabled: an, queryFn: l.ladeLagerCodes })

/** Gezählte Liste im alten Lager (nicht im neuen Lager gebucht). */
export const useAltbestand = () =>
  useQuery({ queryKey: ['einkauf', 'altbestand'], enabled: an, queryFn: a.ladeAltbestand })

export const useLagerorte = () =>
  useQuery({ queryKey: ['einkauf', 'lagerorte'], enabled: an, queryFn: l.ladeLagerorte, staleTime: 30 * 60_000 })

export const useLieferanten = () =>
  useQuery({ queryKey: ['einkauf', 'lieferanten'], enabled: an, queryFn: l.ladeLieferanten })

/** Nach einer Änderung alles zum Einkauf neu laden (auch den Fahrplan der Projekte). */
export function useNeuLaden() {
  const qc = useQueryClient()
  return async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['einkauf'] }),
      qc.invalidateQueries({ queryKey: ['projekte'] }),
    ])
  }
}

/** Offener Bedarf (Projekte und Lager) für «Bestellen» und den Leitstand. */
export const useBedarf = () => useQuery({ queryKey: ['einkauf', 'bedarf'], enabled: an, queryFn: e.ladeBedarf })

/** Materialplan der offenen Projekte. */
export const useMaterialplan = () =>
  useQuery({ queryKey: ['einkauf', 'materialplan'], enabled: an, queryFn: e.ladeMaterialplan })

/** Kennzahlen je Lieferant. */
export const useLieferantKennzahlen = () =>
  useQuery({ queryKey: ['einkauf', 'kennzahlen'], enabled: an, queryFn: e.ladeKennzahlen })

/** Darf ich diese Bestellung selbst freigeben? */
export const useDarfFreigeben = (total: number | null, aktiv: boolean) =>
  useQuery({
    queryKey: ['einkauf', 'darf', total],
    enabled: an && aktiv,
    queryFn: () => e.darfFreigeben(total),
  })

/** Lieferantenrechnungen, die zur Bestellung passen. */
export const useRechnungen = (id: string, aktiv: boolean) =>
  useQuery({ queryKey: ['einkauf', 'rechnungen', id], enabled: an && aktiv, queryFn: () => e.ladeRechnungen(id) })

/** Mails zur Bestellung. */
export const useBestellMails = (id: string) =>
  useQuery({ queryKey: ['einkauf', 'mails', id], enabled: an, queryFn: () => e.ladeMails(id) })

/** Rüstliste eines Projekts (nur solange der Dialog offen ist). */
export const useRuestliste = (projektId: string) =>
  useQuery({ queryKey: ['einkauf', 'ruestliste', projektId], enabled: an, queryFn: () => l.ladeRuestliste(projektId) })

/** Reklamationen einer Bestellung. */
export const useReklamationen = (bestellungId: string) =>
  useQuery({
    queryKey: ['einkauf', 'reklamationen', bestellungId],
    enabled: an,
    queryFn: () => r.ladeReklamationen(bestellungId),
  })
