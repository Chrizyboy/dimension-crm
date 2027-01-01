import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatChf } from '@/lib/format'
import { maxRaten, vertragGrund, type VertragEntwurf, type WahlRate, type WahlVertrag } from '@/services/portalWahl'
import { PortalWahlRaten } from './PortalWahlRaten'

/** Startwerte für «Eigene Raten»: die Raten der bisher gewählten Vorlage, sonst 50 / 50. */
function ratenStart(eigenschaften: Record<string, unknown> | undefined): WahlRate[] {
  const roh = Array.isArray(eigenschaften?.tranchen) ? (eigenschaften.tranchen as Record<string, unknown>[]) : []
  const raten = roh.flatMap((x) =>
    typeof x.de === 'string' && typeof x.anteil === 'number' && !x.betrag
      ? [{ text: x.de, prozent: Math.round(x.anteil * 10000) / 100 }]
      : [],
  )
  return raten.length > 0 && raten.length === roh.length
    ? raten
    : [
        { text: '50 % bei Vertragsunterzeichnung', prozent: 50 },
        { text: '50 % nach Inbetriebnahme', prozent: 50 },
      ]
}

/**
 * «Werkvertrag gleich unterschreiben» im Abschnitt «Auswahl im Portal» (Entscheid 0079): Aus der Auswahl des Kunden
 * entsteht der Werkvertrag, er unterschreibt ihn im Portal. Dafür legt die Beraterin hier die Zahlungsbedingung fest
 * und wählt, wer für uns unterschreibt (genau eine Person, mit ihrer selbst hinterlegten Unterschrift). Ob etwas
 * geht, entscheidet die Datenbank; hier steht nur, was sie dazu sagt.
 */
export function PortalWahlVertrag({
  stand,
  wert,
  onChange,
}: {
  stand: WahlVertrag
  wert: VertragEntwurf
  onChange: (w: VertragEntwurf) => void
}) {
  const { t } = useTranslation()
  const konditionen = useAuswahl('zahlungskondition')
  const wv = stand.werkvertrag
  const gewaehlt = stand.unterzeichner.find((u) => u.id === wert.unterzeichner_id)
  const grund = vertragGrund(stand, wert)
  const erlaubt = stand.konditionen?.length ? stand.konditionen : null
  const max = maxRaten(stand)

  // Wer es nicht einstellen darf, sieht nur, was gilt.
  if (!stand.darf || !stand.unterschrift_an) {
    return (
      <p className="text-muted-foreground text-xs">
        {stand.aktiv
          ? t('portalWahl.vertrag.gilt', {
              kondition: konditionen.text(stand.kondition),
              name: stand.unterzeichner.find((u) => u.id === stand.unterzeichner_id)?.name ?? '',
            })
          : !stand.unterschrift_an
            ? t('portalWahl.vertrag.aus')
            : stand.freigeber?.length
              ? t('portalWahl.vertrag.nurBerechtigteWer', { namen: stand.freigeber.join(', ') })
              : t('portalWahl.vertrag.nurBerechtigte')}
      </p>
    )
  }

  return (
    <div className="border-border flex flex-col gap-3 rounded-md border p-3">
      <label className="flex items-start gap-2 font-medium">
        <Checkbox
          className="mt-0.5"
          checked={wert.aktiv}
          onCheckedChange={(an) => {
            onChange({ ...wert, aktiv: an === true })
          }}
        />
        {t('portalWahl.vertrag.schalter')}
      </label>
      <p className="text-muted-foreground text-xs">{t('portalWahl.vertrag.text')}</p>
      {wv && (
        <p className={wv.aus_portal ? 'text-muted-foreground text-xs' : 'text-warn text-xs'} role="status">
          {t(wv.aus_portal ? 'portalWahl.vertrag.entstanden' : 'portalWahl.vertrag.besteht', {
            nummer: wv.nummer,
            betrag: formatChf(wv.betrag_rappen, { mitWaehrung: true }),
          })}
        </p>
      )}
      {wert.aktiv && (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium">{t('portalWahl.vertrag.kondition')}</span>
            <Filterchips
              einzeln
              beschriftung={t('portalWahl.vertrag.kondition')}
              // Dieselbe Auswahl wie beim Auftrag (Einstellung); was schon gewählt ist, bleibt sichtbar.
              optionen={konditionen.werte
                .filter((k) => !erlaubt || erlaubt.includes(k.schluessel) || k.schluessel === wert.kondition)
                .map((k) => ({ wert: k.schluessel, text: konditionen.text(k.schluessel) }))}
              gewaehlt={[wert.kondition]}
              onChange={(w) => {
                if (!w[0]) return
                // «Eigene Raten» startet mit der bisher gewählten Vorlage, damit man nur anpasst.
                const raten =
                  w[0] === 'eigene' && wert.raten.length === 0
                    ? ratenStart(konditionen.finde(wert.kondition)?.eigenschaften).slice(0, max)
                    : wert.raten
                onChange({ ...wert, kondition: w[0], raten })
              }}
            />
          </div>
          {wert.kondition === 'eigene' && (
            <PortalWahlRaten
              raten={wert.raten}
              max={max}
              onChange={(raten) => {
                onChange({ ...wert, raten })
              }}
            />
          )}
          {wert.kondition === 'anzahlung' && (
            <Feld id="wahl-anzahlung" label={t('portalWahl.vertrag.anzahlung')} pflicht>
              <Input
                id="wahl-anzahlung"
                inputMode="decimal"
                value={wert.anzahlung}
                onChange={(e) => {
                  onChange({ ...wert, anzahlung: e.target.value })
                }}
              />
            </Feld>
          )}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium">{t('portalWahl.vertrag.unterzeichner')}</span>
            {stand.unterzeichner.length === 0 ? (
              <p className="text-warn text-xs">{t('portalWahl.vertrag.niemand')}</p>
            ) : (
              <Filterchips
                einzeln
                beschriftung={t('portalWahl.vertrag.unterzeichner')}
                optionen={stand.unterzeichner.map((u) => ({ wert: u.id, text: u.name }))}
                gewaehlt={wert.unterzeichner_id ? [wert.unterzeichner_id] : []}
                onChange={(w) => {
                  if (w[0]) onChange({ ...wert, unterzeichner_id: w[0] })
                }}
              />
            )}
            {gewaehlt?.bereit && (
              <p className="text-muted-foreground text-xs">{t('portalWahl.vertrag.bereit', { name: gewaehlt.name })}</p>
            )}
          </div>
          {grund && (
            <p className="text-warn text-xs" role="status">
              {t(`portalWahl.vertrag.gruende.${grund.art}`, { name: grund.name })}
            </p>
          )}
        </>
      )}
    </div>
  )
}
