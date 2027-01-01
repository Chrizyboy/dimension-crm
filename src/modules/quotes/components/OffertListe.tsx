import { useNavigate } from '@tanstack/react-router'
import { CalendarClock, Check, Contact, FileText, Hammer, Mail, MessageSquareText, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Datentabelle } from '@/components/shared/Datentabelle'
import { Filterchips } from '@/components/shared/Filterchips'
import { Leerzustand } from '@/components/shared/Zustaende'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatChf } from '@/lib/format'
import { formatKundennummer } from '@/lib/kontakt'
import { spaltenHelfer } from '@/lib/tabelle'
import { kontaktAktionen, type ZeilenAktion } from '@/lib/zeilenAktionen'
import { inListe } from '../lib/suche'
import { OFFERT_STAENDE } from '../lib/status'
import type { Offerte } from '../types'
import { NachfassDialoge, type NachfassWahl } from './NachfassDialoge'
import { NachfassChip, OffertStand } from './OffertStand'
import { DatumZelle, EinzeilerZelle, NummerZelle } from '@/components/shared/Zellen'

const spalte = spaltenHelfer<Offerte>()

/**
 * Offerten Muri bzw. Bulle (V45, V185): Nr, Name, Ort, Datum, Kd-Nr, Nachfassen und Stand,
 * Filter nach Stand mit Zahl. Neueste Nummer zuoberst, jede Spalte sortierbar.
 */
export default function OffertListe({
  standort,
  offerten,
  aktiveId,
  onOeffnen,
}: {
  standort: 'muri' | 'bulle'
  offerten: Offerte[]
  aktiveId: string | null
  onOeffnen: (id: string) => void
}) {
  const { t } = useTranslation()
  const staende = useAuswahl('kundenstand')
  const navigate = useNavigate()
  const [stand, setStand] = useState<string[]>([])
  const [offen, setOffen] = useState<{ wahl: NachfassWahl; o: Offerte } | null>(null)

  /** Rechtsklick auf eine versendete Offerte: entscheiden oder nachfassen, ohne sie zu öffnen (V234). */
  const entscheiden = (o: Offerte): ZeilenAktion[] => {
    if (o.status !== 'offeriert') return []
    const e = (wahl: NachfassWahl, text: string, icon: typeof Check, aus = false): ZeilenAktion => ({
      text,
      icon,
      aus,
      aktion: () => {
        setOffen({ wahl, o })
      },
    })
    return [
      e('ergebnis', t('offerten.ergebnis.knopf'), MessageSquareText),
      e('angenommen', t('offerten.nachfassen.angenommen'), Check),
      e('verloren', t('offerten.nachfassen.abgelehnt'), X),
      e('vertagt', t('offerten.nachfassen.vertagt'), CalendarClock),
      e('verbaut', t('offerten.nachfassen.verbaut'), Hammer),
      e('mail', t('offerten.nachfassen.mail'), Mail, !o.email),
      'trenner',
    ]
  }
  const hier = useMemo(() => offerten.filter((o) => inListe(o, standort)), [offerten, standort])
  const sichtbar = useMemo(() => hier.filter((o) => stand.length === 0 || stand.includes(o.stand)), [hier, stand])

  const spalten = spalte.columns([
    spalte.accessor('nummer', {
      header: t('offerten.spalte.nr'),
      cell: (c) => <NummerZelle>{c.getValue()}</NummerZelle>,
      sortFn: (a, b) => a.original.nummer.localeCompare(b.original.nummer, 'de-CH', { numeric: true }),
      // Am Handy steht die Nummer unter dem Namen.
      meta: { breite: 'w-20', nurBreit: true },
    }),
    spalte.accessor('name', {
      header: t('offerten.spalte.name'),
      sortFn: (a, b) => a.original.name.localeCompare(b.original.name, 'de-CH'),
      cell: (c) => (
        <span className="flex max-w-[16rem] min-w-0 flex-col">
          <span className="line-clamp-2 font-medium">{c.getValue()}</span>
          <span className="text-muted-foreground truncate text-xs">
            <span className="zahlen font-mono md:hidden">{c.row.original.nummer} · </span>
            {[
              c.row.original.titel,
              c.row.original.betragRappen
                ? `${formatChf(c.row.original.betragRappen)} ${t('offerten.akte.exkl')}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
      ),
    }),
    spalte.accessor('ort', {
      header: t('offerten.spalte.ort'),
      cell: (c) => (
        <EinzeilerZelle>{[c.row.original.plz, c.getValue()].filter(Boolean).join(' ') || '–'}</EinzeilerZelle>
      ),
      meta: { nurBreit: true },
    }),
    spalte.accessor((o) => o.angebotAm ?? '', {
      id: 'datum',
      header: t('offerten.spalte.datum'),
      sortDescFirst: true,
      cell: (c) => <DatumZelle wert={c.getValue()} />,
      meta: { nurBreit: true, breite: 'w-28' },
    }),
    spalte.accessor('kundennummer', {
      header: t('offerten.spalte.kunde'),
      cell: (c) => <NummerZelle>{formatKundennummer(c.getValue())}</NummerZelle>,
      meta: { nurBreit: true, breite: 'w-20' },
    }),
    spalte.accessor((o) => o.faelligAm ?? '9999', {
      id: 'nachfassen',
      header: t('offerten.spalte.nachfassen'),
      cell: (c) => <NachfassChip offerte={c.row.original} />,
      meta: { nurBreit: true },
    }),
    spalte.accessor((o) => OFFERT_STAENDE.indexOf(o.stand as (typeof OFFERT_STAENDE)[number]), {
      id: 'stand',
      header: t('offerten.spalte.status'),
      cell: (c) => <OffertStand stand={c.row.original.stand} />,
    }),
  ])

  return (
    <div className="flex flex-col gap-3">
      <Filterchips
        beschriftung={t('offerten.spalte.status')}
        gewaehlt={stand}
        onChange={setStand}
        optionen={OFFERT_STAENDE.map((s) => ({
          wert: s,
          text: staende.text(s),
          anzahl: hier.filter((o) => o.stand === s).length,
        })).filter((o) => o.anzahl > 0)}
      />
      <Datentabelle
        daten={sichtbar}
        spalten={spalten}
        kennung={(o) => o.id}
        aktiveId={aktiveId}
        sortierung={[{ id: 'nummer', desc: true }]}
        onOeffnen={(o) => {
          onOeffnen(o.id)
        }}
        // Rechtsklick wie V234: bei versendeten Entscheid und Nachfassen, dann Kundenakte, Maps, Anrufen, E-Mail.
        aktionen={(o) => [
          ...entscheiden(o),
          {
            text: t('kontextmenue.kunde'),
            icon: Contact,
            aktion: () => {
              void navigate({ to: '/customers', search: { kunde: o.kontaktId } })
            },
          },
          ...kontaktAktionen(t, o),
        ]}
        beschriftung={t(`offerten.ansicht.${standort}`)}
        leer={<Leerzustand icon={FileText} titel={t('offerten.liste.leer')} text={t('offerten.liste.leerText')} />}
      />
      <NachfassDialoge
        offen={offen}
        onSchliessen={() => {
          setOffen(null)
        }}
      />
    </div>
  )
}
