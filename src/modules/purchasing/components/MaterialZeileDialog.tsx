import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatChf } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { alsZahl, formatMenge } from '../lib/anzeige'
import { lagerBuchen, ladeLagerFuerArtikel } from '../services/lager'
import { zeileSpeichern } from '../services/material'
import type { MaterialZeile } from '../types'
import { ArtikelWahl } from './ArtikelWahl'

/**
 * Zeile der Materialliste anlegen oder ändern: Artikel aus der Preisliste (oder freier Text), Menge, Einheit.
 * Mit Artikel zeigt der Dialog, was in Muri und Bulle frei ist (Platz, EKP), und reserviert bei einer neuen Zeile
 * gleich die gewünschte Menge im Lager des Projekts. Fällt das Lager danach unter den Mindestbestand, warnt er.
 */
export function MaterialZeileDialog({
  projektId,
  zeile,
  onSchliessen,
}: {
  projektId: string
  zeile: MaterialZeile | null
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [artikelId, setArtikelId] = useState(zeile?.artikel_id ?? null)
  const [bezeichnung, setBezeichnung] = useState(zeile?.bezeichnung ?? '')
  const [menge, setMenge] = useState(zeile ? formatMenge(zeile.menge) : '1')
  const [einheit, setEinheit] = useState(zeile?.einheit ?? 'Stk')
  const [notiz, setNotiz] = useState(zeile?.notiz ?? '')
  const [reservieren, setReservieren] = useState<string | null>(null)
  const n = alsZahl(menge)
  const lager = useQuery({
    queryKey: ['einkauf', 'lager-artikel', artikelId],
    queryFn: () => ladeLagerFuerArtikel(artikelId ?? ''),
    enabled: artikelId !== null,
  })
  const bestaende = artikelId ? (lager.data ?? []) : []
  const freiMax = Math.max(0, ...bestaende.map((b) => b.frei))
  const vorschlag = Math.min(n ?? 0, freiMax)
  const r = reservieren === null ? vorschlag : (alsZahl(reservieren) ?? 0)
  const darfReservieren = zeile === null && artikelId !== null && freiMax > 0
  const unterMindest = bestaende.filter(
    (b) => b.mindestmenge !== null && b.frei >= r && b.frei - r < b.mindestmenge && r > 0,
  )
  const gueltig = bezeichnung.trim() !== '' && n !== null && n >= 0

  async function speichern() {
    const ok = await aus(async () => {
      const id = await zeileSpeichern({
        ...(zeile ? { id: zeile.id } : {}),
        projekt_id: projektId,
        artikel_id: artikelId,
        bezeichnung: bezeichnung.trim(),
        menge: n ?? 0,
        einheit: einheit.trim() || 'Stk',
        notiz: notiz.trim() || null,
      })
      // Ohne Lagerort bucht die Datenbank im Lager am Standort des Projekts (Muri oder Bulle).
      if (darfReservieren && artikelId && r > 0) {
        await lagerBuchen({
          art: 'reservierung',
          artikel_id: artikelId,
          menge: Math.min(r, n ?? 0),
          projekt_material_id: id,
        })
      }
    })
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
        titel={zeile ? t('einkauf.zeile.bearbeiten') : t('einkauf.zeile.neu')}
        beschreibung={t('einkauf.zeile.text')}
        fuss={
          <>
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
          <Feld id="mz-artikel" label={t('einkauf.zeile.artikel')}>
            <ArtikelWahl
              id="mz-artikel"
              onWahl={(a) => {
                setArtikelId(a.id)
                setBezeichnung(a.name)
                setEinheit(a.einheit)
              }}
              onFrei={(text) => {
                setArtikelId(null)
                setBezeichnung(text)
              }}
            />
          </Feld>
          <Feld
            id="mz-bezeichnung"
            label={t('einkauf.zeile.bezeichnung')}
            pflicht
            {...(artikelId ? {} : { hinweis: t('einkauf.zeile.ohneArtikel') })}
          >
            <Input
              id="mz-bezeichnung"
              value={bezeichnung}
              onChange={(e) => {
                setBezeichnung(e.target.value)
              }}
            />
          </Feld>
          <div className="grid grid-cols-2 gap-3">
            <Feld id="mz-menge" label={t('einkauf.zeile.menge')} pflicht>
              <Input
                id="mz-menge"
                inputMode="decimal"
                value={menge}
                onChange={(e) => {
                  setMenge(e.target.value)
                }}
              />
            </Feld>
            <Feld id="mz-einheit" label={t('einkauf.zeile.einheit')}>
              <Input
                id="mz-einheit"
                value={einheit}
                onChange={(e) => {
                  setEinheit(e.target.value)
                }}
              />
            </Feld>
          </div>
          {bestaende.length > 0 && (
            <div className="bg-muted/50 flex flex-col gap-1 rounded-md border px-3 py-2 text-sm" role="status">
              <p className="font-medium">{t('einkauf.zeile.imLager')}</p>
              <ul className="flex flex-col gap-0.5">
                {bestaende.map((b) => (
                  <li key={b.id}>
                    {[
                      `${b.lagerort}: ${t('einkauf.zeile.frei', { menge: formatMenge(b.frei), einheit: b.einheit })}`,
                      b.lagerplatz ? t('einkauf.zeile.platz', { platz: b.lagerplatz }) : null,
                      b.ekp_rappen !== null ? `EKP ${formatChf(b.ekp_rappen, { mitWaehrung: true })}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {artikelId && lager.isSuccess && bestaende.length === 0 && (
            <p className="text-muted-foreground text-sm">{t('einkauf.zeile.nichtImLager')}</p>
          )}
          {darfReservieren && (
            <Feld
              id="mz-reservieren"
              label={t('einkauf.zeile.reservieren')}
              hinweis={t('einkauf.zeile.reservierenHinweis')}
            >
              <Input
                id="mz-reservieren"
                inputMode="decimal"
                value={reservieren ?? formatMenge(vorschlag)}
                onChange={(e) => {
                  setReservieren(e.target.value)
                }}
              />
            </Feld>
          )}
          {darfReservieren && unterMindest.length > 0 && (
            <p role="alert" className="text-warn text-sm">
              {t('einkauf.zeile.unterMindest', {
                lager: unterMindest.map((b) => `${b.lagerort} (${formatMenge(b.mindestmenge ?? 0)})`).join(', '),
              })}
            </p>
          )}
          <Feld id="mz-notiz" label={t('einkauf.feld.notiz')}>
            <Input
              id="mz-notiz"
              value={notiz}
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
