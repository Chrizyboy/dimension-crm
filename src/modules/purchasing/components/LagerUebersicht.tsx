import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { GESTELLE } from '../lib/lagerGestelle'

/** Eine Kachel: Gestell (wählt es) oder Bereich (filtert). */
interface Kachel {
  schluessel: string
  titel: string
  text: string
  anzahl: number
  art: 'gestell' | 'bereich'
  farbe: string
}

/**
 * Übersicht neben dem 3D-Bild, solange nichts gewählt ist: die Kleinteile-Gestelle zum Anklicken (Würfelregal
 * K1–K4, rote Gestelle K5–K7) und die übrigen Bereiche mit Anzahl Artikel. Ein Gestell öffnet den Regalplan,
 * ein Bereich filtert Bild und Liste.
 */
export function LagerUebersicht({
  anzahlGestell,
  anzahlBereich,
  bereiche,
  bereichText,
  gewaehlterBereich,
  onGestell,
  onBereich,
}: {
  anzahlGestell: (code: string) => number
  anzahlBereich: (bereich: string) => number
  bereiche: string[]
  bereichText: (b: string) => string
  gewaehlterBereich: string | null
  onGestell: (code: string) => void
  onBereich: (b: string) => void
}) {
  const { t } = useTranslation()
  const wuerfel = GESTELLE.filter((g) => g.art === 'wuerfel')
  const kacheln: Kachel[] = [
    {
      schluessel: wuerfel[0]?.code ?? 'K1',
      titel: `${wuerfel[0]?.code ?? ''}–${wuerfel.at(-1)?.code ?? ''}`,
      text: t('lagerSeite.gestellWuerfelKurz'),
      anzahl: wuerfel.reduce((n, g) => n + anzahlGestell(g.code), 0),
      art: 'gestell',
      farbe: 'border-l-[#232323]',
    },
    ...GESTELLE.filter((g) => g.art === 'regal').map((g): Kachel => ({
      schluessel: g.code,
      titel: g.code,
      text: t('lagerSeite.gestellRotKurz'),
      anzahl: anzahlGestell(g.code),
      art: 'gestell',
      farbe: 'border-l-[#c8201e]',
    })),
    ...bereiche
      .filter((b) => b !== 'kleinteile')
      .map((b): Kachel => ({
        schluessel: b,
        titel: bereichText(b),
        text: t('lagerSeite.bereichKachel'),
        anzahl: anzahlBereich(b),
        art: 'bereich',
        farbe: 'border-l-[#2c5aa0]',
      })),
  ]
  return (
    <div className="flex flex-col gap-2">
      <h2 className="font-display text-base font-semibold">{t('lagerSeite.plaetze')}</h2>
      <div className="grid grid-cols-2 gap-2">
        {kacheln.map((k) => (
          <button
            key={k.schluessel}
            type="button"
            aria-pressed={k.art === 'bereich' ? k.schluessel === gewaehlterBereich : undefined}
            className={cn(
              k.art === 'bereich' && k.schluessel === gewaehlterBereich && 'border-primary ring-primary ring-1',
              'bg-surface hover:border-primary flex flex-col items-start rounded-xl border border-l-4 px-3 py-2 text-left transition-colors',
              k.farbe,
            )}
            onClick={() => {
              if (k.art === 'gestell') onGestell(k.schluessel)
              else onBereich(k.schluessel)
            }}
          >
            <span className="flex w-full items-baseline justify-between gap-2">
              <span className="font-semibold">{k.titel}</span>
              <span className="zahlen text-muted-foreground text-sm">{k.anzahl}</span>
            </span>
            <span className="text-muted-foreground text-xs">{k.text}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
