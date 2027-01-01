import { FileSpreadsheet, MessageSquareText, Plus, Users } from 'lucide-react'
import { Suspense, lazy, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { useGemerkterFilter } from '@/hooks/useGemerkterFilter'
import { useKuerzelAnzeige, useTaste } from '@/hooks/useTaste'
import { ReiterMehr, reiterKnopfKlasse, reiterListeKlasse, teileReiter } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useAnbieter } from '../hooks/useAnbieter'
import { useGeschaefte } from '../hooks/useVerkauf'
import { istListenLead, passtZuFilter } from '../lib/geschaeft'
import { LEERER_FILTER, SICHTBARE_ANSICHTEN, type VerkaufAnsicht, type VerkaufFilter } from '../types'
import { AnfragenKnopf } from './AnfragenKnopf'
import { FilterLeiste } from './FilterLeiste'
import { OrdnerKnopf } from './OrdnerKnopf'
import { SpaltenWahl } from './SpaltenWahl'

const ZuTun = lazy(() => import('./ZuTun'))
const Pipeline = lazy(() => import('./Pipeline'))
const LeadListe = lazy(() => import('./LeadListe'))
const Tagesroute = lazy(() => import('./Tagesroute'))
const Tour = lazy(() => import('./Tour'))
const Wochenkalender = lazy(() => import('./Wochenkalender'))
const Regionen = lazy(() => import('./Regionen'))
const Monatsbericht = lazy(() => import('./Monatsbericht'))
const Steuerung = lazy(() => import('./Steuerung'))
const LeadAkte = lazy(() => import('./LeadAkte'))
const LeadDialog = lazy(() => import('./LeadDialog'))
const ExcelImport = lazy(() => import('./ExcelImport'))
const SmsListe = lazy(() => import('./SmsListe'))
const VorOrtHeute = lazy(() => import('./VorOrtHeute'))

export interface VerkaufProps {
  ansicht: VerkaufAnsicht
  /** Offenes Geschäft aus der Adresse (?lead=…). */
  leadId: string | null
  neu: boolean
  /** Mail aus dem Posteingang, aus der ein Lead entstehen soll (?ausMail=…). */
  ausMail?: string | null
  /** Vor-Ort-Modus (?vorort=1): mit Lead die Checkliste, ohne Lead die Termine von heute. */
  vorOrt?: boolean
  onAdresse: (a: {
    ansicht?: VerkaufAnsicht
    lead?: string | null
    neu?: boolean
    ausMail?: string | null
    vorOrt?: boolean
  }) => void
}

/** Ansichten mit der gemeinsamen Filterleiste; Route, Tour und Kalender haben ihre eigene Auswahl. */
const MIT_FILTER = new Set<VerkaufAnsicht>(['pipeline', 'liste', 'regionen'])

/**
 * «Leads» mit den Reitern wie im alten CRM V234: Leads, Route, Kalender, Monatsbericht (Chris 03.12.2026).
 * Die Ansichten aus dem Neuentwurf vom 02.11.2026 (Zu tun, Pipeline, Tagesroute, Regionen, Steuerung) sind
 * ausgeblendet (`VERKAUF_ZUSAETZE`). Alle Ansichten arbeiten mit denselben Geschäften; ein Klick öffnet die
 * Lead-Akte als ganze Seite (?lead=…).
 */
export default function Verkauf({ ansicht, leadId, neu, ausMail = null, vorOrt = false, onAdresse }: VerkaufProps) {
  const { t } = useTranslation()
  const geschaefte = useGeschaefte()
  // Personen, Quellen, Regionen bleiben gemerkt (je Person); die Suche beginnt jedes Mal leer.
  const [gemerkt, setGemerkt] = useGemerkterFilter<VerkaufFilter>('verkauf', LEERER_FILTER)
  const [suche, setSuche] = useState('')
  const filter = useMemo(() => ({ ...gemerkt, suche }), [gemerkt, suche])
  const setFilter = (f: VerkaufFilter) => {
    setSuche(f.suche)
    const ohneSuche = { ...f, suche: '' }
    if (JSON.stringify(ohneSuche) !== JSON.stringify(gemerkt)) setGemerkt(ohneSuche)
  }
  const [dialog, setDialog] = useState<'excel' | 'sms' | null>(null)
  const [ordnerDatei, setOrdnerDatei] = useState<File | undefined>()
  const verzoegert = useDeferredValue(filter)
  const oeffne = (id: string | null) => {
    onAdresse({ lead: id })
  }

  useTaste(
    'n',
    () => {
      onAdresse({ neu: true })
    },
    true,
    t('kuerzel.neuerLead'),
  )
  useKuerzelAnzeige(`1–${SICHTBARE_ANSICHTEN.length}`, t('kuerzel.ansicht'))
  // Die Tasten 1 bis 4 wechseln die Ansicht, wie die Reiter von links nach rechts.
  const wechsle = useRef(onAdresse)
  useEffect(() => {
    wechsle.current = onAdresse
  })
  useEffect(() => {
    const beiTaste = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return
      const ziel = e.target
      if (ziel instanceof HTMLElement && (ziel.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(ziel.tagName))) return
      if (document.querySelector('[role="dialog"]')) return
      const r = SICHTBARE_ANSICHTEN[Number(e.key) - 1]
      if (r) wechsle.current({ ansicht: r })
    }
    window.addEventListener('keydown', beiTaste)
    return () => {
      window.removeEventListener('keydown', beiTaste)
    }
  }, [])

  const istAnbieter = useAnbieter()
  const gefiltert = useMemo(
    () => (geschaefte.data ?? []).filter((g) => passtZuFilter(g, verzoegert, istAnbieter)),
    [geschaefte.data, verzoegert, istAnbieter],
  )
  // Die Zahlen an den Knöpfen zählen, was die Ansicht zeigt: in der Liste nur Leads, sonst alle Geschäfte.
  const basis = useMemo(
    () => (ansicht === 'liste' ? (geschaefte.data ?? []).filter(istListenLead) : (geschaefte.data ?? [])),
    [geschaefte.data, ansicht],
  )

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Users} titel={t('verkauf.vorschau')} text={t('verkauf.vorschauText')} />
      </div>
    )
  }

  const daten = geschaefte.data ?? []

  // Offener Lead: die Akte als ganze Seite statt der Ansichten (zurück führt in die letzte Ansicht).
  if (leadId) {
    return (
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
        <Suspense fallback={<Skelett className="h-[32rem]" />}>
          <LeadAkte
            key={leadId}
            id={leadId}
            geschaeft={daten.find((g) => g.id === leadId) ?? null}
            onSchliessen={() => {
              oeffne(null)
            }}
            vorOrt={vorOrt}
            onVorOrt={(an) => {
              onAdresse({ lead: leadId, vorOrt: an })
            }}
          />
        </Suspense>
      </div>
    )
  }

  if (vorOrt) {
    return (
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
        <Suspense fallback={<Skelett className="h-[32rem]" />}>
          {geschaefte.isError ? (
            <Fehlerzustand details={String(geschaefte.error)} onNochmal={() => void geschaefte.refetch()} />
          ) : geschaefte.isPending ? (
            <Skelett className="h-64" />
          ) : (
            <VorOrtHeute
              geschaefte={daten}
              onOeffnen={(id) => {
                onAdresse({ lead: id, vorOrt: true })
              }}
              onZurueck={() => {
                onAdresse({ vorOrt: false })
              }}
            />
          )}
        </Suspense>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf
        titel={t('verkauf.titel')}
        beschreibung={t('verkauf.beschreibung')}
        aktionen={
          <>
            <AnfragenKnopf
              ausMail={ausMail}
              onAusMailFertig={(lead) => {
                onAdresse({ ausMail: null, ...(lead ? { lead } : {}) })
              }}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setDialog('sms')
              }}
            >
              <MessageSquareText />
              {t('verkauf.sms.knopf')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setOrdnerDatei(undefined)
                setDialog('excel')
              }}
            >
              <FileSpreadsheet />
              {t('verkauf.excel.knopf')}
            </Button>
            {/* Erst wenn die Geschäfte da sind, sonst hielte der Abgleich alle Excel-Leads für neu. */}
            {geschaefte.data && (
              <OrdnerKnopf
                onExcel={(f) => {
                  setOrdnerDatei(f)
                  setDialog('excel')
                }}
              />
            )}
            <Button
              onClick={() => {
                onAdresse({ neu: true })
              }}
            >
              <Plus />
              {t('verkauf.neu')}
            </Button>
          </>
        }
      />

      <nav aria-label={t('verkauf.ansichten')} className={reiterListeKlasse}>
        {teileReiter(SICHTBARE_ANSICHTEN, ansicht).sichtbar.map((r) => (
          <button
            key={r}
            type="button"
            aria-current={r === ansicht ? 'page' : undefined}
            title={String(SICHTBARE_ANSICHTEN.indexOf(r) + 1)}
            onClick={() => {
              if (r !== ansicht) onAdresse({ ansicht: r })
            }}
            className={reiterKnopfKlasse}
          >
            {t(`verkauf.reiter.${r}`)}
          </button>
        ))}
        <ReiterMehr
          eintraege={teileReiter(SICHTBARE_ANSICHTEN, ansicht).mehr.map((r) => ({
            wert: r,
            inhalt: t(`verkauf.reiter.${r}`),
            onWahl: () => {
              onAdresse({ ansicht: r })
            },
          }))}
        />
      </nav>

      {MIT_FILTER.has(ansicht) && (
        <FilterLeiste
          filter={filter}
          onChange={setFilter}
          basis={basis}
          istAnbieter={istAnbieter}
          zusatz={ansicht === 'pipeline' && <SpaltenWahl geschaefte={gefiltert} />}
          {...(geschaefte.isSuccess
            ? {
                anzahl:
                  ansicht === 'liste'
                    ? t('verkauf.anzahlLeads', { count: gefiltert.filter(istListenLead).length })
                    : t('verkauf.anzahl', { count: gefiltert.length }),
              }
            : {})}
        />
      )}

      {geschaefte.isError ? (
        <Fehlerzustand details={String(geschaefte.error)} onNochmal={() => void geschaefte.refetch()} />
      ) : geschaefte.isPending ? (
        <div className="grid gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skelett key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <Suspense fallback={<Skelett className="h-96" />}>
          {ansicht === 'zutun' && <ZuTun geschaefte={daten} onOeffnen={oeffne} />}
          {ansicht === 'steuerung' && <Steuerung geschaefte={daten} />}
          {ansicht === 'pipeline' && <Pipeline geschaefte={gefiltert} aktiveId={leadId} onOeffnen={oeffne} />}
          {ansicht === 'liste' && (
            <LeadListe
              geschaefte={gefiltert}
              filter={filter}
              onFilter={setFilter}
              aktiveId={leadId}
              onOeffnen={oeffne}
            />
          )}
          {ansicht === 'tagesroute' && <Tagesroute geschaefte={daten} onOeffnen={oeffne} />}
          {ansicht === 'tour' && <Tour geschaefte={daten} onOeffnen={oeffne} />}
          {ansicht === 'kalender' && <Wochenkalender geschaefte={daten} onOeffnen={oeffne} />}
          {ansicht === 'regionen' && <Regionen geschaefte={gefiltert} onOeffnen={oeffne} />}
          {ansicht === 'bericht' && <Monatsbericht onOeffnen={oeffne} />}
        </Suspense>
      )}

      <Suspense>
        {neu && (
          <LeadDialog
            onSchliessen={(id) => {
              onAdresse({ neu: false, ...(id ? { lead: id } : {}) })
            }}
          />
        )}
        {dialog === 'excel' && (
          <ExcelImport
            geschaefte={daten}
            datei={ordnerDatei}
            onSchliessen={() => {
              setDialog(null)
              setOrdnerDatei(undefined)
            }}
          />
        )}
        {dialog === 'sms' && (
          <SmsListe
            onSchliessen={() => {
              setDialog(null)
            }}
          />
        )}
      </Suspense>
    </div>
  )
}
