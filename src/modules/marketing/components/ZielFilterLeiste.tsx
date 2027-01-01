import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FilterBereich } from '@/components/shared/FilterBereich'
import { Filterchips } from '@/components/shared/Filterchips'
import { Auswahl } from '@/components/ui/auswahl'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/schalter'
import { GRUPPEN, type Gruppe, type ZielFilter } from '../types'
import { useMandat } from '@/stores/mandat'

const ALLE = '_alle'

/**
 * Filter der Zielgruppe wie V233: Suche, Gruppe und Kanton als Chips mit Anzahl, Sprache, Standort, Kontaktweg,
 * Anlage (ohne Batterie, ohne Wallbox, ohne Wärmepumpe, älter als 3 Jahre) und «Abgemeldete zeigen».
 * Sichtbar bleiben Suche und Gruppe; der Rest liegt hinter «Filter» und klappt auf, solange etwas gesetzt ist
 * (Chris 3.12.2026: «nur Hauptfilter offen»).
 */
export function ZielFilterLeiste({
  filter,
  onFilter,
  gruppen,
  kantone,
}: {
  filter: ZielFilter
  onFilter: (f: ZielFilter) => void
  gruppen: Map<string, number>
  kantone: Map<string, number>
}) {
  const { t } = useTranslation()
  // Chris 31.12.2026: Halora hat nur Muri, darum im Mandat Halora kein Bulle.
  const halora = useMandat((z) => z.aktiv) === 'halora'
  const setze = <K extends keyof ZielFilter>(k: K, w: ZielFilter[K]) => {
    onFilter({ ...filter, [k]: w })
  }
  const wahl = (k: 'sprache' | 'standort' | 'kontakt' | 'anlage', werte: string[], praefix: string) => (
    <Auswahl
      aria-label={t(`marketing.filter.${k}`)}
      className="w-auto min-w-36"
      value={filter[k] || ALLE}
      onValueChange={(w) => {
        setze(k, (w === ALLE ? '' : w) as never)
      }}
      optionen={[
        { wert: ALLE, text: t(`marketing.filter.${k}Alle`) },
        ...werte.map((w) => ({ wert: w, text: t(`${praefix}.${w}`) })),
      ]}
    />
  )
  const aktiv =
    [filter.sprache, filter.standort, filter.kontakt, filter.anlage].filter(Boolean).length +
    (filter.abgemeldete ? 1 : 0) +
    (filter.kantone.length > 0 ? 1 : 0)
  const suche = (
    <div className="relative w-full sm:w-64">
      <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" aria-hidden="true" />
      <Input
        className="pl-8"
        aria-label={t('marketing.filter.suche')}
        placeholder={t('marketing.filter.suche')}
        value={filter.suche}
        onChange={(e) => {
          setze('suche', e.target.value)
        }}
      />
    </div>
  )
  return (
    <div className="flex flex-col gap-3">
      <FilterBereich
        aktiv={aktiv}
        onZuruecksetzen={() => {
          onFilter({
            ...filter,
            sprache: '',
            standort: '',
            kontakt: '',
            anlage: '',
            abgemeldete: false,
            kantone: [],
          })
        }}
        vorne={suche}
      >
        <div className="flex flex-wrap items-center gap-2">
          {wahl('sprache', ['de', 'fr'], 'marketing.sprache')}
          {(!halora || filter.standort === 'bulle') && wahl('standort', ['muri', 'bulle'], 'marketing.standort')}
          {wahl('kontakt', ['mail', 'post'], 'marketing.kontaktweg')}
          {wahl('anlage', ['ohne_batterie', 'ohne_wallbox', 'ohne_waermepumpe', 'alt', 'oel_gas'], 'marketing.anlage')}
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={filter.abgemeldete}
              onCheckedChange={(an) => {
                setze('abgemeldete', an)
              }}
            />
            {t('marketing.filter.abgemeldete')}
          </label>
        </div>
        {kantone.size > 0 && (
          <Filterchips
            beschriftung={t('marketing.filter.kanton')}
            optionen={[...kantone.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => ({ wert: k, text: k, anzahl: n }))}
            gewaehlt={filter.kantone}
            onChange={(k) => {
              setze('kantone', k)
            }}
          />
        )}
      </FilterBereich>
      <Filterchips
        beschriftung={t('marketing.filter.gruppe')}
        optionen={GRUPPEN.filter((g) => gruppen.has(g)).map((g) => ({
          wert: g,
          text: t(`marketing.gruppe.${g}`),
          anzahl: gruppen.get(g) ?? 0,
        }))}
        gewaehlt={filter.gruppen}
        onChange={(g) => {
          setze('gruppen', g as Gruppe[])
        }}
      />
    </div>
  )
}
