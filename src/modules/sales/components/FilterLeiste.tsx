import { useMemo, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FilterBereich } from '@/components/shared/FilterBereich'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Filterchips } from '@/components/shared/Filterchips'
import { MehrfachFilter } from '@/components/shared/MehrfachFilter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { useTaste } from '@/hooks/useTaste'
import { useMandat } from '@/stores/mandat'
import { useAussendienst, useRegionen } from '../hooks/useVerkauf'
import { herkunftVon, passtZuFilter } from '../lib/geschaeft'
import { LEERER_FILTER, type Geschaeft, type VerkaufFilter } from '../types'

interface FilterLeisteProps {
  filter: VerkaufFilter
  onChange: (f: VerkaufFilter) => void
  /** Anzahl Treffer rechts, z. B. «42 Geschäfte». */
  anzahl?: string
  /** Weiterer Knopf vor der Anzahl, z. B. «Spalten» in der Pipeline. */
  zusatz?: ReactNode
  /** Alle Geschäfte der Ansicht (ungefiltert); daraus kommen die Zahlen an Standort, Herkunft und Person. */
  basis?: readonly Geschaeft[]
  /** Ist eine Quelle ein Lead-Anbieter (gekauft)? */
  istAnbieter?: (quelle: string) => boolean
}

type Feld = 'standorte' | 'herkunft' | 'personen'

/** Wer ein Geschäft hat: wer den Termin macht, sonst wer zuständig ist (wie in der Zeile). */
const personVon = (g: Geschaeft) => g.terminPersonId ?? g.personId ?? ''

const ALLE = '_alle'

/**
 * Filter über Pipeline, Liste und Regionen (V233: Suche, Region Alle/Muri/Bulle, Person, Quelle, Tour).
 * Sichtbar bleiben Suche und Standort (Muri/Bulle); Herkunft (gekauft/gefunden), Person, Quelle und Region liegen
 * hinter «Filter», dort als Knöpfe mit Zahl wie im alten CRM (Chris 03.12.2026: «nur Hauptfilter offen»). Der Bereich
 * klappt von selbst auf, solange einer davon gesetzt ist. Jede Zahl rechnet mit den übrigen Filtern. Leer heisst «alle».
 */
export function FilterLeiste({ filter, onChange, anzahl, zusatz, basis, istAnbieter }: FilterLeisteProps) {
  const { t } = useTranslation()
  const personen = useAussendienst()
  const regionen = useRegionen()
  const quellen = useAuswahl('quelle')
  const suchfeld = useRef<HTMLInputElement>(null)
  useTaste('/', () => suchfeld.current?.focus(), true, t('kuerzel.suche'))
  const gefiltert = JSON.stringify(filter) !== JSON.stringify(LEERER_FILTER)
  // Halora hat keinen Standort Bulle: der Knopf bleibt weg, ausser es gibt dort doch ein Geschäft oder er ist gewählt.
  const halora = useMandat((z) => z.aktiv) === 'halora'
  const zeigeBulle = !halora || filter.standorte.includes('bulle') || (basis ?? []).some((g) => g.standort === 'bulle')
  const eins = (liste: string[]) => liste[0] ?? ALLE
  const setze = (feld: keyof Omit<VerkaufFilter, 'suche'>) => (w: string[]) => {
    onChange({ ...filter, [feld]: w })
  }

  const versteckt =
    (filter.quellen.length > 0 ? 1 : 0) +
    (filter.regionen.length > 0 ? 1 : 0) +
    ((filter.herkunft ?? []).length > 0 ? 1 : 0) +
    (filter.personen.length > 0 ? 1 : 0)

  // Je Knopfreihe zählen, was die übrigen Filter durchlassen (die eigene Reihe auf «Alle» gestellt).
  const zahlen = useMemo(() => {
    const zaehle = (feld: Feld, schluessel: (g: Geschaeft) => string) => {
      const m = new Map<string, number>()
      for (const g of basis ?? []) {
        if (!passtZuFilter(g, { ...filter, [feld]: [] }, istAnbieter)) continue
        m.set(ALLE, (m.get(ALLE) ?? 0) + 1)
        const k = schluessel(g)
        m.set(k, (m.get(k) ?? 0) + 1)
      }
      return m
    }
    return {
      standorte: zaehle('standorte', (g) => g.standort ?? ''),
      herkunft: zaehle('herkunft', (g) => (istAnbieter ? herkunftVon(g, istAnbieter) : '')),
      personen: zaehle('personen', personVon),
    }
  }, [basis, filter, istAnbieter])
  const zahl = (feld: Feld, wert: string) => (basis ? (zahlen[feld].get(wert) ?? 0) : undefined)
  const mitZahl = (feld: Feld, wert: string, text: string) => {
    const n = zahl(feld, wert)
    return n === undefined ? { wert, text } : { wert, text, anzahl: n }
  }
  // Personen als Knöpfe: nur wer gerade Leads hat (oder gewählt ist), sonst wird die Reihe lang.
  const personKnoepfe = (personen.data ?? []).filter(
    (p) => !basis || filter.personen.includes(p.id) || (zahl('personen', p.id) ?? 0) > 0,
  )

  return (
    <FilterBereich
      aktiv={versteckt}
      zuruecksetzen={gefiltert}
      onZuruecksetzen={() => {
        onChange(LEERER_FILTER)
      }}
      vorne={
        <>
          <Suchfeld
            ref={suchfeld}
            kuerzel="/"
            beschriftung={t('verkauf.suche')}
            value={filter.suche}
            onChange={(e) => {
              onChange({ ...filter, suche: e.target.value })
            }}
          />
          <Filterchips
            beschriftung={t('verkauf.standort')}
            einzeln
            optionen={[
              mitZahl('standorte', ALLE, t('verkauf.alle')),
              mitZahl('standorte', 'muri', 'Muri'),
              ...(zeigeBulle ? [mitZahl('standorte', 'bulle', 'Bulle')] : []),
            ]}
            gewaehlt={[eins(filter.standorte)]}
            onChange={(w) => {
              setze('standorte')(w[0] === ALLE || !w[0] ? [] : w)
            }}
          />
        </>
      }
      hinten={
        <>
          {zusatz}
          {anzahl && (
            <p className="text-muted-foreground ml-auto self-center text-sm" aria-live="polite">
              {anzahl}
            </p>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-2">
        {istAnbieter && (
          <Filterchips
            beschriftung={t('verkauf.herkunftFilter.titel')}
            einzeln
            optionen={[
              mitZahl('herkunft', ALLE, t('verkauf.herkunftFilter.alle')),
              mitZahl('herkunft', 'gekauft', t('verkauf.herkunftFilter.gekauft')),
              mitZahl('herkunft', 'gefunden', t('verkauf.herkunftFilter.gefunden')),
            ]}
            gewaehlt={[eins(filter.herkunft ?? [])]}
            onChange={(w) => {
              setze('herkunft')(w[0] === ALLE || !w[0] ? [] : w)
            }}
          />
        )}
        {/* Eine Person: Knöpfe mit Zahl; mehrere zugleich (aus einer gespeicherten Ansicht) zeigt die Auswahl. */}
        {filter.personen.length > 1 ? (
          <MehrfachFilter
            beschriftung={t('verkauf.person')}
            alleText={t('verkauf.allePersonen')}
            className="w-40"
            gewaehlt={filter.personen}
            onChange={setze('personen')}
            optionen={(personen.data ?? []).map((p) => ({ wert: p.id, text: p.vorname }))}
          />
        ) : (
          <Filterchips
            beschriftung={t('verkauf.person')}
            einzeln
            optionen={[
              mitZahl('personen', ALLE, t('verkauf.allePersonen')),
              ...personKnoepfe.map((p) => mitZahl('personen', p.id, p.vorname)),
            ]}
            gewaehlt={[eins(filter.personen)]}
            onChange={(w) => {
              setze('personen')(w[0] === ALLE || !w[0] ? [] : w)
            }}
          />
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:flex">
        <MehrfachFilter
          beschriftung={t('verkauf.quelle')}
          alleText={t('verkauf.alleQuellen')}
          className="sm:w-48"
          gewaehlt={filter.quellen}
          onChange={setze('quellen')}
          optionen={quellen.werte.map((q) => ({ wert: q.schluessel, text: quellen.text(q.schluessel) }))}
        />
        <MehrfachFilter
          beschriftung={t('verkauf.region')}
          alleText={t('verkauf.alleRegionen')}
          className="sm:w-56"
          gewaehlt={filter.regionen}
          onChange={setze('regionen')}
          optionen={(regionen.data ?? []).map((r) => ({ wert: r.id, text: `${r.nummer ?? ''} ${r.name}`.trim() }))}
        />
      </div>
    </FilterBereich>
  )
}
