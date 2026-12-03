import { Copy, FolderOpen, Mailbox, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { formatDatum, formatDatumZeit } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { useNewsletter, useZielgruppe } from '../hooks/useMarketing'
import { SEGMENTE_V234, segmentZahlen } from '../lib/segmente'
import { newsletterPapierkorb } from '../services/marketing'
import type { Ansicht, Newsletter, NewsletterSegment } from '../types'
import { NewsletterEditor } from './NewsletterEditor'

/** Name des Segments eines Newsletters, so wie V234 ihn zeigt. */
function useSegmentText() {
  const { t } = useTranslation()
  return (s: NewsletterSegment) => {
    const passt = SEGMENTE_V234.find((x) => JSON.stringify(x.segment) === JSON.stringify({ ...s, einzelne: undefined }))
    if (passt) return t(`werbung.newsletter.v234.segment.${passt.id}.titel`)
    const teile = [
      ...(s.gruppen ?? []).map((g) => t(`marketing.gruppe.${g}`)),
      s.sprache ? t(`marketing.sprache.${s.sprache}`) : '',
      s.standort ? t(`marketing.standort.${s.standort}`) : '',
      s.anlage ? t(`werbung.newsletter.v234.anlage.${s.anlage}`) : '',
    ].filter(Boolean)
    return teile.length ? teile.join(', ') : t('werbung.newsletter.v234.alle')
  }
}

/**
 * Newsletter wie V234 (Entscheid 0067): Kennzahlen, «Zu erledigen», Segmente mit «Newsletter an dieses Segment»
 * und die Liste mit Öffnen / Als Vorlage verwenden / Entwurf löschen. Gezählt wird jede Mail-Adresse einmal.
 */
export function NewsletterV234({ onAnsicht }: { onAnsicht: (a: Ansicht) => void }) {
  const { t } = useTranslation()
  const liste = useNewsletter()
  const ziel = useZielgruppe()
  const { laeuft, aus } = useAktion()
  const segText = useSegmentText()
  const [offen, setOffen] = useState<Newsletter | Partial<Newsletter> | null>(null)
  if (liste.error) return <Fehlerzustand details={String(liste.error)} onNochmal={() => void liste.refetch()} />
  if (!liste.data || !ziel.data) return <Skelett className="h-96" />

  const alle = segmentZahlen(ziel.data)
  const docs = [...liste.data].sort((a, b) =>
    (b.versendet_am ?? b.erstellt_am).localeCompare(a.versendet_am ?? a.erstellt_am),
  )
  const letzter = docs.find((d) => d.status === 'versendet')
  const entwuerfe = docs.filter((d) => d.status !== 'versendet')
  const kacheln = [
    { id: 'adressen', wert: String(alle.adressen), text: t('werbung.newsletter.v234.kachelText.adressen') },
    { id: 'versendbar', wert: String(alle.versendbar), text: `DE ${String(alle.de)} · FR ${String(alle.fr)}` },
    { id: 'ohne', wert: String(alle.ohne), text: t('werbung.newsletter.v234.kachelText.ohne') },
    { id: 'gesperrt', wert: String(alle.gesperrt), text: t('werbung.newsletter.v234.kachelText.gesperrt') },
    {
      id: 'letzter',
      wert: letzter?.versendet_am ? formatDatum(letzter.versendet_am) : '–',
      text: letzter ? `${letzter.thema} · ${String(letzter.anzahl ?? 0)}` : t('werbung.newsletter.v234.nochKeiner'),
    },
  ]
  const loeschen = (n: Newsletter) =>
    aus(() => newsletterPapierkorb(n.id), { de: 'Entwurf im Papierkorb', fr: 'Brouillon dans la corbeille' })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-muted-foreground max-w-2xl text-sm">{t('werbung.newsletter.v234.hinweis')}</p>
        <Button
          onClick={() => {
            setOffen({})
          }}
        >
          <Plus />
          {t('marketing.newsletter.neu')}
        </Button>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5" aria-label={t('marketing.newsletter.zahlen')}>
        {kacheln.map((k) => (
          <li key={k.id} className="glas flex flex-col gap-0.5 rounded-xl px-4 py-3">
            <span className="text-muted-foreground text-xs font-medium">
              {t(`werbung.newsletter.v234.kachel.${k.id}`)}
            </span>
            <span className={`zahlen text-2xl font-semibold ${k.id === 'ohne' && alle.ohne ? 'text-warn' : ''}`}>
              {k.wert}
            </span>
            <span className="text-muted-foreground truncate text-xs">{k.text}</span>
          </li>
        ))}
      </ul>
      {(alle.ohne > 0 || entwuerfe.length > 0) && (
        <section className="glas flex flex-col gap-2 rounded-xl p-4" aria-label={t('werbung.newsletter.v234.zuTun')}>
          <h3 className="text-sm font-semibold">{t('werbung.newsletter.v234.zuTun')}</h3>
          <ul className="flex flex-col divide-y">
            {alle.ohne > 0 && (
              <li className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
                <span>{t('werbung.newsletter.v234.ohneVersandgrund', { anzahl: alle.ohne })}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onAnsicht('anschreiben')
                  }}
                >
                  {t('werbung.newsletter.v234.ansehen')}
                </Button>
              </li>
            )}
            {entwuerfe.slice(0, 2).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
                <span>{t('werbung.newsletter.v234.entwurfOffen', { thema: d.thema })}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setOffen(d)
                  }}
                >
                  {t('werbung.newsletter.v234.weiter')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-2" aria-label={t('werbung.newsletter.v234.segmente')}>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {t('werbung.newsletter.v234.segmente')}
        </h3>
        <p className="text-muted-foreground text-xs">{t('werbung.newsletter.v234.segmenteHinweis')}</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SEGMENTE_V234.map((s) => {
            const z = segmentZahlen(ziel.data, s.segment)
            return (
              <article
                key={s.id}
                className={`glas flex flex-col gap-2 rounded-xl p-4 ${z.adressen ? '' : 'opacity-60'}`}
                aria-label={t(`werbung.newsletter.v234.segment.${s.id}.titel`)}
              >
                <header>
                  <h4 className="font-semibold">{t(`werbung.newsletter.v234.segment.${s.id}.titel`)}</h4>
                  <p className="text-muted-foreground text-xs">{t(`werbung.newsletter.v234.segment.${s.id}.text`)}</p>
                </header>
                <p className="flex items-baseline gap-1.5">
                  <span className="zahlen text-2xl font-semibold">{z.versendbar}</span>
                  <span className="text-muted-foreground text-xs">{t('werbung.newsletter.v234.versendbar')}</span>
                </p>
                <p className="flex flex-wrap gap-1.5">
                  {z.versendbar > 0 && (
                    <>
                      <Badge>DE {z.de}</Badge>
                      <Badge>FR {z.fr}</Badge>
                    </>
                  )}
                  {z.ohne > 0 && (
                    <Badge ton="warnung">{t('werbung.newsletter.v234.plusOhne', { anzahl: z.ohne })}</Badge>
                  )}
                </p>
                <footer className="mt-auto">
                  {z.versendbar > 0 ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setOffen({ segment: { ...s.segment, einzelne: false } })
                      }}
                    >
                      {t('werbung.newsletter.v234.anSegment')}
                    </Button>
                  ) : z.adressen > 0 ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        onAnsicht('anschreiben')
                      }}
                    >
                      {t('werbung.newsletter.v234.kontakte')}
                    </Button>
                  ) : null}
                </footer>
              </article>
            )
          })}
        </div>
      </section>
      <section className="flex flex-col gap-2" aria-label={t('marketing.newsletter.liste')}>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {t('marketing.newsletter.liste')}
        </h3>
        {docs.length === 0 ? (
          <Leerzustand icon={Mailbox} titel={t('marketing.newsletter.leer')} text={t('werbung.newsletter.v234.leer')} />
        ) : (
          <ul className="glas divide-y overflow-hidden rounded-xl">
            {docs.map((n) => (
              <li
                key={n.id}
                className="grid items-center gap-x-4 gap-y-1 px-4 py-2.5 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{n.thema}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {segText(n.segment)}
                    {n.status === 'versendet' &&
                      ` · ${t('werbung.newsletter.v234.empfaenger', { anzahl: n.anzahl ?? 0 })}`}
                  </span>
                </span>
                <Badge ton={n.status === 'versendet' ? 'ok' : 'neutral'}>
                  {t(`marketing.newsletter.status.${n.status}`)}
                </Badge>
                <span className="text-muted-foreground zahlen text-xs">
                  {n.status === 'versendet'
                    ? formatDatumZeit(n.versendet_am)
                    : n.geplant_am
                      ? t('werbung.newsletter.geplant', { wann: formatDatum(n.geplant_am) })
                      : formatDatumZeit(n.erstellt_am)}
                </span>
                <span className="flex gap-1">
                  {n.status === 'versendet' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setOffen({
                          thema: `${n.thema} (${t('marketing.newsletter.kopie')})`,
                          segment: n.segment,
                          betreff_de: n.betreff_de,
                          betreff_fr: n.betreff_fr,
                          text_de: n.text_de,
                          text_fr: n.text_fr,
                        })
                      }}
                    >
                      <Copy />
                      {t('marketing.newsletter.alsVorlage')}
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setOffen(n)
                        }}
                      >
                        <FolderOpen />
                        {t('werbung.newsletter.v234.oeffnen')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={laeuft}
                        aria-label={t('werbung.newsletter.v234.loeschen', { thema: n.thema })}
                        title={t('werbung.newsletter.v234.loeschen', { thema: n.thema })}
                        onClick={() => void loeschen(n)}
                      >
                        <Trash2 />
                      </Button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-muted-foreground text-xs">{t('werbung.newsletter.v234.versand')}</p>
      {offen && (
        <NewsletterEditor
          newsletter={offen}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
    </div>
  )
}
