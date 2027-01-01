import { Download, ReceiptText } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { Filterchips } from '@/components/shared/Filterchips'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { herunterladen } from '@/lib/datei'
import { formatChf } from '@/lib/format'
import { useRechnungen } from '../hooks/useRechnungen'
import { heuteZuerich, rechnungenCsv } from '../lib/rechnung'
import { RECHNUNG_FILTER_V234, type RechnungFilter } from '../types'
import { useFirmen } from '../hooks/useRechnungen'
import { rechnungSpalten } from './rechnungSpalten'
import { Suchfeld, Werkzeugleiste } from '@/components/shared/Werkzeugleiste'
import { useMandat } from '@/stores/mandat'

/**
 * Liste der Rechnungen mit Filtern (offen, überfällig, gemahnt, nicht versendet, Mahnsperre, Entwürfe, bezahlt,
 * alle), Suche und «Liste exportieren». Der Filter kommt von der Seite, damit die Übersicht ihn setzen kann.
 */
export function RechnungListe({
  aktiveId,
  onOeffnen,
  filter,
  onFilter: setFilter,
  quelle,
  onZuVerrechnen,
}: {
  aktiveId: string | null
  onOeffnen: (id: string) => void
  filter: RechnungFilter
  onFilter: (f: RechnungFilter) => void
  /** Nur Rechnungen aus dem CRM oder nur die direkt in AbaNinja gestellten (Reiter wie V234); leer = alle. */
  quelle?: 'crm' | 'abaninja'
  /** Öffnet «Zu verrechnen»: der Reiter steht wie in V234 nicht in der Leiste, der leere Zustand verweist darauf. */
  onZuVerrechnen?: () => void
}) {
  const { t, i18n } = useTranslation()
  // Chris 31.12.2026: Halora hat nur Muri, darum im Mandat Halora keine Muri/Bulle-Wahl.
  const halora = useMandat((z) => z.aktiv) === 'halora'
  const [suche, setSuche] = useState('')
  const [standort, setStandort] = useState<'alle' | 'muri' | 'bulle'>('alle')
  const firmen = useFirmen()
  const liste = useRechnungen(filter)
  const spalten = useMemo(() => rechnungSpalten(t), [t])
  // Muri = deutschsprachige GmbH, Bulle = Sàrl (Sprache der Firma), wie die Standorte in V234.
  const standortVon = useCallback(
    (firmaId: string) => ((firmen.data ?? []).find((f) => f.id === firmaId)?.sprache === 'fr' ? 'bulle' : 'muri'),
    [firmen.data],
  )
  const daten = useMemo(() => {
    const s = suche.trim().toLowerCase()
    return (liste.data ?? []).filter(
      (r) =>
        (!quelle || (r.quelle ?? 'crm') === quelle) &&
        (standort === 'alle' || standortVon(r.firma_id) === standort) &&
        (!s ||
          `${r.nummer ?? ''} ${r.kunde} ${r.kundennummer ?? ''} ${r.projekt_nummer ?? ''} ${r.titel}`
            .toLowerCase()
            .includes(s)),
    )
  }, [liste.data, suche, quelle, standort, standortVon])
  const offen = daten
    .filter((r) => r.status === 'gestellt' || r.status === 'teilbezahlt')
    .reduce((s, r) => s + r.offen_rappen, 0)

  function exportieren() {
    const sprache = i18n.language === 'fr' ? 'fr' : 'de'
    herunterladen(
      rechnungenCsv(daten, sprache, {
        art: (a) => t(`rechnungen.art.${a}`),
        status: (s) => t(`rechnungen.status.${s}`),
      }),
      `${t('rechnungen.dateiname')}-${heuteZuerich()}.csv`,
      'text/csv;charset=utf-8',
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Werkzeugleiste
        suche={
          <Suchfeld
            beschriftung={t('rechnungen.suche')}
            value={suche}
            onChange={(e) => {
              setSuche(e.target.value)
            }}
          />
        }
        rechts={
          <>
            <Button variant="secondary" disabled={daten.length === 0} onClick={exportieren}>
              <Download />
              {t('rechnungen.export')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <Filterchips
            einzeln
            beschriftung={t('rechnungen.standort')}
            optionen={(halora && standort !== 'bulle'
              ? (['alle', 'muri'] as const)
              : (['alle', 'muri', 'bulle'] as const)
            ).map((w) => ({
              wert: w,
              text: t(`rechnungen.standortwert.${w}`),
            }))}
            gewaehlt={[standort]}
            onChange={([w]) => {
              if (w) setStandort(w as 'alle' | 'muri' | 'bulle')
            }}
          />
          <Filterchips
            beschriftung={t('rechnungen.filter')}
            optionen={RECHNUNG_FILTER_V234.map((f) => ({ wert: f, text: t(`rechnungen.filterV234.${f}`) }))}
            gewaehlt={filter === 'alle' ? [] : [filter]}
            onChange={(w) => {
              // Ein Filter zugleich; nochmals klicken hebt ihn auf (alle), wie V234.
              setFilter((w.find((x) => x !== filter) ?? 'alle') as RechnungFilter)
            }}
          />
        </div>
      </Werkzeugleiste>
      {offen > 0 && (
        <p className="text-muted-foreground text-sm">
          {t('rechnungen.summeOffen', { betrag: formatChf(offen, { mitWaehrung: true }) })}
        </p>
      )}
      {liste.error ? (
        <Fehlerzustand details={String(liste.error)} onNochmal={() => void liste.refetch()} />
      ) : (
        <Datentabelle
          daten={daten}
          spalten={spalten}
          laedt={liste.isPending}
          kennung={(r) => r.id}
          aktiveId={aktiveId}
          onOeffnen={(r) => {
            onOeffnen(r.id)
          }}
          beschriftung={t('rechnungen.reiter.rechnungen')}
          leer={
            <Leerzustand
              icon={ReceiptText}
              titel={t('rechnungen.leer')}
              text={t('rechnungen.leerText')}
              aktion={
                onZuVerrechnen && (
                  <Button variant="secondary" onClick={onZuVerrechnen}>
                    {t('rechnungen.reiter.verrechnen')}
                  </Button>
                )
              }
            />
          }
        />
      )}
    </div>
  )
}
