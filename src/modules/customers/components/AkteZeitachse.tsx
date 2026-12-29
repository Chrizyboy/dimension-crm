import {
  CalendarCheck,
  FileSignature,
  FileText,
  Gavel,
  Hammer,
  History,
  Hourglass,
  Inbox,
  Mail,
  MessageSquare,
  NotebookPen,
  Paperclip,
  Phone,
  Send,
  TriangleAlert,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { InPapierkorbKnopf } from '@/components/shared/papierkorb/InPapierkorbKnopf'
import { Zeitachse, type Zeitpunkt } from '@/components/shared/Zeitachse'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Skelett } from '@/components/ui/diverses'
import { useAuswahl } from '@/hooks/useAuswahl'
import { useUi } from '@/stores/ui'
import { chfOderLeer, kwpText } from '../lib/anzeige'
import type { Mailzeile, Zeitachseneintrag } from '../types'

const ICONS: Record<string, LucideIcon> = {
  'aktivitaet:anruf': Phone,
  'aktivitaet:mail': Mail,
  'aktivitaet:besuch': Users,
  'aktivitaet:brief': Send,
  'aktivitaet:notiz': NotebookPen,
  'aktivitaet:sms': MessageSquare,
  'aktivitaet:aenderung': History,
  anfrage: Inbox,
  termin: CalendarCheck,
  offerte: FileText,
  entscheid: Gavel,
  werkvertrag: FileSignature,
  baubeginn: Hammer,
  service: Wrench,
  dokument: Paperclip,
  'mail:ein': Inbox,
  'mail:aus': Send,
  'mail:wartet': Hourglass,
  'mail:freigegeben': Hourglass,
  'mail:fehler': TriangleAlert,
}

const FILTER = ['alle', 'kontakte', 'mails', 'geschaeft', 'dokumente', 'aenderungen'] as const
type Filter = (typeof FILTER)[number]

function gruppeVon(art: string): Exclude<Filter, 'alle'> {
  if (art === 'aktivitaet:aenderung' || art.startsWith('aenderung:')) return 'aenderungen'
  if (art.startsWith('mail:')) return 'mails'
  if (art.startsWith('aktivitaet:')) return 'kontakte'
  if (art === 'dokument') return 'dokumente'
  return 'geschaeft'
}

const TON: Record<string, string> = {
  kontakte: 'bg-info-soft text-info',
  mails: 'bg-info-soft text-info',
  geschaeft: 'bg-accent-soft text-accent-ink',
  dokumente: 'bg-muted text-muted-foreground',
  aenderungen: 'bg-muted text-muted-foreground',
}

/** Eigene Einträge (Anruf, Notiz, Besuch …) lassen sich wegwerfen, automatisch Protokolliertes nicht. */
function loeschbar(e: Zeitachseneintrag): boolean {
  return e.bezugTabelle === 'aktivitaeten' && e.art !== 'aktivitaet:aenderung' && Boolean(e.bezugId)
}

/**
 * Art einer Mail in der Zeitachse. «Gesendet» steht nur, wenn sie wirklich draussen ist: Was im Ausgangskorb noch auf
 * die Freigabe oder den Versand wartet, heisst auch so; Verworfenes erscheint nicht.
 */
function mailArt(m: Mailzeile): string | null {
  if (m.richtung === 'ein') return 'mail:ein'
  if (m.status === 'verworfen') return null
  if (m.status === 'fehler') return 'mail:fehler'
  if (m.status === 'wartet') return 'mail:wartet'
  if (m.status === 'freigegeben' || m.status === 'wird_gesendet') return 'mail:freigegeben'
  return 'mail:aus'
}

/** Mischt Mails als Einträge in die Zeitachse, neueste zuerst. */
function mitMails(eintraege: Zeitachseneintrag[] | undefined, mails: Mailzeile[] | undefined) {
  if (!eintraege || !mails?.length) return eintraege
  const sichtbar = mails.flatMap((m) => {
    const art = mailArt(m)
    return art ? [{ m, art }] : []
  })
  const alsEintrag = sichtbar.map<Zeitachseneintrag>(({ m, art }) => ({
    zeitpunkt: m.zeitpunkt,
    art,
    text: m.betreff,
    daten: {},
    bezugTabelle: m.richtung === 'ein' ? 'posteingang' : 'ausgangskorb',
    bezugId: m.id,
    wer: m.wer,
  }))
  return [...eintraege, ...alsEintrag].sort((a, b) => b.zeitpunkt.localeCompare(a.zeitpunkt))
}

/**
 * Reiter «Zeitachse»: Anrufe, Mails, Notizen, Offerten, Entscheide, Werkvertrag, Baubeginn,
 * Service, Dokumente und Änderungen chronologisch (Bau-Auftrag 3.2). Filter oben.
 */
export function AkteZeitachse({
  eintraege: grund,
  mails,
  laedt,
}: {
  eintraege: Zeitachseneintrag[] | undefined
  /** Mails aus Posteingang und Ausgangskorb; die Datenbank-Zeitachse kennt sie nicht. */
  mails?: Mailzeile[] | undefined
  laedt: boolean
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const ergebnis = useAuswahl('kontaktergebnis')
  const [filter, setFilter] = useState<Filter>('alle')
  const eintraege = useMemo(() => mitMails(grund, mails), [grund, mails])

  const punkte = useMemo<Zeitpunkt[]>(
    () =>
      (eintraege ?? [])
        .filter((e) => filter === 'alle' || gruppeVon(e.art) === filter)
        .map((e, i) => {
          const d = e.daten
          const art = e.art.startsWith('aenderung:') ? 'aenderung' : e.art
          const felder = Array.isArray(d.felder) ? d.felder.filter((f) => typeof f === 'string') : []
          const titel = t(`zeitachse.art.${art.replace(':', '_')}`, {
            nummer: typeof d.nummer === 'string' ? d.nummer : '',
            entscheid:
              typeof d.entscheid === 'string' ? t(`akte.entscheid.${d.entscheid}`, { defaultValue: d.entscheid }) : '',
            defaultValue: art,
          })
          const meta = [
            e.wer,
            typeof d.betrag_rappen === 'number' ? chfOderLeer(d.betrag_rappen) : null,
            typeof d.kwp === 'number' ? kwpText(d.kwp) : null,
            typeof d.ergebnis === 'string' ? ergebnis.text(d.ergebnis) : null,
            typeof d.ordner === 'string' ? t(`dokument.ordner.${d.ordner}`, { defaultValue: d.ordner }) : null,
            felder.length ? felder.map((f) => t(`zeitachse.feld.${f}`, { defaultValue: f })).join(', ') : null,
          ].filter(Boolean)
          return {
            id: `${e.bezugId}-${e.art}-${i}`,
            zeitpunkt: e.zeitpunkt,
            icon: ICONS[e.art] ?? History,
            titel,
            text: e.text || undefined,
            meta:
              meta.length || loeschbar(e) ? (
                <>
                  {meta.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                  {loeschbar(e) && (
                    <InPapierkorbKnopf
                      tabelle="aktivitaeten"
                      id={e.bezugId}
                      name={e.text ? e.text.slice(0, 60) : titel}
                      nurSymbol
                      className="size-6"
                    />
                  )}
                </>
              ) : undefined,
            ton: TON[gruppeVon(e.art)],
          }
        }),
    [eintraege, filter, t, ergebnis],
  )

  if (laedt) {
    return (
      <div className="flex flex-col gap-4">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skelett className="size-7 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skelett className="h-4 w-1/2" />
              <Skelett className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Filterchips
        einzeln
        beschriftung={t('zeitachse.filter')}
        gewaehlt={[filter]}
        onChange={([f]) => {
          if (f) setFilter(f as Filter)
        }}
        optionen={FILTER.map((f) => ({
          wert: f,
          text: t(`zeitachse.filter_${f}`),
          anzahl:
            f === 'alle' ? (eintraege ?? []).length : (eintraege ?? []).filter((e) => gruppeVon(e.art) === f).length,
        }))}
      />
      {punkte.length === 0 ? (
        <Leerzustand icon={History} titel={t('zeitachse.leer')} text={t('zeitachse.leerText')} />
      ) : (
        <Zeitachse eintraege={punkte} sprache={sprache} />
      )}
    </div>
  )
}
