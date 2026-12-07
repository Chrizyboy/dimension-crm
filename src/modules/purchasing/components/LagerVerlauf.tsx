import { History, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Kurzzeichen } from '@/components/shared/Kurzzeichen'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDatum } from '@/lib/format'
import { useLagerVerlauf } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { anfrage, guete } from '../lib/lagerSuche'
import type { LagerBewegung } from '../types'

type Gruppe = 'alle' | 'eingang' | 'entnahme' | 'inventur' | 'reservierung'
const GRUPPEN: Gruppe[] = ['alle', 'eingang', 'entnahme', 'inventur', 'reservierung']

/** Inventur wird als Korrektur mit Vermerk «Inventur …» gebucht; für die Historie heisst sie Inventur. */
function artVon(b: LagerBewegung): Exclude<Gruppe, 'alle'> | 'rueckgabe' | 'korrektur' {
  if (b.art === 'korrektur') return /^inventur/i.test(b.notiz ?? '') ? 'inventur' : 'korrektur'
  if (b.art === 'freigabe') return 'reservierung'
  return b.art
}
const TON = {
  eingang: 'ok',
  rueckgabe: 'ok',
  entnahme: 'warnung',
  inventur: 'info',
  korrektur: 'info',
  reservierung: 'neutral',
} as const

const uhr = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Historie des Lagers (Chris 07.12.2026: «baue eine Historie ein»): alle Bewegungen nach Tag, neueste zuerst, mit
 * Art, Menge (+/−), Artikel, Projekt, wer gebucht hat und Vermerk. Filter nach Art, Suche wie in der Liste;
 * aus der Liste geöffnet zeigt sie nur einen Artikel.
 */
export function LagerVerlauf({
  lagerortId,
  artikel,
  onArtikelWeg,
}: {
  lagerortId: string | undefined
  /** Nur die Bewegungen dieses Artikels (aus der Liste geöffnet). */
  artikel: { id: string; name: string } | null
  onArtikelWeg: () => void
}) {
  const { t } = useTranslation()
  const verlauf = useLagerVerlauf(lagerortId)
  const [gruppe, setGruppe] = useState<Gruppe>('alle')
  const [suche, setSuche] = useState('')

  const zeilen = useMemo(() => {
    const a = anfrage(suche)
    return (verlauf.data ?? []).filter(
      (b) =>
        (!artikel || b.artikel_id === artikel.id) &&
        (gruppe === 'alle' || artVon(b) === gruppe) &&
        guete(a, {
          artikel: b.artikel?.name ?? '',
          nummer: b.artikel?.artikelnummer ?? null,
          weiteres: `${b.projekt?.nummer ?? ''} ${b.projekt?.titel ?? ''} ${b.notiz ?? ''} ${b.person?.name ?? ''}`,
        }) > 0,
    )
  }, [verlauf.data, artikel, gruppe, suche])
  const tage = useMemo(() => {
    const m = new Map<string, LagerBewegung[]>()
    for (const b of zeilen) {
      const tag = formatDatum(b.zeitpunkt)
      m.set(tag, [...(m.get(tag) ?? []), b])
    }
    return [...m.entries()]
  }, [zeilen])

  if (verlauf.error) return <Fehlerzustand details={String(verlauf.error)} onNochmal={() => void verlauf.refetch()} />

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Suchfeld
          className="sm:w-80"
          beschriftung={t('lagerSeite.verlaufSuche')}
          value={suche}
          onChange={(e) => {
            setSuche(e.target.value)
          }}
        />
        <Filterchips
          einzeln
          beschriftung={t('einkauf.filter')}
          optionen={GRUPPEN.map((g) => ({ wert: g, text: t(`lagerSeite.verlaufArt.${g}`) }))}
          gewaehlt={[gruppe]}
          onChange={([g]) => {
            if (g) setGruppe(g as Gruppe)
          }}
        />
      </div>
      {artikel && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {t('lagerSeite.verlaufVon')} <span className="font-semibold">{artikel.name}</span>
          </span>
          <Button size="sm" variant="ghost" onClick={onArtikelWeg}>
            <X />
            {t('lagerSeite.auswahlAufheben')}
          </Button>
        </div>
      )}
      {verlauf.isPending ? (
        <p className="text-muted-foreground text-sm">{t('lagerSeite.laedt')}</p>
      ) : tage.length === 0 ? (
        <Leerzustand icon={History} titel={t('lagerSeite.verlaufLeer')} text={t('lagerSeite.verlaufLeerText')} />
      ) : (
        tage.map(([tag, liste]) => (
          <section key={tag} className="flex flex-col gap-1">
            <h3 className="text-muted-foreground text-sm font-semibold">{tag}</h3>
            <ul className="bg-surface divide-y rounded-xl border">
              {liste.map((b) => {
                const art = artVon(b)
                const plus = b.menge > 0 && art !== 'reservierung'
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                    <span className="zahlen text-muted-foreground w-11 text-sm">{uhr(b.zeitpunkt)}</span>
                    <Badge ton={TON[art]} className="w-24 justify-center">
                      {t(`lagerSeite.verlaufArt.${art}`)}
                    </Badge>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{b.artikel?.name ?? '–'}</span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {[
                          b.projekt ? `${b.projekt.nummer} ${b.projekt.titel ?? ''}`.trim() : null,
                          art === 'inventur' ? (b.notiz ?? '').replace(/^Inventur\s*·\s*/i, '') : b.notiz,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className={`zahlen text-right font-semibold ${plus ? 'text-ok' : ''}`}>
                      {plus ? '+' : ''}
                      {formatMenge(b.menge)} {b.artikel?.einheit ?? ''}
                    </span>
                    {b.person && <Kurzzeichen person={b.person} art="text" />}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
