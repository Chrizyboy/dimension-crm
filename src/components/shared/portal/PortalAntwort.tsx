import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { KONTAKT_SCHLUESSEL } from '@/hooks/useKontakte'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { ladePortalThemaZu } from '@/services/portalMeldungen'
import { PortalMeldungZeile } from './PortalMeldungZeile'

/**
 * Die Nachricht aus dem Kundenportal dort, wo man sie bearbeitet: in der Aufgabe oder im Service-Fall, die daraus
 * entstanden sind. Hier antwortet man der Kundin direkt (unabhängige Prüfung 1.1.2027: «Erledigt» allein sagte ihr
 * nichts, antworten ging nur in der Kundenakte). Zeigt das ganze Thema (erste Meldung und
 * Rückfragen) und nichts, wenn das Portal aus ist oder es keine Meldung gibt.
 */
export function PortalAntwort({
  kontaktId,
  aufgabeId,
  serviceFallId,
  onFertig,
}: {
  kontaktId: string
  aufgabeId?: string
  serviceFallId?: string
  onFertig?: () => void
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const an = usePortalAktiv()
  const schluessel = ['kunden', 'portal', kontaktId, 'meldung', aufgabeId ?? serviceFallId ?? '']
  const meldung = useQuery({
    queryKey: schluessel,
    queryFn: () =>
      ladePortalThemaZu(kontaktId, {
        ...(aufgabeId ? { aufgabeId } : {}),
        ...(serviceFallId ? { serviceFallId } : {}),
      }),
    enabled: an,
    staleTime: 30_000,
  })
  const thema = meldung.data ?? []
  if (!an || !thema.length) return null
  const offen = thema.some((m) => !m.antwort)

  // Die Antwort erledigt die Aufgabe, legt die Mail bereit und steht im Verlauf des Kunden.
  const neuLaden = () => {
    void qc.invalidateQueries({ queryKey: ['kunden', 'portal', kontaktId] })
    void qc.invalidateQueries({ queryKey: ['ausgang'] })
    void qc.invalidateQueries({ queryKey: ['aufgaben'] })
    void qc.invalidateQueries({ queryKey: KONTAKT_SCHLUESSEL })
    onFertig?.()
  }

  return (
    <section
      aria-label={t('kundenseite.portal.meldungen.eine')}
      className="border-border bg-surface-2 flex flex-col gap-2 rounded-lg border p-3 text-sm"
    >
      <h3 className="text-xs font-semibold">{t('kundenseite.portal.meldungen.eine')}</h3>
      {offen && <p className="text-muted-foreground text-xs">{t('kundenseite.portal.meldungen.hierAntworten')}</p>}
      {/* Die erste Meldung und jede Rückfrage dazu, älteste zuerst: Wer antwortet, sieht, was schon gesagt ist. */}
      {thema.map((m) => (
        <PortalMeldungZeile key={m.id} m={m} onFertig={neuLaden} alsEintrag={false} />
      ))}
    </section>
  )
}
