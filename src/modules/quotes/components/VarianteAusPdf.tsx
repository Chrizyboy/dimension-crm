import { FileUp } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useOffertAenderung } from '../hooks/useOfferten'
import { leseEturnityOfferte } from '../lib/eturnity'
import { pdfZeilen } from '../lib/pdfText'
import { setzeAngaben } from '../services/ablauf'
import { legePdfAb } from '../services/offerten'
import { stuecklisteFuerDb } from '../services/stueckliste'
import type { Offerte, OffertVariante } from '../types'

/** Höchstens drei Varianten (Chris 1.1.2027). */
export const MAX_VARIANTEN = 3

/**
 * Neue Variante aus einem weiteren Eturnity-PDF derselben Offerte (Chris 1.1.2027: definitive Offerten kommen aus
 * Eturnity, auch mit Varianten). Das PDF liegt danach bei der Offerte, die Variante trägt Betrag, Leistung, Batterie
 * und Stückliste; gewählt wird sie erst mit «Wählen». Fehlen noch Varianten, wird die heutige Offerte zur Variante A.
 */
export function VarianteAusPdf({ o }: { o: Offerte }) {
  const { t } = useTranslation()
  const feld = useRef<HTMLInputElement>(null)
  const hinzufuegen = useOffertAenderung(async (datei: File) => {
    // Ein PDF, das sich nicht lesen lässt, meldet dasselbe wie eines ohne Total (Prüfrunde 5, S5: «passiert nichts»).
    const werte = await pdfZeilen(datei)
      .then(leseEturnityOfferte)
      .catch(() => ({ betragRappen: undefined }) as ReturnType<typeof leseEturnityOfferte>)
    if (werte.betragRappen === undefined) throw new Error('offerten.varianten.pdfUnlesbar')
    const bisher: OffertVariante[] = o.varianten.length
      ? o.varianten
      : [
          {
            k: 'A',
            titel: t('offerten.varianten.vorschlagA'),
            betragRappen: o.betragRappen,
            kwp: o.kwp,
            batterie: o.batterie,
            text: null,
            quelle: o.eturnityId ? 'eturnity' : 'hand',
          },
        ]
    if (bisher.length >= MAX_VARIANTEN) throw new Error('offerten.varianten.voll')
    const dok = await legePdfAb({ id: o.id, kontaktId: o.kontaktId }, datei)
    const k = String.fromCharCode(65 + bisher.length)
    const neu: OffertVariante = {
      k,
      titel: [werte.kwp ? `${werte.kwp} kWp` : null, werte.batterie ?? null].filter(Boolean).join(' · ') || null,
      betragRappen: werte.betragRappen,
      kwp: werte.kwp ?? null,
      batterie: werte.batterie ?? null,
      text: null,
      quelle: 'eturnity',
      dokumentId: dok.id,
      ...(werte.stueckliste?.length ? { stueckliste: stuecklisteFuerDb(werte.stueckliste) } : {}),
    }
    await setzeAngaben(o.id, { varianten: [...bisher, neu] })
    return k
  })
  const voll = o.varianten.length >= MAX_VARIANTEN

  return (
    <>
      <input
        ref={feld}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        aria-label={t('offerten.varianten.ausPdf')}
        onChange={(e) => {
          const datei = e.target.files?.[0]
          e.target.value = ''
          if (!datei) return
          hinzufuegen.mutate(datei, {
            onSuccess: (k) => {
              melde('ok', zweisprachig('offerten.varianten.ausPdfOk', { k }))
            },
            onError: (f) => {
              const eigen = f instanceof Error && f.message.startsWith('offerten.varianten.') ? f.message : null
              if (eigen) melde('warnung', zweisprachig(eigen))
              else if (fachFehlerSchluessel(f)) melde('warnung', zweisprachig(fachFehlerSchluessel(f) ?? ''))
              else meldeFehler(f, 'offerten.varianten')
            },
          })
        }}
      />
      <Button
        size="sm"
        variant="ghost"
        disabled={voll}
        title={voll ? t('offerten.varianten.voll') : undefined}
        laedt={hinzufuegen.isPending}
        onClick={() => feld.current?.click()}
      >
        <FileUp />
        {t('offerten.varianten.ausPdf')}
      </Button>
    </>
  )
}
