import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { formatDatum, formatDatumZeit } from '@/lib/format'
import type { PortalSicht } from '../services/portal'

type Vorhaben = NonNullable<PortalSicht['vorgaenge']>[number]

/** Anzahl Stationen des Wegs im Portal: Beratung, Offerte, Vertrag, Vorbereitung, Montage, Übergabe. */
const STATIONEN = 6

/** Der Satz «wann hören wir voneinander», so wie ihn das Portal dem Kunden sagt. */
function Rueckmeldung({ r }: { r: NonNullable<Vorhaben['rueckmeldung']> }) {
  const { t } = useTranslation()
  if (r.ueberfaellig) {
    return <Badge ton="warnung">{t('kundenseite.portal.rueck.ueberfaellig', { datum: formatDatum(r.am) })}</Badge>
  }
  if (r.art === 'treffen') {
    return <Badge ton="ok">{t('kundenseite.portal.rueck.treffen', { datum: formatDatumZeit(r.am) })}</Badge>
  }
  const schluessel = r.art === 'montage' ? 'montage' : r.spaetestens ? 'spaetestens' : 'melden'
  return <Badge ton="ok">{t(`kundenseite.portal.rueck.${schluessel}`, { datum: formatDatum(r.am) })}</Badge>
}

/**
 * Die Vorhaben des Kunden mit ihrem Stand, wie sie die Startseite des Portals zeigt: Station, Satz, wann wir uns
 * melden und wer zuständig ist. Die Datenbank rechnet das (`intern.portal_vorgaenge_fuer`), hier wird nur angezeigt.
 */
export function PortalVorhaben({ vorgaenge }: { vorgaenge: Vorhaben[] }) {
  const { t } = useTranslation()
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{t('kundenseite.portal.vorhaben')}</h3>
      {vorgaenge.length === 0 && <p className="text-muted-foreground">{t('kundenseite.portal.keineVorhaben')}</p>}
      {vorgaenge.map((v) => (
        <div key={v.id} className="border-border flex flex-col gap-1.5 rounded-xl border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{v.titel ?? t('kundenseite.portal.vorhabenOhneTitel')}</span>
            <Badge>
              {v.station >= STATIONEN
                ? t('kundenseite.portal.allesErledigt')
                : t('kundenseite.portal.stationVon', {
                    n: v.station + 1,
                    name: t(`kundenseite.portal.station.${v.station}`),
                  })}
            </Badge>
          </div>
          {v.satz && <p>{v.satz}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {v.rueckmeldung && <Rueckmeldung r={v.rueckmeldung} />}
            <span className="text-muted-foreground">
              {v.zustaendig
                ? t('kundenseite.portal.zustaendig', { name: v.zustaendig.name })
                : t('kundenseite.portal.ohneZustaendig')}
            </span>
          </div>
        </div>
      ))}
    </section>
  )
}
