import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, Link2, PackagePlus, ScanLine, X } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAktion } from '../hooks/useAktion'
import { useLagerCodes } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { deuteCode, type LagerCode } from '../lib/lagerCode'
import { zonenAusPlatz } from '../lib/lagerRaum'
import { anfrage, guete } from '../lib/lagerSuche'
import { artikelCodeMerken } from '../services/lager'
import type { LagerZeile } from '../types'
import { MeldungHinweis } from './BestandMeldung'
import { PruefenBereich } from './BestandPruefen'
import type { AkteBuchung } from './LagerArtikelAkte'
import { LagerScanner } from './LagerScanner'

const Lager3d = lazy(() => import('./Lager3d'))

/** Gelbes Platz-Schild wie auf dem Etikett. */
function Platz({ text, gross = false }: { text: string | null; gross?: boolean }) {
  return (
    <span
      className={cn(
        'bg-surface-2 shrink-0 rounded-md border text-center font-mono font-bold',
        gross ? 'px-3 py-1 text-3xl' : 'w-16 px-1 py-0.5 text-xs',
      )}
    >
      {text || '–'}
    </span>
  )
}

/** Eine Artikelzeile zum Antippen. */
function Zeile({ z, onWahl, mitPlatz = true }: { z: LagerZeile; onWahl: () => void; mitPlatz?: boolean }) {
  return (
    <li>
      <button
        type="button"
        className="active:bg-surface-2 flex w-full items-center gap-3 px-3 py-3 text-left"
        onClick={onWahl}
      >
        {mitPlatz && <Platz text={z.lagerplatz} />}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm">{z.artikel}</span>
          {z.artikelnummer && (
            <span className="text-muted-foreground truncate font-mono text-xs">{z.artikelnummer}</span>
          )}
        </span>
        <span className="zahlen text-sm font-semibold whitespace-nowrap">
          {formatMenge(z.menge)} <span className="text-muted-foreground font-normal">{z.einheit}</span>
        </span>
      </button>
    </li>
  )
}

/**
 * Lager am Handy (Chris 08.12.2026: «mit dem Handy scannen und sehen, wo was ist, wenn man was sucht oder nicht weiss,
 * wo was hinkommt beim Verräumen»). Oben Suche und «Scannen»; der Scan eines Platz-Etiketts zeigt, was im Fach liegt,
 * der Scan einer Packung zeigt gross, wohin sie gehört, mit dem Fach im 3D-Bild und den Knöpfen zum Buchen.
 * Ein unbekannter Strichcode wird einmal einem Artikel zugeordnet und danach wiedererkannt.
 */
export function LagerHandy({
  zeilen,
  bereichText,
  startPlatz,
  onBuchen,
  onEinlagern,
}: {
  zeilen: LagerZeile[]
  bereichText: (schluessel: string) => string
  /** Platz aus dem Link eines Etiketts (`#/stock?platz=K5B1`). */
  startPlatz: string | null
  onBuchen: (z: LagerZeile, art: AkteBuchung) => void
  onEinlagern: (platz: string, bereich: string) => void
}) {
  const { t } = useTranslation()
  const codes = useLagerCodes()
  const { laeuft, aus } = useAktion()
  const [suche, setSuche] = useState('')
  const [scannen, setScannen] = useState(false)
  const [ergebnis, setErgebnis] = useState<LagerCode | null>(startPlatz ? { art: 'platz', platz: startPlatz } : null)
  const s = suche.trim()

  const liste = useMemo(() => {
    if (!s) return [...zeilen].sort((a, b) => (a.lagerplatz ?? '~').localeCompare(b.lagerplatz ?? '~', 'de'))
    const a = anfrage(s)
    return zeilen
      .map((z) => ({
        z,
        g: guete(a, {
          artikel: z.artikel,
          nummer: z.artikelnummer,
          platz: z.lagerplatz,
          weiteres: `${z.bereich ? bereichText(z.bereich) : ''} ${z.notiz ?? ''}`,
        }),
      }))
      .filter((x) => x.g > 0)
      .sort((x, y) => y.g - x.g)
      .map((x) => x.z)
  }, [zeilen, s, bereichText])

  // Inhalt eines Fachs: alle Zeilen, deren Platz auf dieselbe Zone zeigt («K5B1» = «k5 b1»).
  function imFach(platz: string): LagerZeile[] {
    const ziel = zonenAusPlatz(platz).join()
    return zeilen.filter((z) => zonenAusPlatz(z.lagerplatz).join() === ziel)
  }

  const zeigeArtikel = (z: LagerZeile) => {
    setErgebnis({ art: 'artikel', code: '', zeilen: [z] })
    setSuche('')
  }
  const waehlen = ergebnis?.art === 'unbekannt'
  const merken = (z: LagerZeile) => {
    if (ergebnis?.art !== 'unbekannt') return
    const code = ergebnis.code
    void aus(
      async () => {
        await artikelCodeMerken(z.artikel_id, code)
        setErgebnis({ art: 'artikel', code, zeilen: [z] })
        setSuche('')
      },
      { de: 'Code gemerkt', fr: 'Code enregistré' },
    )
  }

  const ergebnisKarte = ergebnis && (
    <section className="bg-surface flex flex-col gap-3 rounded-2xl border p-4" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {ergebnis.art === 'platz'
            ? t('lagerHandy.platzInhalt')
            : ergebnis.art === 'artikel'
              ? t('lagerHandy.liegtIn')
              : t('lagerHandy.unbekannt', { code: ergebnis.code })}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('allgemein.schliessen')}
          onClick={() => {
            setErgebnis(null)
          }}
        >
          <X />
        </Button>
      </div>

      {ergebnis.art === 'artikel' &&
        ergebnis.zeilen.map((z) => (
          <div key={z.id} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Platz text={z.lagerplatz} gross />
              <span className="zahlen text-lg font-semibold">
                {formatMenge(z.menge)} <span className="text-muted-foreground text-sm font-normal">{z.einheit}</span>
              </span>
            </div>
            <div>
              <p className="font-semibold">{z.artikel}</p>
              <p className="text-muted-foreground text-sm">
                {[z.artikelnummer, z.bereich ? bereichText(z.bereich) : null].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="lg"
                onClick={() => {
                  onBuchen(z, 'eingang')
                }}
              >
                <ArrowDownToLine />
                {t('lagerSeite.akte.einlagern')}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  onBuchen(z, 'entnahme')
                }}
              >
                <ArrowUpFromLine />
                {t('lagerSeite.akte.entnehmen')}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  onBuchen(z, 'inventur')
                }}
              >
                <ClipboardCheck />
                {t('lagerHandy.zaehlen')}
              </Button>
            </div>
            <MeldungHinweis
              zeile={z}
              onInventur={() => {
                onBuchen(z, 'inventur')
              }}
            />
            <PruefenBereich zeile={z} gross />
            <Suspense fallback={<div className="bg-surface-2 h-72 rounded-xl" />}>
              <div className="flex flex-col">
                <Lager3d bereich={z.bereich ?? ''} platz={z.lagerplatz ?? ''} />
              </div>
            </Suspense>
          </div>
        ))}

      {ergebnis.art === 'platz' &&
        (() => {
          const inhalt = imFach(ergebnis.platz)
          return (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Platz text={ergebnis.platz} gross />
                <span className="text-muted-foreground text-sm">
                  {t('lagerSeite.artikelImFach', { count: inhalt.length })}
                </span>
              </div>
              {inhalt.length > 0 && (
                <ul className="divide-y rounded-xl border">
                  {inhalt.map((z) => (
                    <Zeile
                      key={z.id}
                      z={z}
                      mitPlatz={false}
                      onWahl={() => {
                        zeigeArtikel(z)
                      }}
                    />
                  ))}
                </ul>
              )}
              <Button
                size="lg"
                onClick={() => {
                  onEinlagern(ergebnis.platz, inhalt[0]?.bereich ?? '')
                }}
              >
                <PackagePlus />
                {t('lagerHandy.hierEinlagern')}
              </Button>
              <Suspense fallback={<div className="bg-surface-2 h-72 rounded-xl" />}>
                <div className="flex flex-col">
                  <Lager3d bereich={inhalt[0]?.bereich ?? ''} platz={ergebnis.platz} />
                </div>
              </Suspense>
            </div>
          )
        })()}

      {ergebnis.art === 'unbekannt' && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">{t('lagerHandy.zuordnenHinweis')}</p>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => {
              onEinlagern('', '')
            }}
          >
            <PackagePlus />
            {t('lagerHandy.neuerArtikel')}
          </Button>
        </div>
      )}
    </section>
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Suchfeld
          className="flex-1"
          beschriftung={t('lagerHandy.suche')}
          value={suche}
          onChange={(e) => {
            setSuche(e.target.value)
          }}
        />
        <Button
          size="lg"
          onClick={() => {
            setScannen(true)
          }}
        >
          <ScanLine />
          {t('lagerHandy.scannen')}
        </Button>
      </div>

      {ergebnisKarte}

      {(!ergebnis || waehlen || s) && (
        <section className="flex flex-col gap-2">
          <h2 className="text-muted-foreground flex items-center gap-1.5 text-sm">
            {waehlen && <Link2 className="size-4" />}
            {waehlen
              ? t('lagerHandy.zuordnen')
              : s
                ? t('lagerHandy.treffer', { count: liste.length })
                : t('lagerHandy.alle', { count: liste.length })}
          </h2>
          <ul className="bg-surface divide-y rounded-2xl border">
            {liste.map((z) => (
              <Zeile
                key={z.id}
                z={z}
                onWahl={() => {
                  if (waehlen) {
                    if (!laeuft) merken(z)
                  } else zeigeArtikel(z)
                }}
              />
            ))}
          </ul>
        </section>
      )}

      {scannen && (
        <LagerScanner
          onCode={(roh) => {
            setScannen(false)
            setSuche('')
            setErgebnis(deuteCode(roh, zeilen, codes.data ?? new Map()))
          }}
          onSchliessen={() => {
            setScannen(false)
          }}
        />
      )}
    </div>
  )
}
