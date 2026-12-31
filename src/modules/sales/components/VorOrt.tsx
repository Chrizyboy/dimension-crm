import { ArrowLeft, CheckCheck, MapPin, Phone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Label } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { formatTelefon } from '@/lib/format'
import { cn } from '@/lib/utils'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import type { Json } from '@/types/datenbank'
import { useVerkaufAenderung } from '../hooks/useVerkauf'
import { useVorOrtEinstellung } from '../hooks/useVorOrt'
import { mapsLink } from '../lib/karte'
import { mitFeld, startBereiche, vorOrtPunkte, vorOrtStand, type VorOrtDaten } from '../lib/vorOrt'
import { aendereLead } from '../services/leads'
import type { Geschaeft } from '../types'
import { VorOrtTeil } from './VorOrtTeil'

interface Props {
  g: Geschaeft
  verkaufschanceId: string
  wert: VorOrtDaten | null
  ordner: readonly (string | null)[]
  onZurueck: () => void
  /** Nur im Stand «Termin»: nach dem Abschluss geht der Lead an die Offerte. */
  onAbschliessen?: (() => void) | undefined
}

/** Nach so vielen Millisekunden ohne Eingabe speichert der Termin von selbst. */
const AUTOSPEICHERN_MS = 1500

/**
 * Vor-Ort-Modus fürs Tablet (Chris 31.12.2026): eine Seite für den ganzen Kundentermin. Oben Kunde, Adresse und
 * Stand, dann die Bereiche zum Antippen und je Bereich die Checkliste mit Pflichtfotos. Speichert von selbst;
 * «Besichtigung abschliessen» geht nur mit vollständiger Checkliste oder mit Grund.
 */
export default function VorOrt({ g, verkaufschanceId, wert, ordner, onZurueck, onAbschliessen }: Props) {
  const { t, i18n } = useTranslation()
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  const einstellung = useVorOrtEinstellung()
  const [daten, setDaten] = useState<VorOrtDaten>(wert ?? {})
  const [geaendert, setGeaendert] = useState(false)
  const [grundOffen, setGrundOffen] = useState(false)
  const [grund, setGrund] = useState('')
  const bereiche = startBereiche(daten, g.interesse, einstellung)
  const punkte = vorOrtPunkte(daten, bereiche, ordner, einstellung)
  const stand = vorOrtStand(punkte)
  const speichern = useVerkaufAenderung((neu: VorOrtDaten) =>
    aendereLead(verkaufschanceId, { besichtigung: neu as unknown as Json }),
  )

  async function sichern(zusatz: Partial<VorOrtDaten> = {}): Promise<boolean> {
    // Wer vor Ort speichert, war heute da: Datum setzen, damit es nicht vergessen geht.
    const d = daten
    const neu = { ...d, ...zusatz, ...(d.datum ? {} : { datum: new Date().toISOString().slice(0, 10) }) }
    try {
      await speichern.mutateAsync(neu)
      setGeaendert(false)
      return true
    } catch (f) {
      meldeFehler(f, 'vor-ort')
      melde('kritisch', { de: 'Nicht gespeichert', fr: 'Non enregistré' })
      return false
    }
  }
  useEffect(() => {
    if (!geaendert) return
    const zeit = window.setTimeout(() => void sichern(), AUTOSPEICHERN_MS)
    return () => {
      window.clearTimeout(zeit)
    }
    // Der Zeitgeber startet bei jeder Eingabe neu und speichert dann die Daten dieser Darstellung.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daten, geaendert])

  const aendere = (neu: VorOrtDaten) => {
    setDaten(neu)
    setGeaendert(true)
  }
  // Ein Feld oder Foto, das in zwei Bereichen vorkommt (Dachfläche bei Solar und Dach), steht nur einmal.
  const gezeigt = new Set<string>()
  const teile = [einstellung.allgemein, ...einstellung.bereiche.filter((b) => bereiche.includes(b.schluessel))].map(
    (teil) => {
      const vorher = new Set(gezeigt)
      for (const f of teil.felder) gezeigt.add(`f:${f.schluessel}`)
      for (const f of teil.fotos) gezeigt.add(`b:${f.schluessel}`)
      return { teil, vorher }
    },
  )

  async function abschliessen(mitGrund?: string) {
    const ok = await sichern(mitGrund ? { grund: mitGrund } : {})
    if (!ok) return
    melde('ok', { de: 'Besichtigung abgeschlossen', fr: 'Visite terminée' })
    setGrundOffen(false)
    if (onAbschliessen) onAbschliessen()
    else onZurueck()
  }

  const adresse = [g.strasse, [g.plz, g.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const fertig = stand.erledigt === stand.total

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 pb-28">
      <header className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            if (geaendert) void sichern()
            onZurueck()
          }}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center gap-1 self-start rounded text-sm outline-none focus-visible:ring-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('verkauf.vorOrt.zurAkte')}
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-muted-foreground text-xs font-bold tracking-[0.07em] uppercase">
              {t('verkauf.vorOrt.titel')}
            </p>
            <h1 className="text-2xl font-semibold text-balance">{g.name}</h1>
            {adresse && <p className="text-muted-foreground text-sm">{adresse}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {adresse && (
              <a
                href={mapsLink(g)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                <MapPin />
                {t('verkauf.vorOrt.karte')}
              </a>
            )}
            {g.telefon && (
              <a
                href={`tel:${g.telefon.replace(/[^\d+]/g, '')}`}
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                <Phone />
                {formatTelefon(g.telefon)}
              </a>
            )}
          </div>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t('verkauf.vorOrt.bereiche')}</legend>
          <div className="flex flex-wrap gap-2">
            {einstellung.bereiche.map((b) => {
              const an = bereiche.includes(b.schluessel)
              return (
                <button
                  key={b.schluessel}
                  type="button"
                  aria-pressed={an}
                  onClick={() => {
                    const neu = an ? bereiche.filter((x) => x !== b.schluessel) : [...bereiche, b.schluessel]
                    aendere({ ...daten, bereiche: neu })
                  }}
                  className={cn(
                    'focus-visible:ring-ring min-h-12 rounded-full border px-5 text-base outline-none focus-visible:ring-2',
                    an
                      ? 'border-transparent bg-[image:var(--akzent-verlauf)] font-semibold text-[#120a00]'
                      : 'border-[var(--glas-rand)] bg-[var(--glas-feld)] hover:bg-[var(--glas-wahl)]',
                  )}
                >
                  {b.text[sprache]}
                </button>
              )
            })}
          </div>
        </fieldset>
      </header>

      {teile.map(({ teil, vorher }) => (
        <VorOrtTeil
          key={teil.schluessel}
          teil={teil}
          daten={daten}
          ordner={ordner}
          schonGezeigt={vorher}
          verkaufschanceId={verkaufschanceId}
          sprache={sprache}
          onFeld={(s, w) => {
            aendere(mitFeld(daten, s, w))
          }}
        />
      ))}

      <div className="glas bg-surface fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-4xl items-center gap-3 rounded-2xl px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">
            {t('verkauf.vorOrt.stand', { erledigt: stand.erledigt, total: stand.total })}
          </p>
          <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden="true">
            <div
              className="bg-ok h-full rounded-full"
              style={{ width: `${String(stand.total ? (stand.erledigt / stand.total) * 100 : 0)}%` }}
            />
          </div>
          <p className="text-muted-foreground text-xs" aria-live="polite">
            {speichern.isPending
              ? t('verkauf.vorOrt.speichert')
              : geaendert
                ? t('verkauf.vorOrt.ungespeichert')
                : t('verkauf.vorOrt.gespeichert')}
          </p>
        </div>
        <Button
          size="lg"
          disabled={speichern.isPending}
          onClick={() => {
            if (fertig) void abschliessen()
            else setGrundOffen(true)
          }}
        >
          <CheckCheck />
          {t('verkauf.vorOrt.abschliessen')}
        </Button>
      </div>

      <Dialog open={grundOffen} onOpenChange={setGrundOffen}>
        <DialogInhalt
          titel={t('verkauf.vorOrt.unvollstaendig')}
          beschreibung={t('verkauf.vorOrt.unvollstaendigText', { anzahl: stand.total - stand.erledigt })}
          fuss={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setGrundOffen(false)
                }}
              >
                {t('verkauf.vorOrt.weiter')}
              </Button>
              <Button disabled={!grund.trim() || speichern.isPending} onClick={() => void abschliessen(grund.trim())}>
                {t('verkauf.vorOrt.trotzdem')}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vor-ort-grund">{t('verkauf.vorOrt.grund')}</Label>
            <Textarea
              id="vor-ort-grund"
              rows={3}
              value={grund}
              onChange={(e) => {
                setGrund(e.target.value)
              }}
            />
          </div>
        </DialogInhalt>
      </Dialog>
    </div>
  )
}
