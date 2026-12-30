import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { KONTAKT_SCHLUESSEL } from '@/hooks/useKontakte'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { formatDatum } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladePortalMeldungen, portalMeldungBeantworten, type PortalMeldung } from '../services/portal'
import { Box } from './Box'

const TON = { offen: 'warnung', in_arbeit: 'info', beantwortet: 'ok', erledigt: 'ok' } as const

/** Eine Meldung mit Stand, zugesagtem Tag und Antwort oder dem Feld zum Antworten. */
function Meldung({ m, onFertig }: { m: PortalMeldung; onFertig: () => void }) {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  const [text, setText] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const feld = `portal-antwort-${m.id}`

  async function senden() {
    setLaeuft(true)
    try {
      await portalMeldungBeantworten(m.id, text.trim())
      melde('ok', zweisprachig('kundenseite.portal.meldungen.gesendet'))
      setOffen(false)
      setText('')
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (s) melde('kritisch', zweisprachig(s))
      else {
        meldeFehler(f, 'kundenportal')
        melde('kritisch', zweisprachig('fachfehler.allgemein'))
      }
    } finally {
      setLaeuft(false)
      onFertig()
    }
  }

  return (
    <li className="border-border flex flex-col gap-1 border-t pt-2 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          {m.service_fall_id ? (
            <a className="hover:underline" href={`#/aftersales?fall=${m.service_fall_id}`}>
              {t(`kundenseite.portal.meldungen.art.${m.art}`)} {m.nummer ?? ''}
            </a>
          ) : (
            t(`kundenseite.portal.meldungen.art.${m.art}`)
          )}
        </span>
        <Badge ton={m.ueberfaellig ? 'kritisch' : TON[m.stand]}>
          {m.ueberfaellig
            ? t('kundenseite.portal.meldungen.ueberfaellig')
            : t(`kundenseite.portal.meldungen.stand.${m.stand}`)}
        </Badge>
      </div>
      <p className="text-muted-foreground text-xs">
        {t('kundenseite.portal.meldungen.von', { am: formatDatum(m.am), name: m.von ?? '' })}
        {m.stand === 'offen' && m.rueckmeldung_bis
          ? ` · ${t('kundenseite.portal.meldungen.zugesagt', { am: formatDatum(m.rueckmeldung_bis) })}`
          : ''}
      </p>
      <p className="whitespace-pre-line">{m.text}</p>
      {m.antwort ? (
        <div className="bg-muted/60 rounded-lg p-2">
          <p className="text-muted-foreground text-xs">
            {t('kundenseite.portal.meldungen.antwortVon', {
              name: m.beantwortet_von ?? '',
              am: m.beantwortet_am ? formatDatum(m.beantwortet_am) : '',
            })}
          </p>
          <p className="whitespace-pre-line">{m.antwort}</p>
        </div>
      ) : offen ? (
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium" htmlFor={feld}>
            {t('kundenseite.portal.meldungen.antwort')}
          </label>
          <Textarea
            id={feld}
            value={text}
            maxLength={4000}
            onChange={(e) => {
              setText(e.target.value)
            }}
          />
          <p className="text-muted-foreground text-xs">{t('kundenseite.portal.meldungen.hinweis')}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              laedt={laeuft}
              disabled={text.trim().length < 2}
              onClick={() => void senden()}
            >
              <Send />
              {t('kundenseite.portal.meldungen.senden')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setOffen(false)
              }}
            >
              {t('allgemein.abbrechen')}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setOffen(true)
            }}
          >
            {t('kundenseite.portal.meldungen.antworten')}
          </Button>
        </div>
      )}
    </li>
  )
}

/**
 * Fragen und Meldungen aus dem Kundenportal in der Kundenakte (Entscheid 0074): lesen und im Portal beantworten.
 * Erscheint nur, wenn das Portal eingeschaltet ist und es etwas gibt. Störungen und Mängel führen zum Service-Fall.
 */
export function PortalMeldungen({ kontaktId }: { kontaktId: string }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const an = usePortalAktiv()
  const liste = useQuery({
    queryKey: ['kunden', 'portal', kontaktId, 'meldungen'],
    queryFn: () => ladePortalMeldungen(kontaktId),
    enabled: an,
    staleTime: 30_000,
  })
  const alle = liste.data ?? []
  if (!an || !alle.length) return null
  const offen = alle.filter((m) => m.stand === 'offen').length

  // Auch Aufgaben, Ausgangskorb und Verlauf: Die Antwort erledigt die Aufgabe und legt die Mail bereit.
  const neuLaden = () => {
    void qc.invalidateQueries({ queryKey: ['kunden', 'portal', kontaktId] })
    void qc.invalidateQueries({ queryKey: ['ausgang'] })
    void qc.invalidateQueries({ queryKey: ['aufgaben'] })
    void qc.invalidateQueries({ queryKey: KONTAKT_SCHLUESSEL })
  }

  return (
    <Box
      titel={t('kundenseite.portal.meldungen.titel')}
      rechts={offen ? <Badge ton="warnung">{t('kundenseite.portal.meldungen.offen', { count: offen })}</Badge> : null}
    >
      <ul className="flex flex-col gap-2">
        {alle.map((m) => (
          <Meldung key={m.id} m={m} onFertig={neuLaden} />
        ))}
      </ul>
    </Box>
  )
}
