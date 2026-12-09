import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, History, MapPin } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Kurzzeichen } from '@/components/shared/Kurzzeichen'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { formatChf, formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useLagerVerlauf } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { artVon, TON } from '../lib/lagerBewegung'
import type { LagerZeile } from '../types'
import { MeldungHinweis } from './BestandMeldung'
import { PruefenBereich } from './BestandPruefen'
import { LagerEtikettKnopf } from './LagerEtikett'

const Lager3d = lazy(() => import('./Lager3d'))

/** Wie viele Bewegungen die Akte zeigt; der Rest steht im Reiter «Verlauf». */
const LETZTE = 8

/** Buchung, die aus der Akte heraus geöffnet wird. */
export type AkteBuchung = 'eingang' | 'entnahme' | 'inventur'

/** Eine Kachel mit Zahl und Beschriftung. */
function Kachel({ titel, wert, ton }: { titel: string; wert: string; ton?: 'warn' | 'bad' | undefined }) {
  return (
    <div className="bg-surface-2/60 rounded-lg border px-3 py-2">
      <p className="text-muted-foreground text-xs">{titel}</p>
      <p
        className={cn(
          'zahlen font-mono text-base font-semibold',
          ton === 'warn' && 'text-warn',
          ton === 'bad' && 'text-bad',
        )}
      >
        {wert}
      </p>
    </div>
  )
}

/**
 * Artikel-Akte im Lager wie der Materialstamm in SAP (Chris 07.12.2026: «Artikel-Akte wie SAP», «das 3D-Modell soll
 * bleiben»): oben Bestand, reserviert, frei, Mindestmenge, EKP und Wert, daneben das Fach im 3D-Bild, darunter die
 * Stammdaten und die letzten Bewegungen. Gebucht wird über die Knöpfe «Einlagern», «Entnehmen» und «Inventur»;
 * die Stammdaten (Nummer, Bereich, Platz, Mindestmenge, EKP) ändert man in derselben Buchungsmaske.
 */
export function LagerArtikelAkte({
  zeile,
  lagerortId,
  bereichText,
  platzText,
  preise,
  onBuchen,
  onVerlauf,
  onZeigen,
  onSchliessen,
}: {
  zeile: LagerZeile
  lagerortId: string
  bereichText: (schluessel: string) => string
  /** Beschreibung des Platzes («Kleinteile-Gestell K5, Ebene A (von oben)»), falls bekannt. */
  platzText: string | null
  preise: boolean
  onBuchen: (art: AkteBuchung) => void
  onVerlauf: () => void
  /** Platz im grossen 3D-Bild der Seite zeigen; fehlt, wenn der Platz kein Fach im Bild ist. */
  onZeigen: (() => void) | null
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const verlauf = useLagerVerlauf(lagerortId)
  const bewegungen = (verlauf.data ?? []).filter((b) => b.artikel_id === zeile.artikel_id).slice(0, LETZTE)
  const z = zeile
  const stamm: [string, string][] = [
    [t('lagerSeite.spalte.nummer'), z.artikelnummer ?? '–'],
    ...(z.weitere_nummern?.length
      ? [[t('artikelstamm.weitereNummern'), z.weitere_nummern.join(', ')] as [string, string]]
      : []),
    [t('lagerSeite.spalte.bereich'), z.bereich ? bereichText(z.bereich) : '–'],
    [t('lagerSeite.spalte.platz'), [z.lagerplatz, platzText].filter(Boolean).join(' · ') || '–'],
    [t('lagerSeite.akte.einheit'), z.einheit],
    [t('lagerSeite.akte.bemerkung'), z.notiz ?? '–'],
  ]
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        art="seite"
        breite="breit"
        titel={z.artikel}
        beschreibung={[z.artikelnummer, z.lagerplatz].filter(Boolean).join(' · ')}
      >
        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                onBuchen('eingang')
              }}
            >
              <ArrowDownToLine />
              {t('lagerSeite.akte.einlagern')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onBuchen('entnahme')
              }}
            >
              <ArrowUpFromLine />
              {t('lagerSeite.akte.entnehmen')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onBuchen('inventur')
              }}
            >
              <ClipboardCheck />
              {t('lagerSeite.akte.inventur')}
            </Button>
            {onZeigen && (
              <Button variant="ghost" onClick={onZeigen}>
                <MapPin />
                {t('lagerSeite.akte.imBild')}
              </Button>
            )}
            <LagerEtikettKnopf
              inhalt={{
                platz: z.lagerplatz ?? '',
                bereich: z.bereich ? bereichText(z.bereich) : null,
                artikel: z.artikel,
                artikelnummer: z.artikelnummer,
              }}
            />
          </div>
          {/* Bei 10 oder weniger gleich zählen; sonst reicht «Inventur» oben. */}
          {z.pruefen && <PruefenBereich zeile={z} />}
          <MeldungHinweis
            zeile={z}
            onInventur={() => {
              onBuchen('inventur')
            }}
          />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Kachel titel={t('lagerSeite.spalte.bestand')} wert={`${formatMenge(z.menge)} ${z.einheit}`} />
            <Kachel
              titel={t('lagerSeite.spalte.reserviert')}
              wert={formatMenge(z.reserviert)}
              ton={z.reserviert > 0 ? 'warn' : undefined}
            />
            <Kachel titel={t('lagerSeite.spalte.frei')} wert={formatMenge(z.frei)} />
            <Kachel
              titel={t('lagerSeite.spalte.mindest')}
              wert={z.mindestmenge === null ? '–' : formatMenge(z.mindestmenge)}
              ton={z.unter_mindest ? 'bad' : undefined}
            />
            {preise && (
              <>
                <Kachel
                  titel={t('lagerSeite.spalte.ekp')}
                  wert={z.ekp_rappen === null ? '–' : formatChf(z.ekp_rappen)}
                  ton={z.ekp_rappen === null ? 'warn' : undefined}
                />
                <Kachel titel={t('lagerSeite.spalte.wert')} wert={formatChf(z.lagerwert_rappen ?? 0)} />
              </>
            )}
          </div>
          {z.unter_mindest && (
            <p className="text-bad text-sm">
              {t('lagerSeite.unterMindest', { menge: formatMenge(z.mindestmenge ?? 0) })}
            </p>
          )}

          <Suspense fallback={<div className="bg-surface-2 h-64 rounded-xl border" />}>
            <div className="flex flex-col">
              <Lager3d bereich={z.bereich ?? ''} platz={z.lagerplatz ?? ''} />
            </div>
          </Suspense>

          <section className="flex flex-col gap-2">
            <h3 className="font-display text-sm font-semibold">{t('lagerSeite.akte.stammdaten')}</h3>
            <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
              {stamm.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold">{t('lagerSeite.akte.bewegungen')}</h3>
              <Button size="sm" variant="ghost" onClick={onVerlauf}>
                <History />
                {t('lagerSeite.akte.ganzerVerlauf')}
              </Button>
            </div>
            {verlauf.isPending ? (
              <p className="text-muted-foreground text-sm">{t('lagerSeite.laedt')}</p>
            ) : bewegungen.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t('lagerSeite.verlaufLeer')}</p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {bewegungen.map((b) => {
                  const art = artVon(b)
                  const plus = b.menge > 0 && art !== 'reservierung'
                  return (
                    <li key={b.id} className="flex items-center gap-3 px-3 py-1.5 text-sm">
                      <span className="zahlen text-muted-foreground w-20 font-mono text-xs">
                        {formatDatum(b.zeitpunkt)}
                      </span>
                      <Badge ton={TON[art]} className="w-24 justify-center">
                        {t(`lagerSeite.verlaufArt.${art}`)}
                      </Badge>
                      <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                        {[
                          b.projekt ? `${b.projekt.nummer} ${b.projekt.titel ?? ''}`.trim() : null,
                          art === 'inventur' ? (b.notiz ?? '').replace(/^Inventur\s*·\s*/i, '') : b.notiz,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <span className={cn('zahlen font-mono font-semibold whitespace-nowrap', plus && 'text-ok')}>
                        {plus ? '+' : ''}
                        {formatMenge(b.menge)}
                      </span>
                      {b.person && <Kurzzeichen person={b.person} art="text" />}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
