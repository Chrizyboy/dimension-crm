import { FileUp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { useAktion } from '../hooks/useAktion'
import { bildFuer, dateiLesen } from '../lib/einspielen'
import { bildSetzen, einspielen } from '../services/metricool'
import { MEDIEN_ANNEHMEN } from '../lib/medien'
import { medienHochladen } from '../services/medien'

/**
 * «Datei einspielen» (Chris 27.12.2026): die vorbereiteten Beiträge aus social-media-daten.json samt Bildern ins
 * CRM holen. Gleiche ID = aktualisieren (nur solange der Beitrag noch nicht freigegeben ist), Bilder nur, wo noch
 * keines hängt. Veröffentlicht wird dabei nichts: alles landet als Entwurf oder Idee bei Loris.
 */
export function EinspielenDialog({ onSchliessen }: { onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [json, setJson] = useState<File | null>(null)
  const [bilder, setBilder] = useState<File[]>([])
  const [bericht, setBericht] = useState<{
    beitraege: number
    bilder: number
    ohne: number
  } | null>(null)

  async function los() {
    if (!json) return
    const r = await aus(async () => {
      const liste = dateiLesen(await json.text())
      const antwort = await einspielen(liste)
      let mitBild = 0
      let ohne = 0
      for (const a of antwort.filter((x) => x.ohne_bild)) {
        const b = liste.find((x) => x.id === a.schluessel)
        const datei = b && bildFuer(b, bilder)
        if (!datei) {
          if (b?.bild) ohne++
          continue
        }
        await bildSetzen(a.id, await medienHochladen(a.id, datei))
        mitBild++
      }
      return { beitraege: antwort.length, bilder: mitBild, ohne }
    })
    if (r) setBericht(r)
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('werbung.social.einspielen.titel')}
        beschreibung={t('werbung.social.einspielen.text')}
        fuss={
          bericht ? (
            <Button onClick={onSchliessen}>{t('allgemein.schliessen')}</Button>
          ) : (
            <Button laedt={laeuft} disabled={!json} onClick={() => void los()}>
              <FileUp />
              {t('werbung.social.einspielen.los')}
            </Button>
          )
        }
      >
        {bericht ? (
          <p className="text-sm">{t('werbung.social.einspielen.bericht', bericht)}</p>
        ) : (
          <div className="flex flex-col gap-3">
            <Feld id="einspielen-json" label={t('werbung.social.einspielen.datei')}>
              <Input
                id="einspielen-json"
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  setJson(e.target.files?.[0] ?? null)
                }}
              />
            </Feld>
            <Feld id="einspielen-bilder" label={t('werbung.social.einspielen.bilder')}>
              <Input
                id="einspielen-bilder"
                type="file"
                accept={MEDIEN_ANNEHMEN}
                multiple
                onChange={(e) => {
                  setBilder(Array.from(e.target.files ?? []))
                }}
              />
            </Feld>
          </div>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
