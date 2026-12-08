import { ClipboardList, Plus, Printer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { cn } from '@/lib/utils'
import { useGreiferzettel } from '../hooks/useEinkauf'
import { dateiname, greiferzettelBlatt } from '../lib/druckBlaetter'
import { listePdf } from '../services/listePdf'
import type { GreiferZeile, GreiferZiel } from '../types'
import { BestandMeldenDialog } from './BestandMeldenDialog'
import { GreiferHinzufuegen } from './GreiferHinzufuegen'
import { GreiferZeileKarte } from './GreiferZeileKarte'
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
  const [melden, setMelden] = useState<GreiferZeile | null>(null)
  const zeilen = abfrage.data?.zeilen ?? []
  const kopf = abfrage.data?.kopf
  const titel = kopf ? [kopf.nummer, kopf.kunde].filter(Boolean).join(' · ') : ''
  const bestellen = zeilen.filter((z) => z.zu_bestellen > 0).length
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

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt art="seite" breite="breit" titel={t('greifer.titel')} {...(titel ? { beschreibung: titel } : {})}>
        {abfrage.isPending ? (
          <Skelett className="h-40" />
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
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <p className="text-sm">
                <span className="zahlen font-semibold">{zeilen.length}</span>{' '}
                <span className="text-muted-foreground">{t('greifer.positionen')}</span>
                <span className="text-muted-foreground mx-2">·</span>
                <span className="zahlen font-semibold">{zeilen.length - bestellen}</span>{' '}
                <span className="text-muted-foreground">{t('greifer.alleDa')}</span>
                <span className="text-muted-foreground mx-2">·</span>
                <span className={cn('zahlen font-semibold', bestellen > 0 && 'text-warn')}>{bestellen}</span>{' '}
                <span className="text-muted-foreground">{t('greifer.bestellenZahl')}</span>
              </p>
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
            </div>
            <p className="text-muted-foreground text-xs">
              {auftrag ? t('greifer.hinweisAuftrag') : t('greifer.hinweis')}
            </p>
            <ul className="flex flex-col divide-y">
              {zeilen.map((z) => (
                <GreiferZeileKarte
                  key={z.material_id ?? z.nr}
                  z={z}
                  auftrag={!!projektId}
                  onMelden={() => {
                    setMelden(z)
                  }}
                />
              ))}
            </ul>
            {hinzufuegen}
          </div>
        )}
        {pdf.vorschau}
        {melden?.artikel_id && (
          <BestandMeldenDialog
            artikel={{
              artikel_id: melden.artikel_id,
              artikel: melden.artikel ?? melden.bezeichnung,
              lagerplatz: melden.lagerplatz,
              menge: melden.bestand,
              einheit: melden.einheit,
            }}
            onSchliessen={() => {
              setMelden(null)
            }}
          />
        )}
      </DialogInhalt>
    </Dialog>
  )
}
