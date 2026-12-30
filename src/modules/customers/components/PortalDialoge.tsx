import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatDatum, formatDatumZeit } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladePortalProtokoll, ladePortalVorschau, portalSperren } from '../services/portal'
import { PortalVorhaben } from './PortalVorhaben'

interface DialogProps {
  zugangId: string
  onSchliessen: () => void
}

/** Rahmen der Portal-Fenster: schliesst bei Klick daneben, zeigt Laden und Fehler in einfachen Worten. */
export function Fenster({
  titel,
  beschreibung,
  fuss,
  laedt,
  fehler,
  onSchliessen,
  children,
}: {
  titel: string
  beschreibung: string
  fuss?: ReactNode
  laedt?: boolean
  fehler?: boolean
  onSchliessen: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt titel={titel} beschreibung={beschreibung} fuss={fuss}>
        {laedt ? (
          <p className="text-muted-foreground text-sm">{t('kundenseite.portal.laedt')}</p>
        ) : fehler ? (
          <p role="alert" className="text-bad text-sm">
            {t('fachfehler.allgemein')}
          </p>
        ) : (
          children
        )}
      </DialogInhalt>
    </Dialog>
  )
}

/** «So sieht es der Kunde»: dieselben Angaben, die das Portal nach der Anmeldung zeigt. */
export function PortalVorschauDialog({ zugangId, onSchliessen }: DialogProps) {
  const { t } = useTranslation()
  const rollen = useAuswahl('portal_rolle')
  const sicht = useQuery({
    queryKey: ['kunden', 'portal', 'vorschau', zugangId],
    queryFn: () => ladePortalVorschau(zugangId),
  })
  const s = sicht.data
  const name = s ? [s.person.vorname, s.person.nachname].filter(Boolean).join(' ') || (s.person.firma ?? '') : ''
  return (
    <Fenster
      titel={t('kundenseite.portal.vorschau')}
      beschreibung={t('kundenseite.portal.vorschauText')}
      laedt={sicht.isPending}
      fehler={sicht.isError}
      onSchliessen={onSchliessen}
    >
      {s && (
        <div className="flex flex-col gap-4 text-sm">
          <div className="bg-muted rounded-xl p-4">
            <p className="text-muted-foreground text-xs">{s.absender}</p>
            <p className="text-base font-semibold">{t('kundenseite.portal.gruss', { name })}</p>
            <p className="text-muted-foreground">
              {s.ansprechperson
                ? t('kundenseite.portal.ansprechperson', { name: s.ansprechperson.name })
                : t('kundenseite.portal.ohneAnsprechperson')}
            </p>
          </div>
          <PortalVorhaben vorgaenge={s.vorgaenge ?? []} />
          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">{t('kundenseite.portal.gebaeude')}</h3>
            {s.gebaeude.length === 0 && <p className="text-muted-foreground">{t('kundenseite.portal.keinGebaeude')}</p>}
            {s.gebaeude.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-2">
                <span>{[g.strasse, [g.plz, g.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</span>
                <Badge>{rollen.text(g.rolle)}</Badge>
                {g.unterschreiben && <Badge ton="ok">{t('kundenseite.portal.darfUnterschreiben')}</Badge>}
                {!g.preise && <Badge ton="warnung">{t('kundenseite.portal.ohnePreise')}</Badge>}
              </div>
            ))}
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">{t('kundenseite.portal.dokumente')}</h3>
            {(s.dokumente ?? []).length === 0 && (
              <p className="text-muted-foreground">{t('kundenseite.portal.keineDokumente')}</p>
            )}
            {(s.dokumente ?? []).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center gap-2">
                <span>{d.titel ?? t(`kundenseite.portal.dokument.${d.art}`)}</span>
                <Badge>{t('portalFassung.fassung', { n: d.fassung })}</Badge>
                {d.annahme_bis && (
                  <Badge ton={d.offen ? 'ok' : 'warnung'}>
                    {t(d.offen ? 'portalFassung.annahmeBis' : 'kundenseite.portal.fristVorbei', {
                      datum: formatDatum(d.annahme_bis),
                    })}
                  </Badge>
                )}
              </div>
            ))}
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="font-semibold">{t('kundenseite.portal.erledigt')}</h3>
            {s.erledigt.length === 0 && <p className="text-muted-foreground">{t('kundenseite.portal.nochNichts')}</p>}
            {s.erledigt.map((e) => (
              <p key={`${e.art}-${e.am}`}>
                <span className="zahlen text-muted-foreground">{formatDatum(e.am)}</span> · {e.text ?? e.art}
              </p>
            ))}
          </section>
        </div>
      )}
    </Fenster>
  )
}

/** Zugang sperren: sofort wirksam, der Grund ist Pflicht und steht im Protokoll (nie beim Kunden). */
export function PortalSperrenDialog({ zugangId, onSchliessen }: DialogProps) {
  const { t } = useTranslation()
  const [grund, setGrund] = useState('')
  const [laeuft, setLaeuft] = useState(false)

  async function los() {
    setLaeuft(true)
    try {
      await portalSperren(zugangId, grund.trim())
      melde('ok', zweisprachig('kundenseite.portal.gesperrtMeldung'))
      onSchliessen()
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (s) melde('kritisch', zweisprachig(s))
      else {
        meldeFehler(f, 'kundenportal')
        melde('kritisch', zweisprachig('fachfehler.allgemein'))
      }
    } finally {
      setLaeuft(false)
    }
  }

  return (
    <Fenster
      titel={t('kundenseite.portal.sperren')}
      beschreibung={t('kundenseite.portal.sperrenText')}
      onSchliessen={onSchliessen}
      fuss={
        <>
          <Button variant="ghost" onClick={onSchliessen}>
            {t('allgemein.abbrechen')}
          </Button>
          <Button variant="danger" onClick={() => void los()} laedt={laeuft} disabled={!grund.trim()}>
            {t('kundenseite.portal.sperren')}
          </Button>
        </>
      }
    >
      <Feld
        id="portal-grund"
        label={t('kundenseite.portal.grund')}
        hinweis={t('kundenseite.portal.grundHinweis')}
        pflicht
      >
        <Textarea
          id="portal-grund"
          rows={3}
          value={grund}
          onChange={(e) => {
            setGrund(e.target.value)
          }}
        />
      </Feld>
    </Fenster>
  )
}

/** Protokoll des Zugangs: Einladung, Anmeldungen, Sperren, das Neueste zuerst. */
export function PortalProtokollDialog({ zugangId, onSchliessen }: DialogProps) {
  const { t } = useTranslation()
  const zeilen = useQuery({
    queryKey: ['kunden', 'portal', 'protokoll', zugangId],
    queryFn: () => ladePortalProtokoll(zugangId),
  })
  return (
    <Fenster
      titel={t('kundenseite.portal.protokoll')}
      beschreibung={t('kundenseite.portal.protokollText')}
      laedt={zeilen.isPending}
      fehler={zeilen.isError}
      onSchliessen={onSchliessen}
    >
      <ul className="flex flex-col gap-2 text-sm">
        {zeilen.data?.map((z, i) => (
          <li key={`${z.am}-${String(i)}`} className="flex flex-wrap gap-x-2">
            <span className="zahlen text-muted-foreground">{formatDatumZeit(z.am)}</span>
            <span>{t(`kundenseite.portal.was.${z.was}`, { defaultValue: z.was })}</span>
            <span className="text-muted-foreground">
              {z.von === 'kunde'
                ? t('kundenseite.portal.vonKunde')
                : z.von === 'system'
                  ? t('kundenseite.portal.vonSystem')
                  : (z.person ?? '')}
            </span>
          </li>
        ))}
      </ul>
    </Fenster>
  )
}
