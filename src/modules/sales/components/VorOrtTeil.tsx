import { Camera, Check, Circle } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/feld'
import { cn } from '@/lib/utils'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { useVerkaufAenderung } from '../hooks/useVerkauf'
import { feldWert, vorOrtOrdner, type VorOrtDaten, type VorOrtFeld, type VorOrtTeil as Teil } from '../lib/vorOrt'
import { speichereBesichtigungsFoto } from '../services/leads'

interface Props {
  teil: Teil
  daten: VorOrtDaten
  /** Ordner der Lead-Dateien, eines pro Datei (zählt die Fotos je Punkt). */
  ordner: readonly (string | null)[]
  /** Felder und Fotos, die ein früherer Teil schon zeigt (z. B. Dachfläche bei Solar und Dach). */
  schonGezeigt: ReadonlySet<string>
  verkaufschanceId: string
  sprache: 'de' | 'fr'
  onFeld: (schluessel: string, wert: string) => void
}

/** Ein Block der Vor-Ort-Checkliste: grosse Felder und Knöpfe fürs Tablet, je Pflichtfoto direkt die Kamera. */
export function VorOrtTeil({ teil, daten, ordner, schonGezeigt, verkaufschanceId, sprache, onFeld }: Props) {
  const { t } = useTranslation()
  const kamera = useRef<HTMLInputElement>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const hochladen = useVerkaufAenderung((e: { foto: string; datei: File }) =>
    speichereBesichtigungsFoto(verkaufschanceId, vorOrtOrdner(e.foto), e.datei),
  )
  const felder = teil.felder.filter((f) => !schonGezeigt.has(`f:${f.schluessel}`))
  const fotos = teil.fotos.filter((f) => !schonGezeigt.has(`b:${f.schluessel}`))
  if (!felder.length && !fotos.length) return null

  async function gewaehlt(liste: FileList | null) {
    if (!liste?.length || !foto) return
    try {
      // Mehrere Bilder auf einmal (Galerie): eines nach dem anderen, damit keines verloren geht.
      for (const datei of Array.from(liste)) await hochladen.mutateAsync({ foto, datei })
      melde('ok', { de: 'Foto gespeichert', fr: 'Photo enregistrée' })
    } catch (f) {
      meldeFehler(f, 'vor-ort-foto')
      melde('kritisch', { de: 'Foto nicht gespeichert', fr: 'Photo non enregistrée' })
    } finally {
      setFoto(null)
      if (kamera.current) kamera.current.value = ''
    }
  }

  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{teil.text[sprache]}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-5">
        {felder.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {felder.map((f) => (
              <FeldEingabe
                key={f.schluessel}
                feld={f}
                wert={feldWert(daten, f.schluessel)}
                sprache={sprache}
                onFeld={onFeld}
              />
            ))}
          </div>
        )}
        {fotos.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold">{t('verkauf.vorOrt.fotos')}</h3>
            <ul className="flex flex-col">
              {fotos.map((f) => {
                const anzahl = ordner.filter((o) => o === vorOrtOrdner(f.schluessel)).length
                return (
                  <li key={f.schluessel} className="flex min-h-12 items-center gap-3 border-b last:border-b-0">
                    {anzahl > 0 ? (
                      <Check className="text-ok size-5 shrink-0" aria-label="✓" />
                    ) : (
                      <Circle className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="flex-1 text-sm">
                      {f.text[sprache]}
                      {f.pflicht === false && (
                        <span className="text-muted-foreground"> · {t('verkauf.vorOrt.freiwillig')}</span>
                      )}
                    </span>
                    {anzahl > 0 && (
                      <span className="text-muted-foreground text-xs">
                        {t('verkauf.vorOrt.anzahlFotos', { anzahl })}
                      </span>
                    )}
                    <Button
                      size="lg"
                      variant={anzahl > 0 ? 'secondary' : 'primary'}
                      laedt={hochladen.isPending && foto === f.schluessel}
                      aria-label={`${t('verkauf.vorOrt.foto')}: ${f.text[sprache]}`}
                      onClick={() => {
                        setFoto(f.schluessel)
                        kamera.current?.click()
                      }}
                    >
                      <Camera />
                      {anzahl > 0 ? t('verkauf.vorOrt.nochEins') : t('verkauf.vorOrt.foto')}
                    </Button>
                  </li>
                )
              })}
            </ul>
            <input
              ref={kamera}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={(e) => void gewaehlt(e.target.files)}
            />
          </div>
        )}
      </KarteInhalt>
    </Karte>
  )
}

/** Eingabe eines Feldes: Auswahl als Knöpfe (schneller mit dem Finger als eine Liste), sonst grosse Felder. */
function FeldEingabe({
  feld,
  wert,
  sprache,
  onFeld,
}: {
  feld: VorOrtFeld
  wert: string
  sprache: 'de' | 'fr'
  onFeld: (schluessel: string, wert: string) => void
}) {
  const { t } = useTranslation()
  const id = `vor-ort-${feld.schluessel}`
  const label = (
    <>
      {feld.text[sprache]}
      {feld.einheit ? ` (${feld.einheit})` : ''}
      {feld.pflicht === false && (
        <span className="text-muted-foreground font-normal"> · {t('verkauf.vorOrt.freiwillig')}</span>
      )}
    </>
  )
  if (feld.art === 'wahl') {
    return (
      <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">{label}</legend>
        <div className="flex flex-wrap gap-2">
          {(feld.optionen ?? []).map((o) => {
            const gewaehlt = wert === o.wert
            return (
              <button
                key={o.wert}
                type="button"
                aria-pressed={gewaehlt}
                onClick={() => {
                  onFeld(feld.schluessel, gewaehlt ? '' : o.wert)
                }}
                className={cn(
                  'focus-visible:ring-ring min-h-11 rounded-full border px-4 text-sm outline-none focus-visible:ring-2',
                  gewaehlt
                    ? 'border-transparent bg-[image:var(--akzent-verlauf)] font-semibold text-[#120a00]'
                    : 'border-[var(--glas-rand)] bg-[var(--glas-feld)] hover:bg-[var(--glas-wahl)]',
                )}
              >
                {o[sprache]}
              </button>
            )
          })}
        </div>
      </fieldset>
    )
  }
  const lang = feld.art === 'notiz'
  return (
    <div className={cn('flex flex-col gap-1.5', lang && 'sm:col-span-2')}>
      <Label htmlFor={id}>{label}</Label>
      {lang ? (
        <Textarea
          id={id}
          rows={2}
          className="text-base"
          value={wert}
          onChange={(e) => {
            onFeld(feld.schluessel, e.target.value)
          }}
        />
      ) : (
        <Input
          id={id}
          type={feld.art === 'zahl' ? 'number' : feld.art === 'datum' ? 'date' : 'text'}
          inputMode={feld.art === 'zahl' ? 'decimal' : undefined}
          className="h-11 text-base"
          value={wert}
          onChange={(e) => {
            onFeld(feld.schluessel, e.target.value)
          }}
        />
      )}
    </div>
  )
}
