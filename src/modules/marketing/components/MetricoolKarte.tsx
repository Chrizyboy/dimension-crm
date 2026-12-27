import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { Auswahl } from '@/components/ui/auswahl'
import { Switch } from '@/components/ui/schalter'
import { useQueryClient } from '@tanstack/react-query'
import { useAktion } from '../hooks/useAktion'
import { useFreigebende, useMetricool } from '../hooks/useMetricool'
import { metricoolEinstellen } from '../services/metricool'
import type { MetricoolEinstellung } from '../types'

const KEIN = '-'

/**
 * Metricool je Mandat (nur Administration): User-ID, Marke (blogId) je Absender, wer die Beiträge einer Marke
 * zusätzlich freigibt, und der Schalter «an Metricool senden». Der API-Schlüssel liegt nur als Secret auf dem
 * Server. Ausgeschaltet geht kein Beitrag hinaus; Chris schaltet ein, wenn die Kanäle in Metricool verbunden sind.
 */
export function MetricoolKarte({ mandant }: { mandant: string }) {
  const { t } = useTranslation()
  const q = useMetricool()
  const personen = useFreigebende(true)
  const qc = useQueryClient()
  const { laeuft, aus } = useAktion()
  const geladen = q.data?.[mandant]
  const [e, setE] = useState<MetricoolEinstellung | null>(null)
  const w = e ?? geladen
  if (!w) return null
  const aendern = (a: Partial<MetricoolEinstellung>) => {
    setE({ ...w, ...a })
  }
  async function speichern() {
    if (!w) return
    const ok = await aus(() => metricoolEinstellen(mandant, w).then(() => true), {
      de: 'Gespeichert',
      fr: 'Enregistré',
    })
    if (ok) {
      setE(null)
      void qc.invalidateQueries({ queryKey: ['marketing', 'metricool'] })
    }
  }
  return (
    <Karte>
      <KarteKopf>
        <KarteTitel className="flex items-center gap-2">
          Metricool
          <Badge ton={w.aktiv ? 'ok' : 'neutral'}>
            {t(w.aktiv ? 'werbung.metricool.an' : 'werbung.metricool.aus')}
          </Badge>
        </KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">{t('werbung.metricool.text')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Feld id="mc-user" label={t('werbung.metricool.user')}>
            <Input
              id="mc-user"
              inputMode="numeric"
              value={w.user_id}
              onChange={(x) => {
                aendern({ user_id: x.target.value.trim() })
              }}
            />
          </Feld>
          {Object.keys(w.marken).map((m) => (
            <Feld key={m} id={`mc-marke-${m}`} label={t('werbung.metricool.marke', { marke: m })}>
              <Input
                id={`mc-marke-${m}`}
                inputMode="numeric"
                value={w.marken[m] ?? ''}
                onChange={(x) => {
                  aendern({ marken: { ...w.marken, [m]: x.target.value.trim() } })
                }}
              />
            </Feld>
          ))}
          {Object.keys(w.freigeber).map((m) => (
            <Feld key={m} id={`mc-frei-${m}`} label={t('werbung.metricool.freigeber', { marke: m })}>
              <Auswahl
                id={`mc-frei-${m}`}
                value={w.freigeber[m] || KEIN}
                onValueChange={(v) => {
                  aendern({ freigeber: { ...w.freigeber, [m]: v === KEIN ? '' : v } })
                }}
                optionen={[
                  { wert: KEIN, text: t('werbung.metricool.niemand') },
                  ...(personen.data ?? []).map((p) => ({ wert: p.id, text: p.name })),
                ]}
              />
            </Feld>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={w.aktiv}
            onCheckedChange={(a) => {
              aendern({ aktiv: a })
            }}
          />
          {t('werbung.metricool.senden')}
        </label>
        <div>
          <Button laedt={laeuft} disabled={!e} onClick={() => void speichern()}>
            {t('allgemein.speichern')}
          </Button>
        </div>
      </KarteInhalt>
    </Karte>
  )
}
