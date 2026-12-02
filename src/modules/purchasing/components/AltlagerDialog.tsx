import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InPapierkorbKnopf } from '@/components/shared/papierkorb/InPapierkorbKnopf'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input, Textarea } from '@/components/ui/input'
import { useAktion } from '../hooks/useAktion'
import { alsZahl } from '../lib/anzeige'
import { altbestandSpeichern } from '../services/altlager'
import type { Altbestand } from '../types'

type Text = 'bezeichnung' | 'nummer' | 'typ' | 'hersteller' | 'zustand' | 'notiz'

/** Zeile im alten Lager ändern oder neu Gezähltes erfassen. Ändert nichts im neuen Lager. */
export function AltlagerDialog({ zeile: z, onSchliessen }: { zeile: Altbestand | null; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [w, setW] = useState({
    bezeichnung: z?.bezeichnung ?? '',
    nummer: z?.nummer ?? '',
    typ: z?.typ ?? '',
    hersteller: z?.hersteller ?? '',
    zustand: z?.zustand ?? '',
    notiz: z?.notiz ?? '',
    menge: z?.menge == null ? '' : String(z.menge),
    verkauf: z?.verkauf == null ? 'offen' : z.verkauf ? 'ja' : 'nein',
  })
  const menge = w.menge.trim() === '' ? null : alsZahl(w.menge)
  const gueltig = w.bezeichnung.trim() !== '' && (w.menge.trim() === '' || (menge !== null && menge >= 0))
  const feld = (k: Text) => ({
    id: `al-${k}`,
    value: w[k],
    onChange: (e: { target: { value: string } }) => {
      setW((x) => ({ ...x, [k]: e.target.value }))
    },
  })
  const leer = (s: string) => s.trim() || null

  async function speichern() {
    if (!gueltig) return
    const ok = await aus(() =>
      altbestandSpeichern({
        ...(z ? { id: z.id } : {}),
        bezeichnung: w.bezeichnung.trim(),
        nummer: leer(w.nummer),
        typ: leer(w.typ),
        hersteller: leer(w.hersteller),
        zustand: leer(w.zustand),
        notiz: leer(w.notiz),
        menge,
        verkauf: w.verkauf === 'offen' ? null : w.verkauf === 'ja',
      }),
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
        titel={z ? z.bezeichnung : t('altesLager.neu')}
        beschreibung={t('altesLager.dialogText')}
        fuss={
          <>
            {z && (
              <InPapierkorbKnopf
                tabelle="lager_altbestand"
                id={z.id}
                name={z.bezeichnung}
                onFertig={onSchliessen}
                className="mr-auto"
              />
            )}
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button onClick={() => void speichern()} laedt={laeuft} disabled={!gueltig}>
              {t('allgemein.speichern')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Feld id="al-bezeichnung" label={t('altesLager.feld.bezeichnung')} pflicht>
            <Input {...feld('bezeichnung')} />
          </Feld>
          <div className="grid grid-cols-2 gap-3">
            <Feld id="al-hersteller" label={t('altesLager.feld.hersteller')}>
              <Input {...feld('hersteller')} />
            </Feld>
            <Feld id="al-nummer" label={t('altesLager.feld.nummer')}>
              <Input {...feld('nummer')} />
            </Feld>
            <Feld id="al-typ" label={t('altesLager.feld.typ')}>
              <Input {...feld('typ')} />
            </Feld>
            <Feld id="al-menge" label={t('altesLager.feld.menge')}>
              <Input
                id="al-menge"
                inputMode="decimal"
                placeholder="?"
                value={w.menge}
                onChange={(e) => {
                  setW((x) => ({ ...x, menge: e.target.value }))
                }}
              />
            </Feld>
            <Feld id="al-zustand" label={t('altesLager.feld.zustand')}>
              <Input {...feld('zustand')} />
            </Feld>
            <Feld id="al-verkauf" label={t('altesLager.feld.verkauf')}>
              <Auswahl
                id="al-verkauf"
                value={w.verkauf}
                onValueChange={(v) => {
                  setW((x) => ({ ...x, verkauf: v }))
                }}
                optionen={(['offen', 'ja', 'nein'] as const).map((v) => ({
                  wert: v,
                  text: t(`altesLager.verkaufWahl.${v}`),
                }))}
              />
            </Feld>
          </div>
          <Feld id="al-notiz" label={t('altesLager.feld.notiz')}>
            <Textarea rows={2} {...feld('notiz')} />
          </Feld>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
