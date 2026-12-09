import { ClipboardCheck, ListPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { alsZahl, formatMenge } from '../lib/anzeige'
import { PRUEFEN_BIS } from '../lib/bestellliste'
import { lagerBestandPruefen, lagerNachbestellen } from '../services/bestellliste'

/** Welcher Artikel gezählt wird und was im System steht. */
export interface PruefArtikel {
  artikel_id: string
  menge: number | null
  einheit: string | null
}

/**
 * Bestand prüfen (Chris 08.12.2026: «Zeigt der Bestand 10 Stück oder weniger, zählt der Mitarbeiter kurz nach; stimmt
 * es nicht, Bestand anpassen»). Gezählt eingeben, «Bestätigen»: gleich = stimmt, sonst passt die Datenbank den Bestand
 * an (Inventur). Danach fragt es «Nachbestellen?» (Pop-up 08.12.2026 «Nur fragen»), wenn 10 oder weniger da sind.
 */
export function BestandPruefen({ artikel, id, className }: { artikel: PruefArtikel; id: string; className?: string }) {
  const { t } = useTranslation()
  const aktion = useAktion()
  const [eingabe, setEingabe] = useState('')
  const [ergebnis, setErgebnis] = useState<{ gezaehlt: number; korrigiert: boolean; aufListe: boolean } | null>(null)
  const gezaehlt = eingabe.trim() ? alsZahl(eingabe) : null
  const einheit = artikel.einheit ?? ''

  async function bestaetigen() {
    if (gezaehlt === null || gezaehlt < 0) return
    let r: Awaited<ReturnType<typeof lagerBestandPruefen>> | null = null
    await aktion.aus(async () => {
      r = await lagerBestandPruefen(artikel.artikel_id, gezaehlt)
    })
    const fertig = r as Awaited<ReturnType<typeof lagerBestandPruefen>> | null
    if (fertig) setErgebnis({ gezaehlt, korrigiert: fertig.korrigiert, aufListe: fertig.auf_liste })
  }

  if (ergebnis) {
    const fragen = ergebnis.gezaehlt <= PRUEFEN_BIS && !ergebnis.aufListe
    return (
      <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm', className)}>
        <span className="text-muted-foreground">
          {ergebnis.korrigiert
            ? t('lagerPruefen.angepasst', { menge: formatMenge(ergebnis.gezaehlt), einheit })
            : t('lagerPruefen.stimmt')}
          {ergebnis.aufListe ? ` ${t('lagerPruefen.aufListe')}` : ''}
        </span>
        {fragen && (
          <span className="flex items-center gap-2">
            <span className="font-medium">{t('lagerPruefen.nachbestellen')}</span>
            <Button
              size="sm"
              variant="secondary"
              laedt={aktion.laeuft}
              onClick={() =>
                void aktion
                  .aus(() => lagerNachbestellen(artikel.artikel_id), zweisprachig('lagerPruefen.gesetzt'))
                  .then((ok) => {
                    if (ok) setErgebnis({ ...ergebnis, aufListe: true })
                  })
              }
            >
              <ListPlus />
              {t('lagerPruefen.ja')}
            </Button>
          </span>
        )}
      </div>
    )
  }

  return (
    <form
      className={cn('flex flex-wrap items-center gap-2 text-sm', className)}
      onSubmit={(e) => {
        e.preventDefault()
        void bestaetigen()
      }}
    >
      <label htmlFor={id} className="text-muted-foreground">
        {t('lagerPruefen.frage', {
          menge: artikel.menge === null ? '–' : formatMenge(artikel.menge),
          einheit,
        })}
      </label>
      <span className="flex items-center gap-2">
        <Input
          id={id}
          inputMode="decimal"
          className="h-8 w-20 text-right"
          placeholder={t('lagerPruefen.gezaehlt')}
          value={eingabe}
          onChange={(e) => {
            setEingabe(e.target.value)
          }}
        />
        <Button type="submit" size="sm" laedt={aktion.laeuft} disabled={gezaehlt === null || gezaehlt < 0}>
          <ClipboardCheck />
          {t('lagerPruefen.bestaetigen')}
        </Button>
      </span>
    </form>
  )
}

/**
 * In der Artikel-Akte und am Handy: bei 10 oder weniger (seit der letzten Zählung verändert) steht die Zählung gleich
 * offen, sonst reicht ein Knopf «Bestand prüfen». Ersetzt «Bestand stimmt nicht» (Chris 08.12.2026).
 */
export function PruefenBereich({
  zeile,
  gross = false,
}: {
  zeile: PruefArtikel & { pruefen: boolean | null }
  gross?: boolean
}) {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  if (!zeile.pruefen && !offen) {
    return (
      <Button
        variant={gross ? 'secondary' : 'ghost'}
        size={gross ? 'md' : 'sm'}
        onClick={() => {
          setOffen(true)
        }}
      >
        <ClipboardCheck />
        {t('lagerPruefen.knopf')}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border px-3 py-2">
      {zeile.pruefen && <p className="text-warn text-xs font-medium">{t('lagerPruefen.hinweis')}</p>}
      <BestandPruefen artikel={zeile} id={`pr-${zeile.artikel_id}`} />
    </div>
  )
}
