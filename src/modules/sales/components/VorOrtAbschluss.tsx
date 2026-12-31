import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Label } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { VorOrtErgebnis } from '../lib/vorOrt'

/** Reihenfolge der Ergebnisse im Fenster; nur «offertbereit» schickt den Lead an die Offerte. */
const ERGEBNISSE: readonly VorOrtErgebnis[] = [
  'offertbereit',
  'unterlagen',
  'abklaerung',
  'entscheid',
  'zweite',
  'spaeter',
  'kein_interesse',
]

interface Props {
  offen: boolean
  /** Fehlende Pflichtpunkte: dann kann der Termin noch nicht «offertbereit» sein. */
  fehlen: number
  laedt: boolean
  onSchliessen: () => void
  onAbschliessen: (ergebnis: VorOrtErgebnis, text: string) => void
}

/**
 * Abschluss mit Ergebnis (Prüfung ChatGPT 31.12.2026): «Besichtigung fertig» heisst nicht «Andy kann offerieren».
 * Offertbereit nur mit vollständiger Checkliste; sonst sagt der Aussendienst, was fehlt oder zu tun ist.
 */
export function VorOrtAbschluss({ offen, fehlen, laedt, onSchliessen, onAbschliessen }: Props) {
  const { t } = useTranslation()
  const [ergebnis, setErgebnis] = useState<VorOrtErgebnis | null>(fehlen ? null : 'offertbereit')
  const [text, setText] = useState('')
  const textNoetig = !!ergebnis && ergebnis !== 'offertbereit'
  return (
    <Dialog
      open={offen}
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('verkauf.vorOrt.abschlussTitel')}
        beschreibung={
          fehlen ? t('verkauf.vorOrt.unvollstaendigText', { anzahl: fehlen }) : t('verkauf.vorOrt.vollstaendig')
        }
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('verkauf.vorOrt.weiter')}
            </Button>
            <Button
              laedt={laedt}
              disabled={!ergebnis || (textNoetig && !text.trim())}
              onClick={() => {
                if (ergebnis) onAbschliessen(ergebnis, text.trim())
              }}
            >
              {t('verkauf.vorOrt.abschliessen')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">{t('verkauf.vorOrt.ergebnisFrage')}</legend>
            {ERGEBNISSE.map((e) => {
              const gesperrt = e === 'offertbereit' && fehlen > 0
              const an = ergebnis === e
              return (
                <button
                  key={e}
                  type="button"
                  aria-pressed={an}
                  disabled={gesperrt}
                  onClick={() => {
                    setErgebnis(e)
                  }}
                  className={cn(
                    'focus-visible:ring-ring flex min-h-12 flex-col items-start rounded-xl border px-4 py-2 text-left outline-none focus-visible:ring-2 disabled:opacity-50',
                    an
                      ? 'border-transparent bg-[image:var(--akzent-verlauf)] text-[#120a00]'
                      : 'border-[var(--glas-rand)] bg-[var(--glas-feld)] hover:bg-[var(--glas-wahl)]',
                  )}
                >
                  <span className="text-sm font-semibold">{t(`verkauf.vorOrt.ergebnis_${e}`)}</span>
                  <span className={cn('text-xs', !an && 'text-muted-foreground')}>
                    {gesperrt ? t('verkauf.vorOrt.erstVollstaendig') : t(`verkauf.vorOrt.ergebnisText_${e}`)}
                  </span>
                </button>
              )
            })}
          </fieldset>
          {textNoetig && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vor-ort-offen">{t('verkauf.vorOrt.wasFehlt')}</Label>
              <Textarea
                id="vor-ort-offen"
                rows={3}
                className="text-base"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                }}
              />
            </div>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
