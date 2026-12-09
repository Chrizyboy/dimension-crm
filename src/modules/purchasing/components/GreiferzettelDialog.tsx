import { ClipboardList, ListPlus, Plus, Printer } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { cn } from '@/lib/utils'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { useGreiferzettel } from '../hooks/useEinkauf'
import { dateiname, greiferzettelBlatt } from '../lib/druckBlaetter'
import { greiferTeile } from '../lib/greifer'
import { bestelllisteErstellen } from '../services/bestellliste'
import { listePdf } from '../services/listePdf'
import type { GreiferZiel } from '../types'
import { GreiferHinzufuegen } from './GreiferHinzufuegen'
import { GREIFER_SPALTEN, GreiferZeileKarte } from './GreiferZeileKarte'
import { usePdfVorschau } from './PdfVorschau'

/**
 * Greiferzettel einer Offerte (Chris 08.12.2026: «Offerte aus Eturnity hineinziehen, daraus ein Greiferzettel: was
 * muss bestellt werden, was haben wir an welchem Platz»). Material aus der Eturnity-Stückliste, nach Lagerplatz
 * sortiert. Reserviert wird erst, wenn der Auftrag da ist (Chris 08.12.2026); ausgebucht wird beim Greifen per Klick.
 * Gibt es den Auftrag, zeigt der Zettel dessen Materialliste, und Artikel aus dem Lager lassen sich von Hand
 * dazusetzen, weil auf der Offerte nicht alles steht (Chris 08.12.2026).
 */
export function GreiferzettelDialog({ ziel, onSchliessen }: { ziel: GreiferZiel; onSchliessen: () => void }) {
  const { t, i18n } = useTranslation()
  const abfrage = useGreiferzettel(ziel)
  const pdf = usePdfVorschau()
  const aktion = useAktion()
  const zeilen = abfrage.data?.zeilen ?? []
  const kopf = abfrage.data?.kopf
  const titel = kopf ? [kopf.nummer, kopf.kunde].filter(Boolean).join(' · ') : ''
  const projektId = kopf?.projektId ?? null
  const auftrag = !!projektId || zeilen.some((z) => z.reserviert > 0 || z.entnommen > 0)
  const [neu, setNeu] = useState(false)
  const hinzufuegen = projektId ? (
    neu ? (
      <GreiferHinzufuegen
        projektId={projektId}
        onFertig={() => {
          setNeu(false)
        }}
      />
    ) : (
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          setNeu(true)
        }}
      >
        <Plus />
        {t('greifer.hinzufuegen')}
      </Button>
    )
  ) : null

  const { greifen, bestellen: zuBestellen } = greiferTeile(zeilen)
  const nichtAufListe = zuBestellen.filter((z) => !z.bestellung).length
  const drucken = zeilen.length ? (
    <Button
      variant="secondary"
      size="sm"
      laedt={pdf.laeuft}
      onClick={() =>
        void pdf.zeige(t('greifer.titel'), dateiname(t('greifer.titel'), kopf?.nummer), () =>
          listePdf(greiferzettelBlatt(t, i18n.language, titel, zeilen)),
        )
      }
    >
      <Printer />
      {t('greifer.drucken')}
    </Button>
  ) : null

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
        titel={t('greifer.titel')}
        aktionen={drucken}
        {...(titel ? { beschreibung: titel } : {})}
      >
        {abfrage.isPending ? (
          <Skelett className="h-40" />
        ) : abfrage.isError ? (
          <Fehlerzustand
            details={abfrage.error.message}
            onNochmal={() => {
              void abfrage.refetch()
            }}
          />
        ) : zeilen.length === 0 ? (
          <div className="flex flex-col gap-3">
            <Leerzustand
              icon={ClipboardList}
              titel={t('greifer.leer')}
              text={projektId ? t('greifer.leerAuftrag') : t('greifer.leerText')}
            />
            {hinzufuegen}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <p className="text-muted-foreground text-xs">
              {auftrag ? t('greifer.hinweisAuftrag') : t('greifer.hinweis')}
            </p>
            <section className="flex flex-col">
              <Abschnitt titel={t('greifer.ausLager')} anzahl={greifen.length} />
              <Spaltenkopf
                spalten={[t('greifer.platz'), t('greifer.artikel'), t('greifer.menge'), t('greifer.frei')]}
              />
              {greifen.length === 0 ? (
                <p className="text-muted-foreground py-3 text-sm">{t('greifer.nichtsImLager')}</p>
              ) : (
                <ul className="flex flex-col divide-y">
                  {greifen.map((z) => (
                    <GreiferZeileKarte
                      key={`g-${z.material_id ?? String(z.nr)}`}
                      z={z}
                      art="greifen"
                      auftrag={!!projektId}
                    />
                  ))}
                </ul>
              )}
              {hinzufuegen && <div className="pt-2">{hinzufuegen}</div>}
            </section>
            {zuBestellen.length > 0 && (
              <section className="flex flex-col">
                <Abschnitt
                  titel={t('greifer.zuBestellenTitel')}
                  anzahl={zuBestellen.length}
                  ton="warn"
                  knopf={
                    <Button
                      size="sm"
                      variant={nichtAufListe ? 'primary' : 'secondary'}
                      laedt={aktion.laeuft}
                      disabled={nichtAufListe === 0}
                      onClick={() =>
                        void aktion.aus(() => bestelllisteErstellen(ziel), zweisprachig('greifer.listeErstellt'))
                      }
                    >
                      <ListPlus />
                      {nichtAufListe ? t('greifer.aufDieListe', { count: nichtAufListe }) : t('greifer.alleAufListe')}
                    </Button>
                  }
                />
                <Spaltenkopf
                  spalten={[t('greifer.eingetroffen'), t('greifer.artikel'), t('greifer.menge'), t('greifer.stand')]}
                  ersteMitte
                />
                <ul className="flex flex-col divide-y">
                  {zuBestellen.map((z) => (
                    <GreiferZeileKarte
                      key={`b-${z.material_id ?? String(z.nr)}`}
                      z={z}
                      art="bestellen"
                      auftrag={!!projektId}
                    />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
        {pdf.vorschau}
      </DialogInhalt>
    </Dialog>
  )
}

/** Überschrift eines Abschnitts mit Anzahl und optionalem Knopf rechts. */
function Abschnitt({ titel, anzahl, ton, knopf }: { titel: string; anzahl: number; ton?: 'warn'; knopf?: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-2 pb-1.5">
      <h3 className="text-sm font-semibold">
        {titel}{' '}
        <span className={cn('zahlen font-normal', ton === 'warn' ? 'text-warn' : 'text-muted-foreground')}>
          {anzahl}
        </span>
      </h3>
      {knopf}
    </div>
  )
}

/** Spaltenköpfe im selben Raster wie die Zeilen (nur am PC; am Handy stehen die Zeilen untereinander). */
function Spaltenkopf({ spalten, ersteMitte = false }: { spalten: string[]; ersteMitte?: boolean }) {
  return (
    <div
      className={cn(
        GREIFER_SPALTEN,
        'text-muted-foreground hidden border-y py-1.5 text-[11px] font-medium tracking-wide uppercase sm:grid',
      )}
    >
      <span className={ersteMitte ? 'text-center' : ''}>{spalten[0]}</span>
      <span>{spalten[1]}</span>
      <span className="text-right">{spalten[2]}</span>
      <span className="text-right">{spalten[3]}</span>
      <span />
    </div>
  )
}
