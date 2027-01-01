import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Skelett } from '@/components/ui/diverses'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zelle, Zeile } from '@/components/ui/tabelle'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useUi } from '@/stores/ui'
import { useTage, useZeiten } from '../hooks/useZeit'
import { zeitVermerk } from '../lib/aenderung'
import { pauseFehlt, proTag } from '../lib/pause'
import { feiertagName, heute, plusTage, stundenText, zuerich } from '../lib/zeit'
import type { Zeit } from '../types'

/**
 * Die Woche Tag für Tag: Kommen – Gehen (jede gestempelte Zeit), Pause, Soll, gearbeitet, Abwesenheit oder Feiertag
 * und die Differenz. Nachgetragene oder später geänderte Zeiten tragen einen Vermerk (gegen Betrug, Chris 2.12.2026).
 * Ein Klick auf eine Zeit korrigiert sie, ein leerer Arbeitstag lässt sich direkt nachtragen.
 */
export function WocheTabelle({
  personId,
  montag,
  onBearbeiten,
  onNachtragen,
}: {
  personId: string
  montag: string
  onBearbeiten?: (z: Zeit) => void
  onNachtragen?: (tag: string) => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const arten = useAuswahl('abwesenheit')
  const tage = useTage(personId, montag, plusTage(montag, 6))
  const zeiten = useZeiten(personId, montag, plusTage(montag, 6))
  const jetzt = heute()
  // Hinweis nach Arbeitsgesetz (Chris 2.12.2026): nur anzeigen, nichts abziehen; heute erst, wenn gegangen.
  const proTagMin = proTag(zeiten.data ?? [], (z) => zuerich(z.start).datum)
  const laeuftHeute = (zeiten.data ?? []).some((z) => !z.stopp)
  const fehlt = (tag: string) => {
    const d = proTagMin.get(tag)
    if (!d || (tag === jetzt && laeuftHeute)) return 0
    return pauseFehlt(d.arbeit, d.pause)
  }
  const amTag = (tag: string) => (zeiten.data ?? []).filter((z) => zuerich(z.start).datum === tag)

  if (tage.error) return <Fehlerzustand details={String(tage.error)} onNochmal={() => void tage.refetch()} />
  if (!tage.data) return <Skelett className="h-64" />

  const summe = tage.data.reduce((s, d) => ({ soll: s.soll + d.soll_h, ist: s.ist + d.ist_h + d.gutschrift_h }), {
    soll: 0,
    ist: 0,
  })
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Tabelle aria-label={t('zeit.woche.titel')} className="min-w-[44rem]">
        <TabelleKopf>
          <Zeile>
            <Kopfzelle>{t('zeit.woche.tag')}</Kopfzelle>
            <Kopfzelle>{t('zeit.woche.kommenGehen')}</Kopfzelle>
            <Kopfzelle className="text-right">{t('zeit.woche.pause')}</Kopfzelle>
            <Kopfzelle className="text-right">{t('zeit.woche.soll')}</Kopfzelle>
            <Kopfzelle className="text-right">{t('zeit.woche.ist')}</Kopfzelle>
            <Kopfzelle>{t('zeit.woche.vermerk')}</Kopfzelle>
            <Kopfzelle className="text-right">{t('zeit.woche.differenz')}</Kopfzelle>
          </Zeile>
        </TabelleKopf>
        <TabelleKoerper>
          {tage.data.map((d) => {
            const ist = d.ist_h + d.gutschrift_h
            const diff = ist - d.soll_h
            const zukunft = d.tag > jetzt
            const liste = amTag(d.tag)
            const pause = proTagMin.get(d.tag)?.pause ?? 0
            const leer = liste.length === 0 && !zukunft && d.soll_h > 0 && !d.art && !d.feiertag
            return (
              <Zeile key={d.tag} className={cn('align-top', d.tag === jetzt && 'bg-accent-soft/40')}>
                <Zelle className="whitespace-nowrap">
                  {t(`zeit.wochentag.${String(new Date(`${d.tag}T12:00:00Z`).getUTCDay())}`)} {formatDatum(d.tag)}
                </Zelle>
                <Zelle>
                  <div className="flex flex-col items-start gap-1">
                    {liste.map((z) => {
                      const v = zeitVermerk(z)
                      const kannAendern = Boolean(
                        onBearbeiten && z.stopp && z.intern && !z.freigegeben_am && !z.exportiert_am,
                      )
                      const text = (
                        <span className="zahlen whitespace-nowrap">
                          {zuerich(z.start).zeit} – {z.stopp ? zuerich(z.stopp).zeit : t('zeit.woche.laeuft')}
                        </span>
                      )
                      return (
                        <span key={z.id} className="flex flex-wrap items-center gap-1.5">
                          {kannAendern ? (
                            <button
                              type="button"
                              className="hover:text-primary focus-visible:ring-ring rounded underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
                              aria-label={t('zeit.liste.bearbeiten')}
                              onClick={() => onBearbeiten?.(z)}
                            >
                              {text}
                            </button>
                          ) : (
                            text
                          )}
                          {v.geaendert ? (
                            <Badge
                              ton="warnung"
                              title={v.verlauf.map((x) => `${x.am} ${x.wer}: ${x.vorher}`).join('\n')}
                            >
                              {t('zeit.woche.geaendert')}
                            </Badge>
                          ) : v.nachgetragen ? (
                            <Badge ton="warnung">{t('zeit.woche.nachgetragen')}</Badge>
                          ) : null}
                        </span>
                      )
                    })}
                    {leer && onNachtragen && (
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-primary focus-visible:ring-ring inline-flex items-center gap-1 rounded text-xs focus-visible:ring-2 focus-visible:outline-none"
                        onClick={() => {
                          onNachtragen(d.tag)
                        }}
                      >
                        <Plus className="size-3.5" aria-hidden />
                        {t('zeit.woche.nachtragen')}
                      </button>
                    )}
                    {liste.length === 0 && !leer && <span className="text-muted-foreground">–</span>}
                  </div>
                </Zelle>
                <Zelle className="zahlen text-right">{pause ? stundenText(pause / 60) : '–'}</Zelle>
                <Zelle className="zahlen text-right">{d.soll_h ? stundenText(d.soll_h) : '–'}</Zelle>
                <Zelle className="zahlen text-right">{d.ist_h ? stundenText(d.ist_h) : '–'}</Zelle>
                <Zelle>
                  <div className="flex flex-wrap gap-1">
                    {fehlt(d.tag) > 0 && (
                      <Badge ton="warnung" title={t('zeit.woche.pauseFehltTitel')}>
                        {t('zeit.woche.pauseFehlt', { min: fehlt(d.tag) })}
                      </Badge>
                    )}
                    {d.feiertag ? (
                      <Badge ton="info">{feiertagName(d.feiertag, sprache)}</Badge>
                    ) : d.art ? (
                      <Badge ton={d.art === 'krank' || d.art === 'unfall' ? 'warnung' : 'marke'}>
                        {arten.text(d.art)}
                      </Badge>
                    ) : null}
                  </div>
                </Zelle>
                <Zelle
                  className={cn(
                    'zahlen text-right',
                    !zukunft && diff < -0.01 && 'text-warn',
                    !zukunft && diff > 0.01 && 'text-ok',
                  )}
                >
                  {zukunft || (!d.soll_h && !ist) ? '' : stundenText(diff, true)}
                </Zelle>
              </Zeile>
            )
          })}
          <Zeile className="font-semibold">
            <Zelle>{t('zeit.woche.summe')}</Zelle>
            <Zelle />
            <Zelle />
            <Zelle className="zahlen text-right">{stundenText(summe.soll)}</Zelle>
            <Zelle className="zahlen text-right">{stundenText(summe.ist)}</Zelle>
            <Zelle />
            <Zelle className="zahlen text-right">{stundenText(summe.ist - summe.soll, true)}</Zelle>
          </Zeile>
        </TabelleKoerper>
      </Tabelle>
    </div>
  )
}
