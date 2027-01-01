import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Eye, History, Lock, LockOpen, Send, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KONTAKT_SCHLUESSEL } from '@/hooks/useKontakte'
import { formatDatum, formatDatumZeit } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladePortalStand, portalEinladen, portalEntsperren, type PortalZugang } from '../services/portal'
import { Box } from './Box'
import { PortalProtokollDialog, PortalSperrenDialog, PortalVorschauDialog } from './PortalDialoge'
import { PortalPersonenDialog, type PortalGebaeude } from './PortalPersonen'

type Offen = 'vorschau' | 'sperren' | 'protokoll' | 'personen' | null

/** Wort und Farbe zum Stand des Zugangs; die Einladung zählt erst als verschickt, wenn die Mail draussen ist. */
function standVon(z: PortalZugang): {
  schluessel: string
  ton: 'ok' | 'warnung' | 'kritisch' | 'info'
} {
  if (z.status === 'gesperrt') return { schluessel: 'gesperrt', ton: 'kritisch' }
  if (z.status === 'aktiv') return { schluessel: 'aktiv', ton: 'ok' }
  if (z.einladung === 'gesendet') return { schluessel: 'eingeladen', ton: 'info' }
  if (z.einladung === 'verworfen' || z.einladung === 'fehler') return { schluessel: 'nichtGesendet', ton: 'warnung' }
  if (z.einladung === 'freigegeben' || z.einladung === 'wird_gesendet') return { schluessel: 'unterwegs', ton: 'info' }
  return { schluessel: 'wartet', ton: 'warnung' }
}

/**
 * Kundenportal in der Kundenakte (Entscheid 0074): einladen, Stand sehen, «So sieht es der Kunde», sperren.
 * Erscheint nur, wenn das Portal im Mandat eingeschaltet ist. Die Einladung geht über den Ausgangskorb.
 */
export function PortalBox({
  kontaktId,
  email,
  gebaeude = [],
}: {
  kontaktId: string
  email: string | null
  gebaeude?: PortalGebaeude[]
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const schluessel = ['kunden', 'portal', kontaktId]
  const stand = useQuery({
    queryKey: schluessel,
    queryFn: () => ladePortalStand(kontaktId),
    staleTime: 30_000,
  })
  const [offen, setOffen] = useState<Offen>(null)
  const [laeuft, setLaeuft] = useState(false)

  // Auch Ausgangskorb und Verlauf neu laden: die Einladung liegt dort, der Zähler oben soll sofort stimmen.
  const neuLaden = () => {
    void qc.invalidateQueries({ queryKey: ['kunden', 'portal', kontaktId] })
    void qc.invalidateQueries({ queryKey: ['ausgang'] })
    void qc.invalidateQueries({ queryKey: KONTAKT_SCHLUESSEL })
  }

  async function aus(f: () => Promise<void>, erfolg: string, zumAusgang = false) {
    setLaeuft(true)
    try {
      await f()
      melde('ok', zweisprachig(erfolg), {
        ...(zumAusgang
          ? {
              aktion: {
                text: zweisprachig('kundenseite.portal.zumAusgang'),
                ausfuehren: () => void navigate({ to: '/outbox' }),
              },
            }
          : {}),
      })
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (s) melde('kritisch', zweisprachig(s))
      else {
        meldeFehler(f, 'kundenportal')
        melde('kritisch', zweisprachig('fachfehler.allgemein'))
      }
    } finally {
      setLaeuft(false)
      neuLaden()
    }
  }

  if (!stand.data?.an) return null
  const z = stand.data.zugang
  const einladen = () => void aus(() => portalEinladen(kontaktId), 'kundenseite.portal.einladungBereit', true)

  if (!z) {
    return (
      <Box titel={t('kundenseite.portal.titel')}>
        <p className="text-muted-foreground">{t('kundenseite.portal.keinZugang')}</p>
        {!email && <p className="text-warn">{t('kundenseite.portal.ohneMail')}</p>}
        <div>
          <Button size="sm" variant="primary" onClick={einladen} laedt={laeuft} disabled={!email}>
            <Send />
            {t('kundenseite.portal.einladen')}
          </Button>
        </div>
      </Box>
    )
  }

  const s = standVon(z)
  return (
    <Box
      titel={t('kundenseite.portal.titel')}
      rechts={<Badge ton={s.ton}>{t(`kundenseite.portal.stand.${s.schluessel}`)}</Badge>}
    >
      <p>
        {z.status === 'gesperrt'
          ? t('kundenseite.portal.text.gesperrt', {
              am: z.gesperrt_am ? formatDatum(z.gesperrt_am) : '',
              grund: z.gesperrt_grund ?? '',
            })
          : z.status === 'aktiv'
            ? t('kundenseite.portal.text.aktiv', { am: formatDatumZeit(z.letzte_anmeldung_am) })
            : t(`kundenseite.portal.text.${s.schluessel}`, {
                am: z.eingeladen_am ? formatDatum(z.eingeladen_am) : '',
              })}
      </p>
      {z.status !== 'gesperrt' && (
        <p className="text-muted-foreground text-xs">{t('kundenseite.portal.anmeldungMit', { email: z.email })}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setOffen('vorschau')
          }}
        >
          <Eye />
          {t('kundenseite.portal.vorschau')}
        </Button>
        {z.status === 'eingeladen' && s.schluessel !== 'wartet' && s.schluessel !== 'unterwegs' && (
          <Button size="sm" variant="secondary" onClick={einladen} laedt={laeuft}>
            <Send />
            {t('kundenseite.portal.nochmals')}
          </Button>
        )}
        {z.status === 'gesperrt' ? (
          <Button
            size="sm"
            variant="secondary"
            laedt={laeuft}
            onClick={() => void aus(() => portalEntsperren(z.id), 'kundenseite.portal.entsperrt')}
          >
            <LockOpen />
            {t('kundenseite.portal.entsperren')}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setOffen('sperren')
            }}
          >
            <Lock />
            {t('kundenseite.portal.sperren')}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setOffen('personen')
          }}
        >
          <Users />
          {t('kundenseite.portal.personen.knopf')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setOffen('protokoll')
          }}
        >
          <History />
          {t('kundenseite.portal.protokoll')}
        </Button>
      </div>
      {offen === 'vorschau' && (
        <PortalVorschauDialog
          zugangId={z.id}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
      {offen === 'sperren' && (
        <PortalSperrenDialog
          zugangId={z.id}
          onSchliessen={() => {
            setOffen(null)
            neuLaden()
          }}
        />
      )}
      {offen === 'personen' && (
        <PortalPersonenDialog
          kontaktId={kontaktId}
          gebaeude={gebaeude}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
      {offen === 'protokoll' && (
        <PortalProtokollDialog
          zugangId={z.id}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
    </Box>
  )
}
