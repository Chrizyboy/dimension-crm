import { Save } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KiNotiz } from '@/components/shared/ki/KiNotiz'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input, Textarea } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { cn } from '@/lib/utils'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAussendienst, useVerkaufAenderung, useVerkaufEinstellung } from '../hooks/useVerkauf'
import { inMonaten, naechsterArbeitstag } from '../lib/arbeitszeit'
import { VERKAUF_STANDARD } from '../lib/einstellung'
import { fachFehlerSchluessel } from '@/services/fachfehler'
import { heuteIso } from '../lib/geschaeft'
import { erfasseKontakt } from '../services/geschaefte'
import type { Geschaeft, StandAngaben } from '../types'

const ARTEN = ['anruf', 'mail', 'sms', 'besuch', 'notiz'] as const
/** Ergebnisse, die den Lead weiterführen (V152); die Liste selbst kommt aus der Datenbank. */
const MIT_DATUM = new Set(['rueckruf', 'meldet_sich', 'nicht_erreicht', 'combox'])
/** Nicht erreicht: Rückruf am nächsten Arbeitstag, auf Wunsch SMS-Entwurf (wartet im Ausgangskorb). */
const NICHT_ERREICHT = new Set(['nicht_erreicht', 'combox'])
/** Schliesst den Lead ab: Grund ist Pflicht, auf Wunsch Wiedervorlage. */
const MIT_GRUND = new Set(['kein_interesse', 'ungueltig'])

/**
 * Kontakt mit einem Lead erfassen (V152): Art, Ergebnis und Notiz. Das Ergebnis führt den Lead nach:
 * Termin → «Termin vereinbart», Rückruf mit Datum → «später kontaktieren», nicht erreicht → Rückruf am nächsten
 * Arbeitstag (mit SMS-Entwurf), will zuerst Preis → Offerte bei Andy ohne Besuch, kein Interesse/ungültig → Grund
 * und auf Wunsch Wiedervorlage (Standard 12 Monate). Die Regeln stehen in lead_kontakt_erfassen.
 */
export default function KontaktErfassenDialog({
  geschaeft,
  start,
  onSchliessen,
}: {
  geschaeft: Geschaeft
  /** Vorgewähltes Ergebnis (aus «Zu tun»). */
  start?: string
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const arten = useAuswahl('aktivitaet')
  const ergebnisse = useAuswahl('kontaktergebnis')
  const personen = useAussendienst()
  const ich = useAnmeldung((z) => z.ich?.id ?? '')
  const [art, setArt] = useState<string>('anruf')
  const einstellung = useVerkaufEinstellung().data ?? VERKAUF_STANDARD
  const [ergebnis, setErgebnisRoh] = useState<string>(start ?? '')
  const [text, setText] = useState('')
  const [datum, setDatum] = useState(
    start && NICHT_ERREICHT.has(start) ? naechsterArbeitstag(heuteIso(), einstellung) : heuteIso(),
  )
  const [sms, setSms] = useState(Boolean(geschaeft.telefon))
  const [wiedervorlage, setWiedervorlage] = useState(true)
  /** Beim Wechsel auf «nicht erreicht» gleich den nächsten Arbeitstag vorschlagen. */
  const setErgebnis = (e: string) => {
    setErgebnisRoh(e)
    if (NICHT_ERREICHT.has(e)) setDatum(naechsterArbeitstag(heuteIso(), einstellung))
  }
  const [zeit, setZeit] = useState('09:00')
  const [dauer, setDauer] = useState('60')
  const [person, setPerson] = useState(
    geschaeft.terminPersonId ?? (personen.data?.some((p) => p.id === ich) ? ich : ''),
  )
  const [grund, setGrund] = useState('')
  const [fehler, setFehler] = useState<string | null>(null)
  const speichern = useVerkaufAenderung(erfasseKontakt)
  const mitErgebnis = art !== 'notiz'
  // Prüfung 1.1.2027: ein schneller Doppelklick speicherte zweimal, weil «laedt» erst nach dem Neuzeichnen greift.
  const laeuft = useRef(false)

  async function absenden() {
    if (laeuft.current) return
    setFehler(null)
    // Prüfung 1.1.2027: ein leerer Eintrag zählte als erster Kontakt, ein vergangenes Datum ging still verloren,
    // ein leeres Termin-Datum warf «Invalid time value».
    if ((!mitErgebnis || !ergebnis) && !text.trim()) {
      setFehler(t('fachfehler.kontakt_leer'))
      return
    }
    // Beim Termin sind Datum und Zeit Pflicht; sonst heisst leer oder heute «kein Wiedervorlage-Datum» wie bisher.
    if (mitErgebnis && ergebnis === 'termin' && (!datum || !zeit)) {
      setFehler(t('fachfehler.stand_termin_fehlt'))
      return
    }
    if (mitErgebnis && (ergebnis === 'termin' || MIT_DATUM.has(ergebnis)) && datum && datum < heuteIso()) {
      setFehler(t('fachfehler.stand_datum_vergangen'))
      return
    }
    const angaben: StandAngaben = {}
    if (ergebnis === 'termin') {
      angaben.termin_am = new Date(`${datum}T${zeit}`).toISOString()
      angaben.dauer_min = Number(dauer)
      angaben.person_id = person
    }
    if (MIT_DATUM.has(ergebnis) && datum > heuteIso()) {
      angaben.datum = datum
      angaben.grund = t(
        NICHT_ERREICHT.has(ergebnis) ? 'verkauf.kontakt.grundNichtErreicht' : 'verkauf.kontakt.grundRueckruf',
      )
    }
    if (NICHT_ERREICHT.has(ergebnis)) angaben.sms = sms
    if (MIT_GRUND.has(ergebnis)) {
      angaben.grund = grund
      if (wiedervorlage) angaben.wiedervorlage_am = inMonaten(heuteIso(), einstellung.verlust_wiedervorlage_monate)
    }
    laeuft.current = true
    try {
      await speichern.mutateAsync({
        verkaufschanceId: geschaeft.verkaufschanceId ?? '',
        art,
        richtung: art === 'notiz' ? null : 'aus',
        ergebnis: mitErgebnis && ergebnis ? ergebnis : null,
        text,
        angaben,
      })
      melde('ok', { de: 'Kontakt erfasst', fr: 'Contact enregistré' })
      onSchliessen()
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (s) setFehler(t(s))
      else {
        meldeFehler(f, 'kontakt')
        setFehler(t('fachfehler.allgemein'))
      }
    } finally {
      laeuft.current = false
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(offen) => {
        if (!offen) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('verkauf.akte.kontaktErfassen')}
        beschreibung={geschaeft.name}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button laedt={speichern.isPending} onClick={() => void absenden()}>
              <Save />
              {t('allgemein.speichern')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label={t('aktivitaet.art')} className="flex flex-wrap gap-1.5">
            {ARTEN.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={art === a}
                onClick={() => {
                  setArt(a)
                }}
                className={cn(
                  'focus-visible:ring-ring h-7 rounded-full border px-3 text-xs font-medium outline-none focus-visible:ring-2',
                  art === a ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted',
                )}
              >
                {arten.text(a)}
              </button>
            ))}
          </div>
          {mitErgebnis && (
            <div
              role="radiogroup"
              aria-label={t('aktivitaet.ergebnis')}
              className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
            >
              {ergebnisse.werte.map((e) => (
                <button
                  key={e.schluessel}
                  type="button"
                  role="radio"
                  aria-checked={ergebnis === e.schluessel}
                  onClick={() => {
                    setErgebnis(ergebnis === e.schluessel ? '' : e.schluessel)
                  }}
                  className={cn(
                    'focus-visible:ring-ring h-8 rounded-md border px-2 text-xs font-medium outline-none focus-visible:ring-2',
                    ergebnis === e.schluessel ? 'border-accent bg-accent-soft text-accent-ink' : 'hover:bg-muted',
                  )}
                >
                  {ergebnisse.text(e.schluessel)}
                </button>
              ))}
            </div>
          )}
          {(ergebnis === 'termin' || MIT_DATUM.has(ergebnis)) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Feld
                id="kontakt-datum"
                label={t(ergebnis === 'termin' ? 'verkauf.wechsel.terminAm' : 'verkauf.kontakt.wann')}
                pflicht={ergebnis === 'termin'}
              >
                <Input
                  id="kontakt-datum"
                  type="date"
                  min={heuteIso()}
                  value={datum}
                  onChange={(e) => {
                    setDatum(e.target.value)
                  }}
                />
              </Feld>
              {ergebnis === 'termin' && (
                <Feld id="kontakt-zeit" label={t('verkauf.wechsel.zeit')} pflicht>
                  <Input
                    id="kontakt-zeit"
                    type="time"
                    step={900}
                    value={zeit}
                    onChange={(e) => {
                      setZeit(e.target.value)
                    }}
                  />
                </Feld>
              )}
              {ergebnis === 'termin' && (
                <Feld id="kontakt-person" label={t('verkauf.terminBei')} pflicht>
                  <Auswahl
                    id="kontakt-person"
                    value={person}
                    platzhalter={t('verkauf.personWaehlen')}
                    onValueChange={setPerson}
                    optionen={(personen.data ?? []).map((p) => ({ wert: p.id, text: p.name }))}
                  />
                </Feld>
              )}
              {ergebnis === 'termin' && (
                <Feld id="kontakt-dauer" label={t('verkauf.wechsel.dauer')}>
                  <Auswahl
                    id="kontakt-dauer"
                    value={dauer}
                    onValueChange={setDauer}
                    optionen={['30', '45', '60', '90', '120'].map((m) => ({ wert: m, text: `${m} Min` }))}
                  />
                </Feld>
              )}
            </div>
          )}
          {NICHT_ERREICHT.has(ergebnis) && geschaeft.telefon && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={sms}
                onCheckedChange={(c) => {
                  setSms(c === true)
                }}
              />
              {t('verkauf.kontakt.smsEntwurf')}
            </label>
          )}
          {ergebnis === 'will_preis' && (
            <p className="bg-info-soft text-info rounded-md px-3 py-2 text-sm">
              {t('verkauf.kontakt.willPreisHinweis')}
            </p>
          )}
          {MIT_GRUND.has(ergebnis) && (
            <>
              <Feld id="kontakt-grund" label={t('verkauf.wechsel.grund')} pflicht>
                <Input
                  id="kontakt-grund"
                  value={grund}
                  onChange={(e) => {
                    setGrund(e.target.value)
                  }}
                />
              </Feld>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={wiedervorlage}
                  onCheckedChange={(c) => {
                    setWiedervorlage(c === true)
                  }}
                />
                {t('verkauf.kontakt.wiedervorlage', { count: einstellung.verlust_wiedervorlage_monate })}
              </label>
            </>
          )}
          <Feld id="kontakt-text" label={t('aktivitaet.text')}>
            <Textarea
              id="kontakt-text"
              rows={3}
              autoFocus
              value={text}
              onChange={(e) => {
                setText(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void absenden()
              }}
            />
          </Feld>
          <KiNotiz
            text={text}
            bezug={
              geschaeft.verkaufschanceId
                ? { tabelle: 'verkaufschancen', id: geschaeft.verkaufschanceId }
                : { tabelle: 'kontakte', id: geschaeft.kontaktId }
            }
            onText={setText}
            onErgebnis={(e) => {
              if ((ARTEN as readonly string[]).includes(e.art)) setArt(e.art)
              if (e.ergebnis && ergebnisse.werte.some((x) => x.schluessel === e.ergebnis)) setErgebnis(e.ergebnis)
              setText(e.text)
            }}
          />
          {fehler && (
            <p role="alert" className="text-bad text-sm">
              {fehler}
            </p>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
