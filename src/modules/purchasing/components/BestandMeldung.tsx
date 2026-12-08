import { Check, ClipboardCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatDatum } from '@/lib/format'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { lagerMeldungErledigt } from '../services/lager'
import type { LagerZeile } from '../types'
import { BestandMeldenDialog } from './BestandMeldenDialog'

/** Knopf «Bestand stimmt nicht» mit Meldedialog (jede Person, die das Lager sieht). */
export function MeldenKnopf({ zeile, gross = false }: { zeile: LagerZeile; gross?: boolean }) {
  const { t } = useTranslation()
  const [offen, setOffen] = useState(false)
  return (
    <>
      <Button
        variant={gross ? 'secondary' : 'ghost'}
        size={gross ? 'default' : 'sm'}
        onClick={() => {
          setOffen(true)
        }}
      >
        <TriangleAlert />
        {t('lagerMeldung.knopf')}
      </Button>
      {offen && (
        <BestandMeldenDialog
          artikel={{
            artikel_id: zeile.artikel_id,
            artikel: zeile.artikel,
            lagerplatz: zeile.lagerplatz,
            menge: zeile.menge,
            einheit: zeile.einheit,
          }}
          onSchliessen={() => {
            setOffen(false)
          }}
        />
      )}
    </>
  )
}

/**
 * Offene Meldung am Artikel: wer, wann, was gezählt wurde. «Inventur» bucht den gezählten Bestand (das erledigt die
 * Meldung), «Stimmt» schliesst sie ohne Buchung.
 */
export function MeldungHinweis({ zeile, onInventur }: { zeile: LagerZeile; onInventur: () => void }) {
  const { t } = useTranslation()
  const aktion = useAktion()
  if (!zeile.gemeldet_am) return null
  return (
    <div className="bg-warn-soft flex flex-col gap-2 rounded-lg border px-3 py-2 text-sm">
      <p className="flex items-start gap-2">
        <TriangleAlert className="text-warn mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-medium">
            {t('lagerMeldung.offen', { von: zeile.gemeldet_von ?? '–', am: formatDatum(zeile.gemeldet_am) })}
          </span>
          {zeile.gemeldet_text ? ` ${zeile.gemeldet_text}` : ''}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onInventur}>
          <ClipboardCheck />
          {t('lagerSeite.akte.inventur')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          laedt={aktion.laeuft}
          onClick={() =>
            void aktion.aus(() => lagerMeldungErledigt(zeile.artikel_id), zweisprachig('lagerMeldung.erledigt'))
          }
        >
          <Check />
          {t('lagerMeldung.stimmt')}
        </Button>
      </div>
    </div>
  )
}
