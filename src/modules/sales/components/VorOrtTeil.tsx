import { Ban, Camera, Check, Circle, Info, Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import {
  feldWert,
  fotoPflicht,
  gilt,
  vorOrtOrdner,
  vorOrtTeilAnker,
  type VorOrtDaten,
  type VorOrtFoto,
  type VorOrtTeil as Teil,
} from '../lib/vorOrt'
import { VorOrtFeldEingabe } from './VorOrtFeldEingabe'
import { VorOrtFotoOhne } from './VorOrtFotoOhne'

interface Props {
  teil: Teil
  daten: VorOrtDaten
  bereiche: readonly string[]
  /** Ordner der Fotos im Lead und im Gerät, eines pro Datei (zählt die Fotos je Punkt). */
  ordner: readonly (string | null)[]
  /** Felder und Fotos, die ein früherer Teil schon zeigt (z. B. Dachfläche bei Solar und Dach). */
  schonGezeigt: ReadonlySet<string>
  sprache: 'de' | 'fr'
  onFeld: (schluessel: string, wert: string) => void
  onFoto: (foto: string, dateien: File[]) => Promise<void>
  onFotoOhne: (foto: string, grund: string | null) => void
}

/**
 * Ein Block der Vor-Ort-Checkliste: grosse Felder und Knöpfe fürs Tablet, je Foto direkt die Kamera. Was nicht
 * zutrifft (keine Ölheizung → kein Tank), erscheint nicht. Fotos im Haus erst nach der Fotofreigabe des Kunden.
 */
export function VorOrtTeil({
  teil,
  daten,
  bereiche,
  ordner,
  schonGezeigt,
  sprache,
  onFeld,
  onFoto,
  onFotoOhne,
}: Props) {
  const { t } = useTranslation()
  const kamera = useRef<HTMLInputElement>(null)
  // Für welches Foto die Auswahl offen ist: nur ein Merker, kein Ladezustand. Bricht man die Kamera ab, kommt
  // am iPhone kein «change», ein Ladekreis bliebe sonst für immer stehen.
  const ziel = useRef<string | null>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const [ohne, setOhne] = useState<VorOrtFoto | null>(null)
  const felder = teil.felder.filter((f) => !schonGezeigt.has(`f:${f.schluessel}`) && gilt(f.wenn, daten, bereiche))
  const fotos = teil.fotos.filter((f) => !schonGezeigt.has(`b:${f.schluessel}`) && gilt(f.wenn, daten, bereiche))
  const freigabe = feldWert(daten, 'fotofreigabe')
  if (!felder.length && !fotos.length && !teil.hinweis) return null

  async function gewaehlt(liste: FileList | null) {
    const schluessel = ziel.current
    ziel.current = null
    if (!liste?.length || !schluessel) return
    setFoto(schluessel)
    try {
      await onFoto(schluessel, Array.from(liste))
      melde('ok', { de: 'Foto im Gerät gespeichert', fr: 'Photo enregistrée sur l’appareil' })
    } catch (f) {
      meldeFehler(f, 'vor-ort-foto')
      melde('kritisch', { de: 'Foto nicht gespeichert', fr: 'Photo non enregistrée' })
    } finally {
      setFoto(null)
      if (kamera.current) kamera.current.value = ''
    }
  }

  return (
    // scroll-mt: die feste Kopfzeile verdeckt sonst den Titel nach dem Sprung aus der Foto-Übersicht.
    <Karte id={vorOrtTeilAnker(teil.schluessel)} className="scroll-mt-24">
      <KarteKopf>
        <KarteTitel>{teil.text[sprache]}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-5">
        {teil.hinweis && (
          <p className="bg-warn-soft text-foreground flex gap-2 rounded-lg p-3 text-sm">
            <Info className="text-warn mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {teil.hinweis[sprache]}
          </p>
        )}
        {felder.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {felder.map((f) => (
              <VorOrtFeldEingabe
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
                const grund = daten.fotoOhne?.[f.schluessel]
                // Fotos im Haus erst, wenn der Kunde gefragt wurde (Datenschutz); bei «Nein» gar nicht.
                const gesperrt =
                  !!f.innen && (freigabe === '' || freigabe === 'nein' || (!!f.privat && freigabe !== 'ja'))
                return (
                  <li
                    key={f.schluessel}
                    className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-b py-1.5 last:border-b-0"
                  >
                    {anzahl > 0 || grund ? (
                      <Check className="text-ok size-5 shrink-0" aria-label="✓" />
                    ) : (
                      <Circle className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="flex min-w-40 flex-1 flex-col text-sm">
                      <span>
                        {f.text[sprache]}
                        {!fotoPflicht(f, daten) && (
                          <span className="text-muted-foreground"> · {t('verkauf.vorOrt.freiwillig')}</span>
                        )}
                      </span>
                      {grund ? (
                        <span className="text-muted-foreground text-xs">
                          {t('verkauf.vorOrt.gehtNichtWeil', { grund })}
                        </span>
                      ) : gesperrt ? (
                        <span className="text-muted-foreground text-xs">
                          {freigabe === '' ? t('verkauf.vorOrt.zuerstFreigabe') : t('verkauf.vorOrt.keineFreigabe')}
                        </span>
                      ) : (
                        f.hinweis && <span className="text-muted-foreground text-xs">{f.hinweis[sprache]}</span>
                      )}
                    </span>
                    {anzahl > 0 && (
                      <span className="text-muted-foreground text-xs">
                        {t('verkauf.vorOrt.anzahlFotos', { anzahl })}
                      </span>
                    )}
                    {grund ? (
                      <Button
                        size="lg"
                        variant="ghost"
                        onClick={() => {
                          onFotoOhne(f.schluessel, null)
                        }}
                      >
                        <Undo2 />
                        {t('verkauf.vorOrt.doch')}
                      </Button>
                    ) : (
                      <>
                        {anzahl === 0 && (
                          <Button
                            size="lg"
                            variant="ghost"
                            aria-label={`${t('verkauf.vorOrt.gehtNicht')}: ${f.text[sprache]}`}
                            onClick={() => {
                              setOhne(f)
                            }}
                          >
                            <Ban />
                            {t('verkauf.vorOrt.gehtNicht')}
                          </Button>
                        )}
                        <Button
                          size="lg"
                          disabled={gesperrt}
                          variant={anzahl > 0 ? 'secondary' : 'primary'}
                          laedt={foto === f.schluessel}
                          aria-label={`${t('verkauf.vorOrt.foto')}: ${f.text[sprache]}`}
                          onClick={() => {
                            ziel.current = f.schluessel
                            kamera.current?.click()
                          }}
                        >
                          <Camera />
                          {anzahl > 0 ? t('verkauf.vorOrt.nochEins') : t('verkauf.vorOrt.foto')}
                        </Button>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
            <input
              ref={kamera}
              type="file"
              // Ohne «capture»: das Handy bietet Kamera, Fotomediathek und Dateien an (Rechnung als PDF).
              accept="image/*,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => void gewaehlt(e.target.files)}
            />
          </div>
        )}
      </KarteInhalt>
      <VorOrtFotoOhne
        foto={ohne}
        sprache={sprache}
        onSchliessen={() => {
          setOhne(null)
        }}
        onGrund={(g) => {
          if (ohne) onFotoOhne(ohne.schluessel, g)
          setOhne(null)
        }}
      />
    </Karte>
  )
}
