import { ClipboardCheck, FileUp, ListPlus, Plus, Warehouse } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { Filterchips } from '@/components/shared/Filterchips'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatChf } from '@/lib/format'
import { hatRecht } from '@/lib/rechte'
import { spaltenHelfer } from '@/lib/tabelle'
import { melde } from '@/services/meldungen'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAktion } from '../hooks/useAktion'
import { useLager, useLagerorte } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { nachbestellen } from '../services/lager'
import type { LagerZeile } from '../types'
import { InventurDialog } from './InventurDialog'
import { LagerImportDialog } from './LagerImportDialog'
import { LagerBuchenDialog } from './LagerBuchenDialog'
import { Suchfeld, Werkzeugleiste } from '@/components/shared/Werkzeugleiste'
import { LAGER_PLANUNG } from '../lib/zusaetze'

const FILTER = ['alle', 'unter', 'reserviert'] as const
type Filter = (typeof FILTER)[number]
const spalte = spaltenHelfer<LagerZeile>()

const MERKEN = 'einkauf.lagerort'

function gemerkt(): string | null {
  try {
    return localStorage.getItem(MERKEN)
  } catch {
    return null
  }
}

/**
 * Lager (bei mehreren oben umschalten): Bereich und Lagerplatz, Bestand, für Projekte reserviert, frei, unterwegs, Mindestmenge,
 * EKP und Lagerwert. Ein Klick öffnet die Buchung; «Nachbestellen» legt Entwürfe für alles unter der Mindestmenge
 * an, «Inventur» zählt alles in einem Durchgang, «Import» übernimmt die bisherige Lagertabelle.
 */
export function Lager({ onBestellung }: { onBestellung: (id: string) => void }) {
  const { t } = useTranslation()
  const lager = useLager()
  const orte = useLagerorte().data ?? []
  const [ortId, setOrtId] = useState<string | null>(gemerkt)
  const lagerort = orte.find((o) => o.id === ortId) ?? orte[0]
  const ich = useAnmeldung((z) => z.ich)
  const preise = hatRecht(ich, 'preise')
  const [importieren, setImportieren] = useState(false)
  const { laeuft, aus } = useAktion()
  const [filter, setFilter] = useState<Filter>('alle')
  const [suche, setSuche] = useState('')
  const [buchen, setBuchen] = useState<LagerZeile | 'neu' | null>(null)
  const [inventur, setInventur] = useState(false)
  const { text: bereichText } = useAuswahl('lagerbereich')
  const imLager = useMemo(
    () => (lager.data ?? []).filter((z) => !lagerort || z.lagerort_id === lagerort.id),
    [lager.data, lagerort],
  )
  const unter = imLager.filter((z) => z.unter_mindest)
  const lagerwert = imLager.reduce((s, z) => s + (z.lagerwert_rappen ?? 0), 0)
  const mitEkp = imLager.some((z) => z.ekp_rappen !== null)
  const waehleOrt = (id: string) => {
    setOrtId(id)
    try {
      localStorage.setItem(MERKEN, id)
    } catch {
      /* ohne Speicher bleibt die Wahl nur bis zum Neuladen */
    }
  }

  const spalten = useMemo(
    () =>
      spalte.columns([
        spalte.accessor('artikel', {
          header: t('einkauf.lager.artikel'),
          cell: (c) => (
            <span className="flex max-w-[24rem] min-w-0 flex-col">
              <span className="line-clamp-2 font-medium">{c.getValue()}</span>
              <span className="text-muted-foreground truncate text-xs">{c.row.original.artikelnummer}</span>
            </span>
          ),
        }),
        ...(LAGER_PLANUNG
          ? [
              spalte.accessor((z) => z.lagerplatz ?? '', {
                id: 'lagerplatz',
                header: t('einkauf.lager.platz'),
                cell: (c) => (
                  <span className="flex flex-col">
                    <span className="text-sm">{c.getValue() || '–'}</span>
                    {c.row.original.bereich && (
                      <span className="text-muted-foreground text-xs">{bereichText(c.row.original.bereich)}</span>
                    )}
                  </span>
                ),
              }),
            ]
          : []),
        spalte.accessor('menge', {
          header: t('einkauf.lager.bestand'),
          cell: (c) => <span className="zahlen">{formatMenge(c.getValue())}</span>,
        }),
        spalte.accessor('reserviert', {
          header: t('einkauf.lager.reserviert'),
          cell: (c) => <span className="zahlen">{formatMenge(c.getValue())}</span>,
          meta: { nurBreit: true },
        }),
        spalte.accessor('frei', {
          header: t('einkauf.lager.frei'),
          cell: (c) =>
            c.row.original.unter_mindest ? (
              <Badge ton="warnung">{formatMenge(c.getValue())}</Badge>
            ) : (
              <span className="zahlen">{formatMenge(c.getValue())}</span>
            ),
        }),
        spalte.accessor('unterwegs', {
          header: t('einkauf.lager.unterwegs'),
          cell: (c) => <span className="zahlen">{c.getValue() ? formatMenge(c.getValue()) : '–'}</span>,
          meta: { nurBreit: true },
        }),
        spalte.accessor((z) => z.mindestmenge ?? -1, {
          id: 'mindest',
          header: t('einkauf.lager.mindest'),
          cell: (c) => (
            <span className="zahlen">
              {c.row.original.mindestmenge === null ? '–' : formatMenge(c.row.original.mindestmenge)}
            </span>
          ),
          meta: { nurBreit: true },
        }),
        ...(mitEkp
          ? [
              spalte.accessor((z) => z.ekp_rappen ?? -1, {
                id: 'ekp',
                header: t('einkauf.lager.ekp'),
                cell: (c) => (
                  <span className="zahlen">
                    {c.row.original.ekp_rappen === null ? '–' : formatChf(c.row.original.ekp_rappen)}
                  </span>
                ),
                meta: { nurBreit: true },
              }),
              spalte.accessor((z) => z.lagerwert_rappen ?? -1, {
                id: 'lagerwert',
                header: t('einkauf.lager.lagerwert'),
                cell: (c) => (
                  <span className="zahlen">
                    {c.row.original.lagerwert_rappen === null ? '–' : formatChf(c.row.original.lagerwert_rappen)}
                  </span>
                ),
                meta: { nurBreit: true },
              }),
            ]
          : []),
      ]),
    [t, mitEkp, bereichText],
  )
  const daten = useMemo(() => {
    const s = suche.trim().toLowerCase()
    return imLager.filter(
      (z) =>
        (filter === 'alle' || (filter === 'unter' ? z.unter_mindest : z.reserviert > 0)) &&
        (!s || `${z.artikel} ${z.artikelnummer ?? ''} ${z.lagerplatz ?? ''}`.toLowerCase().includes(s)),
    )
  }, [imLager, filter, suche])

  const auffuellen = () =>
    void aus(async () => {
      if (!lagerort) return
      const r = await nachbestellen(lagerort.id)
      melde(r.bestellungen.length ? 'ok' : 'info', {
        de: `${String(r.bestellungen.length)} Entwürfe angelegt${r.ohne_lieferant ? `, ${String(r.ohne_lieferant)} ohne Lieferant` : ''}`,
        fr: `${String(r.bestellungen.length)} brouillon(s) créé(s)${r.ohne_lieferant ? `, ${String(r.ohne_lieferant)} sans fournisseur` : ''}`,
      })
      const erste = r.bestellungen[0]
      if (erste) onBestellung(erste)
    })

  return (
    <div className="flex flex-col gap-3">
      <Werkzeugleiste
        suche={
          <Suchfeld
            beschriftung={t('einkauf.lager.suche')}
            value={suche}
            onChange={(e) => {
              setSuche(e.target.value)
            }}
          />
        }
        rechts={
          <>
            <Button variant="secondary" laedt={laeuft} disabled={unter.length === 0} onClick={auffuellen}>
              <ListPlus />
              {t('einkauf.lager.nachbestellen')}
            </Button>
            {preise && lagerort && (
              <Button
                variant="secondary"
                onClick={() => {
                  setImportieren(true)
                }}
              >
                <FileUp />
                {t('einkauf.import.knopf')}
              </Button>
            )}
            {LAGER_PLANUNG && (
              <Button
                variant="secondary"
                disabled={!imLager.length}
                onClick={() => {
                  setInventur(true)
                }}
              >
                <ClipboardCheck />
                {t('einkauf.inventur.knopf')}
              </Button>
            )}
            <Button
              onClick={() => {
                setBuchen('neu')
              }}
            >
              <Plus />
              {t('einkauf.lager.buchen')}
            </Button>
          </>
        }
      >
        {orte.length > 1 && lagerort && (
          <Filterchips
            einzeln
            beschriftung={t('einkauf.lager.ort')}
            optionen={orte.map((o) => ({ wert: o.id, text: o.name }))}
            gewaehlt={[lagerort.id]}
            onChange={([id]) => {
              if (id) waehleOrt(id)
            }}
          />
        )}
        <Filterchips
          einzeln
          beschriftung={t('einkauf.filter')}
          optionen={FILTER.map((f) => ({
            wert: f,
            text: t(`einkauf.lager.filter.${f}`),
            ...(f === 'unter' ? { anzahl: unter.length } : {}),
          }))}
          gewaehlt={[filter]}
          onChange={([f]) => {
            if (f) setFilter(f as Filter)
          }}
        />
      </Werkzeugleiste>
      {lager.error ? (
        <Fehlerzustand details={String(lager.error)} onNochmal={() => void lager.refetch()} />
      ) : (
        <>
          {mitEkp && (
            <p className="text-muted-foreground text-sm">
              {t('einkauf.lager.wertTotal', { wert: formatChf(lagerwert, { mitWaehrung: true }) })}
            </p>
          )}
          <Datentabelle
            daten={daten}
            spalten={spalten}
            laedt={lager.isPending}
            kennung={(z) => z.id}
            onOeffnen={setBuchen}
            beschriftung={lagerort?.name ?? t('einkauf.reiter.lager')}
            leer={<Leerzustand icon={Warehouse} titel={t('einkauf.lager.leer')} text={t('einkauf.lager.leerText')} />}
          />
        </>
      )}
      {importieren && lagerort && (
        <LagerImportDialog
          lagerortId={lagerort.id}
          lagerort={lagerort.name}
          onSchliessen={() => {
            setImportieren(false)
          }}
        />
      )}
      {inventur && lagerort && (
        <InventurDialog
          lagerortId={lagerort.id}
          zeilen={imLager}
          onSchliessen={() => {
            setInventur(false)
          }}
        />
      )}
      {buchen && lagerort && (
        <LagerBuchenDialog
          lagerortId={lagerort.id}
          zeile={buchen === 'neu' ? null : buchen}
          onSchliessen={() => {
            setBuchen(null)
          }}
        />
      )}
    </div>
  )
}
