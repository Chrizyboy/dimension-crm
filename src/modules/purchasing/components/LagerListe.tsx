import { useTranslation } from 'react-i18next'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zelle, Zeile } from '@/components/ui/tabelle'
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
        const p = z.lagerplatz?.trim() || ''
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
 * Liste der Seite «Lager» als Tabelle (Chris 07.12.2026: «die Listenansicht muss besser werden»): je Bereich eine
 * Tabelle, darin je Platz eine Zwischenzeile mit Code und Beschreibung (Klick zeigt das Fach im 3D-Bild), darunter
 * die Artikel mit Artikelnummer, Bestand und Frei. Klick auf den Artikel öffnet «Lager buchen».
 */
export function LagerListe({
  zeilen,
  zonen,
  gewaehlt,
  bereichText,
  bereichReihenfolge,
  platzText,
  onBuchen,
  onZeigen,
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
}) {
  const { t } = useTranslation()
  return gruppiere(zeilen, bereichReihenfolge).map((g) => (
    <section key={g.bereich} aria-labelledby={`lb-${g.bereich}`} className="flex flex-col gap-1.5">
      <h2 id={`lb-${g.bereich}`} className="font-display flex items-baseline gap-2 text-base font-semibold">
        {g.bereich === OHNE ? t('einkauf.lager.keinBereich') : bereichText(g.bereich)}
        <span className="text-muted-foreground zahlen text-sm font-normal">{g.anzahl}</span>
      </h2>
      <div className="bg-surface overflow-hidden rounded-xl border">
        <Tabelle aria-label={g.bereich === OHNE ? t('einkauf.lager.keinBereich') : bereichText(g.bereich)}>
          <TabelleKopf>
            <tr>
              <Kopfzelle>{t('lagerSeite.spalteArtikel')}</Kopfzelle>
              <Kopfzelle className="hidden sm:table-cell">{t('einkauf.lager.artikelnummer')}</Kopfzelle>
              <Kopfzelle zahl>{t('lagerSeite.spalteBestand')}</Kopfzelle>
              <Kopfzelle zahl className="hidden md:table-cell">
                {t('lagerSeite.spalteFrei')}
              </Kopfzelle>
              <Kopfzelle className="w-10">
                <span className="sr-only">{t('lagerSeite.spalteEtikett')}</span>
              </Kopfzelle>
            </tr>
          </TabelleKopf>
          <TabelleKoerper>
            {g.plaetze.map((p) => {
              const codes = p.zeilen[0] ? (zonen.get(p.zeilen[0].id) ?? []) : []
              const code = codes.length === 1 ? codes[0] : null
              const text = code ? platzText(code) : null
              return [
                <tr key={`p-${p.platz}`} className="bg-surface-2/60">
                  <td colSpan={5} className="px-2 py-1.5 sm:px-3">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {code ? (
                        <button
                          type="button"
                          className={cn(
                            'rounded-md px-1.5 py-0.5 font-mono text-sm font-semibold',
                            code === gewaehlt
                              ? 'bg-primary text-primary-foreground'
                              : 'text-primary hover:bg-surface border',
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
                        <span className="font-mono text-sm font-semibold">{p.platz || t('lagerSeite.ohnePlatz')}</span>
                      )}
                      {text && <span className="text-muted-foreground text-xs">{text}</span>}
                      <span className="text-muted-foreground zahlen ml-auto text-xs">
                        {t('lagerSeite.artikelImFach', { count: p.zeilen.length })}
                      </span>
                    </span>
                  </td>
                </tr>,
                ...p.zeilen.map((z) => (
                  <Zeile key={z.id}>
                    <Zelle className="py-2">
                      <button
                        type="button"
                        className="hover:text-primary text-left font-medium"
                        onClick={() => {
                          onBuchen(z)
                        }}
                      >
                        {z.artikel}
                      </button>
                      {z.artikelnummer && (
                        <span className="text-muted-foreground block font-mono text-xs sm:hidden">
                          {z.artikelnummer}
                        </span>
                      )}
                    </Zelle>
                    <Zelle className="text-muted-foreground hidden font-mono text-xs whitespace-nowrap sm:table-cell">
                      {z.artikelnummer ?? ''}
                    </Zelle>
                    <Zelle zahl className="font-semibold">
                      {formatMenge(z.menge)} <span className="text-muted-foreground font-normal">{z.einheit}</span>
                    </Zelle>
                    <Zelle zahl className={cn('hidden md:table-cell', z.reserviert > 0 && 'text-warn')}>
                      {formatMenge(z.frei)}
                    </Zelle>
                    <Zelle className="w-10 px-0 sm:px-0">
                      <LagerEtikettKnopf
                        inhalt={{
                          platz: z.lagerplatz ?? '',
                          bereich: z.bereich ? bereichText(z.bereich) : null,
                          artikel: z.artikel,
                          artikelnummer: z.artikelnummer,
                        }}
                      />
                    </Zelle>
                  </Zeile>
                )),
              ]
            })}
          </TabelleKoerper>
        </Tabelle>
      </div>
    </section>
  ))
}
