import { ArrowLeft, CloudDownload, FileSpreadsheet, FileUp, Tag } from 'lucide-react'
import { Suspense, lazy, useDeferredValue, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { useAuswahl } from '@/hooks/useAuswahl'
import { reiterKnopfKlasse, reiterListeKlasse, reiterWieAlt } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useDarfPreise, useImporte, usePreisliste, usePreisRegeln } from '../hooks/usePreise'
import { hinweise } from '../lib/hinweise'
import { PREIS_REITER_V234, type PreisAnsicht, type PreisHinweis } from '../types'
import { PreisKennzahlen } from './PreisKennzahlen'

const PreisListe = lazy(() => import('./PreisListe'))
const Kundenansicht = lazy(() => import('./Kundenansicht'))
const Kalkulation = lazy(() => import('./Kalkulation'))
const ArtikelAkte = lazy(() => import('./ArtikelAkte'))
const ExcelImportDialog = lazy(() => import('./ExcelImportDialog'))
const PreisImportDialog = lazy(() => import('./PreisImportDialog'))
const Preisaenderungen = lazy(() => import('./Preisaenderungen'))
const Regeln = lazy(() => import('./Regeln'))

export interface PreiseProps {
  ansicht: PreisAnsicht | null
  /** Offener Artikel (?artikel=…). */
  artikelId: string | null
  /** Kalkulation zu dieser Offerte (?offerte=…), kommt aus der Offert-Akte. */
  offerteId: string | null
  /** Gespeicherte Kalkulation (?kalkulation=…), kommt aus der Glocke (Freigabe). */
  kalkulationId: string | null
  onAdresse: (a: {
    ansicht?: PreisAnsicht
    artikel?: string | null
    offerte?: string | null
    kalkulation?: string | null
  }) => void
}

/**
 * «Preise» (V59, V61, V80, V89, V226): Kundenansicht für alle (Startansicht, damit vor dem Kunden nichts
 * Internes erscheint), Preisliste und Archiv mit Einkauf und Marge und die Kalkulation. Ohne Recht «preise» ist nur die Kundenansicht da (aus Marge und VK liesse sich der
 * Einkauf zurückrechnen); die Datenbank liefert dann auch keine Einkaufspreise.
 */
export default function Preise({ ansicht, artikelId, offerteId, kalkulationId, onAdresse }: PreiseProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const darf = useDarfPreise()
  const liste = usePreisliste()
  const kategorien = useAuswahl('artikelkategorie')
  const [suche, setSuche] = useState('')
  const [kategorie, setKategorie] = useState<string[]>([])
  const [importieren, setImportieren] = useState<'excel' | 'datei' | 'eturnity' | null>(null)
  const [hinweis, setHinweis] = useState<PreisHinweis | null>(null)
  const regeln = usePreisRegeln()
  const importe = useImporte(darf)
  const s = useDeferredValue(suche)
  // Wie V234 und Chris 03.12.2026: zuerst «Kundenansicht», die Preisberechnung auf Klick.
  const ziel: PreisAnsicht = darf ? (ansicht ?? 'kunden') : 'kunden'
  // «Preisberechnung» umfasst Aktuell und Archiv (wie V234), darum zählt das Archiv als Preisberechnung.
  const reiter: PreisAnsicht = ziel === 'archiv' ? 'liste' : ziel
  const sichtbar = darf ? reiterWieAlt(PREIS_REITER_V234, reiter) : (['kunden'] as const)

  const imReiter = useMemo(
    () => (liste.data ?? []).filter((a) => (ziel === 'archiv' ? a.archiviertAm !== null : a.archiviertAm === null)),
    [liste.data, ziel],
  )
  const gefunden = useMemo(() => {
    const woerter = s.toLowerCase().split(/\s+/).filter(Boolean)
    return imReiter.filter((a) => woerter.every((w) => a.suchtext.includes(w)))
  }, [imReiter, s])
  const gefiltert = gefunden.filter(
    (a) =>
      (kategorie.length === 0 || kategorie.includes(a.kategorie)) &&
      (ziel !== 'liste' || !hinweis || hinweise(a, regeln.data).includes(hinweis)),
  )

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Tag} titel={t('preise.vorschau')} text={t('preise.vorschauText')} />
      </div>
    )
  }

  const offen = artikelId ? (liste.data ?? []).find((a) => a.id === artikelId) : undefined
  const mitFilter = ziel === 'liste' || ziel === 'archiv' || ziel === 'kunden'

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      {/* Aus der Offert-Akte: immer ein Weg zurück zur Offerte (Prüfung 1.1.2027, «Sackgasse»). */}
      {offerteId && ziel === 'kalkulation' && (
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => {
            void navigate({ to: '/quotes', search: { offerte: offerteId } })
          }}
        >
          <ArrowLeft />
          {t('preise.zurueckOfferte')}
        </Button>
      )}
      <Seitenkopf
        titel={t('preise.titel')}
        beschreibung={t(darf && ziel !== 'kunden' ? 'preise.beschreibung' : 'preise.beschreibungKunden')}
        {...(darf && (ziel === 'liste' || ziel === 'aenderungen')
          ? {
              aktionen: (
                <>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setImportieren('excel')
                    }}
                  >
                    <FileSpreadsheet />
                    {t('preise.import.knopf')}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setImportieren('datei')
                    }}
                  >
                    <FileUp />
                    {t('preise.datei.knopf')}
                  </Button>
                  {/* Chris 30.12.2026: Artikel und Preise kommen aus der Eturnity-Bibliothek. */}
                  <Button
                    onClick={() => {
                      setImportieren('eturnity')
                    }}
                  >
                    <CloudDownload />
                    {t('preise.eturnity.knopf')}
                  </Button>
                </>
              ),
            }
          : {})}
      />

      {sichtbar.length > 1 && (
        <nav aria-label={t('preise.ansichten')} className={reiterListeKlasse}>
          {sichtbar.map((a) => (
            <button
              key={a}
              type="button"
              aria-current={a === reiter ? 'page' : undefined}
              onClick={() => {
                onAdresse({ ansicht: a })
              }}
              className={reiterKnopfKlasse}
            >
              {a === 'kunden' || a === 'liste' ? t(`preise.reiterV234.${a}`) : t(`preise.ansicht.${a}`)}
            </button>
          ))}
        </nav>
      )}
      {darf && (ziel === 'liste' || ziel === 'archiv') && (
        <Filterchips
          einzeln
          beschriftung={t('preise.stand')}
          optionen={[
            { wert: 'liste', text: t('preise.aktuell') },
            { wert: 'archiv', text: t('preise.ansicht.archiv') },
          ]}
          gewaehlt={[ziel]}
          onChange={([a]) => {
            if (a) onAdresse({ ansicht: a as PreisAnsicht })
          }}
        />
      )}
      {darf && ziel === 'liste' && liste.data && (
        <PreisKennzahlen
          artikel={imReiter}
          regeln={regeln.data}
          offeneImporte={(importe.data ?? []).filter((i) => i.status === 'offen').length}
          filter={hinweis}
          onFilter={setHinweis}
          onImporte={() => {
            onAdresse({ ansicht: 'aenderungen' })
          }}
        />
      )}
      {mitFilter && (
        <Suchfeld
          beschriftung={t('preise.suche')}
          placeholder={t('preise.sucheHinweis')}
          value={suche}
          onChange={(e) => {
            setSuche(e.target.value)
          }}
        />
      )}

      {mitFilter && (
        <Filterchips
          beschriftung={t('preise.spalte.kategorie')}
          gewaehlt={kategorie}
          onChange={setKategorie}
          optionen={kategorien.werte
            .map((k) => ({
              wert: k.schluessel,
              text: kategorien.text(k.schluessel),
              anzahl: gefunden.filter((a) => a.kategorie === k.schluessel).length,
            }))
            .filter((o) => o.anzahl > 0)}
        />
      )}

      {liste.error ? (
        <Fehlerzustand details={String(liste.error)} onNochmal={() => void liste.refetch()} />
      ) : liste.isPending ? (
        <Skelett className="h-96" />
      ) : (
        <Suspense fallback={<Skelett className="h-96" />}>
          {(ziel === 'liste' || ziel === 'archiv') && (
            <PreisListe
              artikel={gefiltert}
              alle={liste.data}
              archiv={ziel === 'archiv'}
              aktiveId={artikelId}
              regeln={regeln.data}
              onOeffnen={(id) => {
                onAdresse({ artikel: id })
              }}
            />
          )}
          {ziel === 'kunden' && <Kundenansicht artikel={gefiltert} />}
          {ziel === 'kalkulation' && (
            <Kalkulation
              artikel={liste.data.filter((a) => a.archiviertAm === null)}
              offerteId={offerteId}
              kalkulationId={kalkulationId}
              onOfferte={(id) => {
                onAdresse({ offerte: id, kalkulation: null })
              }}
            />
          )}
          {ziel === 'aenderungen' && (
            <Preisaenderungen
              onDatei={() => {
                setImportieren('datei')
              }}
              onArtikel={(id) => {
                onAdresse({ artikel: id })
              }}
            />
          )}
          {ziel === 'regeln' && <Regeln />}
        </Suspense>
      )}

      <Suspense>
        {artikelId && darf && (
          <ArtikelAkte
            artikel={offen ?? null}
            alle={liste.data ?? []}
            onOeffnen={(id) => {
              onAdresse({ artikel: id })
            }}
            onSchliessen={() => {
              onAdresse({ artikel: null })
            }}
          />
        )}
        {importieren === 'excel' && (
          <ExcelImportDialog
            onSchliessen={() => {
              setImportieren(null)
            }}
          />
        )}
        {(importieren === 'datei' || importieren === 'eturnity') && (
          <PreisImportDialog
            eturnity={importieren === 'eturnity'}
            onSchliessen={(fertig) => {
              setImportieren(null)
              if (fertig) onAdresse({ ansicht: 'aenderungen' })
            }}
          />
        )}
      </Suspense>
    </div>
  )
}
