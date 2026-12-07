import { History } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatChf } from '@/lib/format'
import { cn } from '@/lib/utils'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'
import { LagerEtikettKnopf } from './LagerEtikett'

const OHNE = '–'

/** Zeilen nach Bereich, darin nach Platz (K5A1 vor K5B1 vor K5K2), Platz ohne Wert zuletzt. */
function gruppiere(zeilen: LagerZeile[], bereichReihenfolge: string[]) {
  const reihenfolge = [...bereichReihenfolge, OHNE]
  const nach = new Map<string, LagerZeile[]>()
  for (const z of zeilen) {
    const b = z.bereich && reihenfolge.includes(z.bereich) ? z.bereich : OHNE
    nach.set(b, [...(nach.get(b) ?? []), z])
  }
  return reihenfolge
    .filter((b) => nach.has(b))
    .map((b) => {
      const plaetze = new Map<string, LagerZeile[]>()
      for (const z of nach.get(b) ?? []) {
        const p = z.lagerplatz?.trim() ?? ''
        plaetze.set(p, [...(plaetze.get(p) ?? []), z])
      }
      return {
        bereich: b,
        anzahl: nach.get(b)?.length ?? 0,
        plaetze: [...plaetze.entries()]
          .sort(([a], [c]) => (a === '' ? 1 : c === '' ? -1 : a.localeCompare(c, 'de', { numeric: true })))
          .map(([platz, liste]) => ({ platz, zeilen: liste.sort((a, c) => a.artikel.localeCompare(c.artikel, 'de')) })),
      }
    })
}

/**
 * Liste der Seite «Lager» (Chris 07.12.2026: «die Listenansicht muss besser werden», «das geht besser»): je Bereich
 * Karten je Platz, wie die Fächer im Lager. Kopf mit Code (Klick zeigt das Fach im 3D-Bild) und Beschreibung, darin
 * die Artikel mit Artikelnummer und Bestand; Klick auf den Artikel öffnet «Lager buchen».
 */
export function LagerListe({
  zeilen,
  zonen,
  gewaehlt,
  bereichText,
  bereichReihenfolge,
  platzText,
  preise,
  onBuchen,
  onZeigen,
  onVerlauf,
}: {
  zeilen: LagerZeile[]
  /** Zonen-Codes je Zeile (aus dem Platz). */
  zonen: Map<string, string[]>
  gewaehlt: string | null
  bereichText: (schluessel: string) => string
  bereichReihenfolge: string[]
  /** Beschreibung eines Zonen-Codes («Kleinteile-Gestell K5, Ebene E»). */
  platzText: (code: string) => string | null
  onBuchen: (z: LagerZeile) => void
  onZeigen: (code: string) => void
  /** EKP und Wert zeigen (Recht «preise»). */
  preise: boolean
  onVerlauf: (z: LagerZeile) => void
}) {
  const { t } = useTranslation()
  return gruppiere(zeilen, bereichReihenfolge).map((g) => (
    <section key={g.bereich} aria-labelledby={`lb-${g.bereich}`} className="flex flex-col gap-2">
      <h2 id={`lb-${g.bereich}`} className="font-display flex items-baseline gap-2 text-base font-semibold">
        {g.bereich === OHNE ? t('einkauf.lager.keinBereich') : bereichText(g.bereich)}
        <span className="text-muted-foreground zahlen text-sm font-normal">{g.anzahl}</span>
      </h2>
      <div className="grid items-start gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {g.plaetze.map((p) => {
          const codes = p.zeilen[0] ? (zonen.get(p.zeilen[0].id) ?? []) : []
          const code = codes.length === 1 ? codes[0] : null
          const text = code ? platzText(code) : null
          const an = !!code && code === gewaehlt
          return (
            <article
              key={p.platz}
              className={cn('bg-surface overflow-hidden rounded-xl border', an && 'border-primary ring-primary ring-1')}
            >
              <header className="bg-surface-2/60 flex items-center gap-2 border-b px-3 py-2">
                {code ? (
                  <button
                    type="button"
                    className={cn(
                      'rounded-md px-2 py-0.5 font-mono text-sm font-bold',
                      an ? 'bg-primary text-primary-foreground' : 'bg-[#ffd400] text-black hover:brightness-95',
                    )}
                    aria-label={t('lagerSeite.imBildZeigen', { platz: p.platz })}
                    title={t('lagerSeite.imBildZeigen', { platz: p.platz })}
                    onClick={() => {
                      onZeigen(code)
                    }}
                  >
                    {p.platz}
                  </button>
                ) : (
                  <span className="font-mono text-sm font-bold">{p.platz || t('lagerSeite.ohnePlatz')}</span>
                )}
                <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs" title={text ?? ''}>
                  {text}
                </span>
                <span className="zahlen text-muted-foreground shrink-0 text-xs">
                  {t('lagerSeite.artikelImFach', { count: p.zeilen.length })}
                </span>
              </header>
              <ul className="divide-y">
                {p.zeilen.map((z) => (
                  <li key={z.id} className="hover:bg-surface-2 flex items-center gap-1 pr-1">
                    <button
                      type="button"
                      className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 pl-3 text-left"
                      onClick={() => {
                        onBuchen(z)
                      }}
                    >
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-medium">{z.artikel}</span>
                        <span className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
                          {z.artikelnummer && <span className="font-mono">{z.artikelnummer}</span>}
                          {preise && z.ekp_rappen !== null && (
                            <span className="zahlen">
                              {t('lagerSeite.ekpWert', {
                                ekp: formatChf(z.ekp_rappen),
                                wert: formatChf(z.lagerwert_rappen ?? 0),
                              })}
                            </span>
                          )}
                          {preise && z.ekp_rappen === null && (
                            <span className="text-warn">{t('lagerSeite.ohneEkp')}</span>
                          )}
                        </span>
                      </span>
                      <span className="zahlen text-right font-semibold whitespace-nowrap">
                        {formatMenge(z.menge)}{' '}
                        <span className="text-muted-foreground text-sm font-normal">{z.einheit}</span>
                        {z.reserviert > 0 && (
                          <span className="text-warn block text-xs font-normal">
                            {t('lagerSeite.freiKurz', { menge: formatMenge(z.frei) })}
                          </span>
                        )}
                        {z.unter_mindest && (
                          <span className="text-bad block text-xs font-normal">
                            {t('lagerSeite.unterMindest', { menge: formatMenge(z.mindestmenge ?? 0) })}
                          </span>
                        )}
                      </span>
                    </button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t('lagerSeite.verlaufArtikel', { artikel: z.artikel })}
                      title={t('lagerSeite.verlaufArtikel', { artikel: z.artikel })}
                      onClick={() => {
                        onVerlauf(z)
                      }}
                    >
                      <History />
                    </Button>
                    <LagerEtikettKnopf
                      inhalt={{
                        platz: z.lagerplatz ?? '',
                        bereich: z.bereich ? bereichText(z.bereich) : null,
                        artikel: z.artikel,
                        artikelnummer: z.artikelnummer,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </div>
    </section>
  ))
}
