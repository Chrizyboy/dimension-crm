import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { alsZahl, formatMenge } from '../lib/anzeige'
import { lagerBestandMelden } from '../services/lager'

/** Was gemeldet wird: Artikel mit Platz und Bestand im System. */
export interface MeldeArtikel {
  artikel_id: string
  artikel: string
  lagerplatz: string | null
  menge: number | null
  einheit: string | null
}

/**
 * «Bestand stimmt nicht» melden (Chris 08.12.2026: «Die Mitarbeiter sollen melden können, wenn der Bestand nicht
 * stimmt»). Gezählte Menge und Bemerkung sind freiwillig; die Glocke geht an die Administration, gebucht wird nichts.
 */
export function BestandMeldenDialog({ artikel, onSchliessen }: { artikel: MeldeArtikel; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const aktion = useAktion()
  const [menge, setMenge] = useState('')
  const [notiz, setNotiz] = useState('')
  const gezaehlt = menge.trim() ? alsZahl(menge) : null
  const ungueltig = menge.trim() !== '' && (gezaehlt === null || gezaehlt < 0)

  async function senden() {
    const ok = await aktion.aus(
      () => lagerBestandMelden(artikel.artikel_id, gezaehlt, notiz.trim() || null),
      zweisprachig('lagerMeldung.gemeldet'),
    )
    if (ok) onSchliessen()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('lagerMeldung.titel')}
        beschreibung={[artikel.artikel, artikel.lagerplatz].filter(Boolean).join(' · ')}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button laedt={aktion.laeuft} disabled={ungueltig} onClick={() => void senden()}>
              <TriangleAlert />
              {t('lagerMeldung.senden')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground text-sm">
            {t('lagerMeldung.imSystem', {
              menge: artikel.menge === null ? '–' : formatMenge(artikel.menge),
              einheit: artikel.einheit ?? '',
            })}
          </p>
          <Feld
            id="bm-menge"
            label={t('lagerMeldung.gezaehlt')}
            hinweis={t('lagerMeldung.gezaehltHinweis')}
            fehler={ungueltig ? t('lagerMeldung.zahl') : undefined}
          >
            <Input
              id="bm-menge"
              inputMode="decimal"
              value={menge}
              onChange={(e) => {
                setMenge(e.target.value)
              }}
            />
          </Feld>
          <Feld id="bm-notiz" label={t('lagerMeldung.bemerkung')}>
            <Input
              id="bm-notiz"
              value={notiz}
              placeholder={t('lagerMeldung.bemerkungBeispiel')}
              onChange={(e) => {
                setNotiz(e.target.value)
              }}
            />
          </Feld>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
