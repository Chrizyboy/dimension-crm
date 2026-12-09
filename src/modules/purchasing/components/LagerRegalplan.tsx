import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useUi } from '@/stores/ui'
import { formatMenge } from '../lib/anzeige'
import { type Gestell, gestellGruppe } from '../lib/lagerGestelle'
import { ZONEN } from '../lib/lagerRaum'
import type { LagerZeile } from '../types'

/** Zeilenhöhe je Meter Gestell; Schubladen bleiben schmal, grosse Fächer etwas höher. */
const PX_PRO_M = 110

function Spalte({
  g,
  inhalt,
  gewaehlt,
  onWahl,
}: {
  g: Gestell
  inhalt: Map<string, LagerZeile[]>
  gewaehlt: string | null
  onWahl: (code: string) => void
}) {
  const { t } = useTranslation()
  const rot = g.art === 'regal'
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="bg-surface-2 mx-auto mb-1 rounded-sm border px-2 font-mono text-sm font-semibold">{g.code}</span>
      <div
        className={cn('flex flex-col gap-0.5 rounded-md border-4 p-0.5', rot ? 'border-[#c8201e]' : 'border-[#232323]')}
      >
        {g.ebenen.map((e) => (
          <div
            key={e.buchstabe}
            className="flex gap-0.5"
            style={{ minHeight: Math.max(e.art === 'schublade' ? 22 : 28, (e.y[1] - e.y[0]) * PX_PRO_M) }}
          >
            {Array.from({ length: e.faecher }, (_, i) => {
              const code = `${g.code}${e.buchstabe}${String(i + 1)}`
              const n = inhalt.get(code)?.length ?? 0
              const an = code === gewaehlt
              return (
                <button
                  key={code}
                  type="button"
                  aria-label={t('lagerSeite.fachKnopf', { platz: code, count: n })}
                  aria-pressed={an}
                  title={code}
                  className={cn(
                    'flex min-w-0 flex-1 items-center justify-between gap-1 rounded px-1.5 text-left transition-colors',
                    an
                      ? 'bg-primary text-primary-foreground'
                      : n
                        ? 'bg-surface-2 hover:bg-primary/20'
                        : 'text-muted-foreground hover:bg-primary/10 border border-dashed',
                  )}
                  onClick={() => {
                    onWahl(code)
                  }}
                >
                  <span className="font-mono text-xs font-semibold">{e.buchstabe + String(i + 1)}</span>
                  {n > 0 && <span className="zahlen text-xs font-semibold">{n}</span>}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Regalplan von vorne (Chris 07.12.2026: «die Darstellung ist katastrophal» → schlank): die Gestelle der Gruppe
 * (K1–K4 oder K5–K7) nebeneinander, Ebenen von oben, jedes Fach nur mit Ebene/Nummer und Anzahl Artikel. Klick aufs
 * Fach zeigt darunter seinen Inhalt mit vollem Namen und Menge.
 */
export function LagerRegalplan({
  gestell,
  inhalt,
  gewaehlt,
  onWahl,
  onArtikel,
}: {
  gestell: string
  /** Artikel je Fach-Code. */
  inhalt: Map<string, LagerZeile[]>
  gewaehlt: string | null
  onWahl: (code: string) => void
  onArtikel: (z: LagerZeile) => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const spalten = gestellGruppe(gestell)
  if (!spalten.length) return null
  const fach = gewaehlt ? ZONEN.find((z) => z.code === gewaehlt && z.fach) : undefined
  const artikel = fach ? (inhalt.get(fach.code) ?? []) : []
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1">
        {spalten.map((s) => (
          <Spalte key={s.code} g={s} inhalt={inhalt} gewaehlt={gewaehlt} onWahl={onWahl} />
        ))}
      </div>
      {fach ? (
        <FachInhalt code={fach.code} text={fach.text[sprache]} artikel={artikel} onArtikel={onArtikel} />
      ) : (
        <p className="text-muted-foreground text-sm">{t('lagerSeite.fachWaehlen')}</p>
      )}
    </div>
  )
}

/** Was in einem Fach liegt, mit vollem Namen und Menge; Klick öffnet die Artikel-Akte (Chris 09.12.2026). */
export function FachInhalt({
  code,
  text,
  artikel,
  onArtikel,
}: {
  /** Ohne Code keine Überschrift (die Seite zeigt Platz und Text schon darüber). */
  code?: string
  text?: string | undefined
  artikel: LagerZeile[]
  onArtikel: (z: LagerZeile) => void
}) {
  const { t } = useTranslation()
  return (
    <section className="flex flex-col gap-1">
      {code && (
        <h3 className="text-sm font-semibold">
          <span className="text-primary font-mono">{code}</span>{' '}
          {text && <span className="text-muted-foreground font-normal">{text}</span>}
        </h3>
      )}
      {artikel.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('lagerSeite.fachLeer')}</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {artikel.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="hover:bg-surface-2 flex w-full items-start justify-between gap-3 px-2.5 py-1.5 text-left"
                onClick={() => {
                  onArtikel(a)
                }}
              >
                <span className="min-w-0">
                  <span className="block text-sm">{a.artikel}</span>
                  {a.artikelnummer && (
                    <span className="text-muted-foreground block font-mono text-xs">{a.artikelnummer}</span>
                  )}
                </span>
                <span className="zahlen text-sm font-semibold whitespace-nowrap">
                  {formatMenge(a.menge)} <span className="text-muted-foreground font-normal">{a.einheit}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
