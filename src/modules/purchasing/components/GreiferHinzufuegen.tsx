import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { formatMenge } from '../lib/anzeige'
import { projektMaterialHinzufuegen } from '../services/lager'
import type { LagerZeile } from '../types'
import { LagerArtikelSuche } from './LagerArtikelSuche'

/**
 * Artikel aus dem Lager von Hand auf den Greiferzettel eines Auftrags setzen (Chris 08.12.2026: «auf der Offerte ist
 * nicht alles drauf»). Erst Artikel suchen, dann Menge; Freies wird gleich für den Auftrag reserviert.
 */
export function GreiferHinzufuegen({ projektId, onFertig }: { projektId: string; onFertig: () => void }) {
  const { t } = useTranslation()
  const aktion = useAktion()
  const [artikel, setArtikel] = useState<LagerZeile | null>(null)
  const [menge, setMenge] = useState('1')
  const zahl = Number(menge.replace(',', '.'))
  const speichern = async () => {
    if (!artikel || !(zahl > 0)) return
    const ok = await aktion.aus(
      () => projektMaterialHinzufuegen(projektId, artikel.artikel_id, zahl),
      zweisprachig('greifer.hinzugefuegt'),
    )
    if (ok) onFertig()
  }

  return (
    <div className="bg-surface-2/60 flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t('greifer.hinzufuegen')}</h3>
        <Button size="icon" variant="ghost" aria-label={t('allgemein.schliessen')} onClick={onFertig}>
          <X />
        </Button>
      </div>
      {!artikel ? (
        <LagerArtikelSuche id="gz-neu" start="" onWahl={setArtikel} />
      ) : (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void speichern()
          }}
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium break-words">{artikel.artikel}</p>
            <p className="text-muted-foreground text-xs">
              {[artikel.lagerplatz, t('greifer.imLager', { menge: formatMenge(artikel.menge - artikel.reserviert) })]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <button
              type="button"
              className="text-accent-ink text-xs underline"
              onClick={() => {
                setArtikel(null)
              }}
            >
              {t('greifer.anderer')}
            </button>
          </div>
          <Feld label={`${t('greifer.menge')} (${artikel.einheit})`} id="gz-neu-menge" className="w-28">
            <Input
              id="gz-neu-menge"
              inputMode="decimal"
              autoFocus
              value={menge}
              onChange={(e) => {
                setMenge(e.target.value)
              }}
            />
          </Feld>
          <Button type="submit" laedt={aktion.laeuft} disabled={!(zahl > 0)}>
            <Plus />
            {t('greifer.hinzufuegenKnopf')}
          </Button>
        </form>
      )}
    </div>
  )
}
