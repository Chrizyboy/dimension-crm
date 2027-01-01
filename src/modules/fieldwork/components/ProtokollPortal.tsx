import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Globe, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { usePortalAktiv } from '@/hooks/usePortalAktiv'
import { formatDatum } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladeProtokollStand, protokollFreigeben, protokollZurueckziehen } from '../services/protokollPortal'
import type { Rapport } from '../types'
import { kundenSprache } from '@/stores/sprachen'

/**
 * Inbetriebnahme-Protokoll im Kundenportal (Chris, 1.1.2027): Der Kunde sieht das PDF des abgeschlossenen
 * IBN-Rapports unter «Unterlagen», sobald es hier jemand freigibt. Zeigt nichts, solange das Portal aus ist oder der
 * Rapport kein abgeschlossener IBN-Rapport eines Projekts ist.
 */
export function ProtokollPortal({ rapport: r }: { rapport: Rapport }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const an = usePortalAktiv()
  const [laeuft, setLaeuft] = useState(false)
  const schluessel = ['baustelle', 'protokoll-portal', r.id]
  const stand = useQuery({
    queryKey: schluessel,
    queryFn: () => ladeProtokollStand(r.id),
    enabled: an && r.art === 'ibn',
    staleTime: 30_000,
  })
  const s = stand.data
  if (!an || !s?.moeglich) return null

  async function aus(tun: () => Promise<void>, ok: string) {
    setLaeuft(true)
    try {
      await tun()
      melde('ok', zweisprachig(ok))
    } catch (f) {
      const fach = fachFehlerSchluessel(f)
      if (fach) melde('kritisch', zweisprachig(fach))
      else {
        meldeFehler(f, 'baustelle')
        melde('kritisch', zweisprachig('fachfehler.allgemein'))
      }
    } finally {
      setLaeuft(false)
      void qc.invalidateQueries({ queryKey: schluessel })
    }
  }

  return (
    <section
      aria-label={t('baustelle.portal.titel')}
      className="border-border bg-surface-2 flex flex-col gap-2 rounded-lg border p-3 text-sm"
    >
      <h3 className="text-xs font-semibold">{t('baustelle.portal.titel')}</h3>
      {s.freigegeben_am ? (
        <>
          <p>
            {t('baustelle.portal.freigegeben', {
              am: formatDatum(s.freigegeben_am),
              name: s.freigegeben_von ?? '',
            })}
          </p>
          <div>
            <Button
              size="sm"
              variant="ghost"
              laedt={laeuft}
              onClick={() => void aus(() => protokollZurueckziehen(r.id), 'baustelle.portal.zurueckgezogen')}
            >
              <Undo2 />
              {t('baustelle.portal.zurueckziehen')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted-foreground text-xs">{t('baustelle.portal.hinweis')}</p>
          <div>
            <Button
              size="sm"
              variant="secondary"
              laedt={laeuft}
              onClick={() =>
                void aus(
                  () => protokollFreigeben(r, (sprache) => i18n.getFixedT(kundenSprache(sprache))),
                  'baustelle.portal.ok',
                )
              }
            >
              <Globe />
              {t('baustelle.portal.freigeben')}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
