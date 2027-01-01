import { ArrowLeft, CheckCheck, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Skelett } from '@/components/ui/diverses'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatTelefon } from '@/lib/format'
import { cn } from '@/lib/utils'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { useAnmeldung } from '@/stores/anmeldung'
import { useVorOrtEinstellung } from '../hooks/useVorOrt'
import { useVorOrtGeraet } from '../hooks/useVorOrtGeraet'
import { mapsLink } from '../lib/karte'
import {
  mitFeld,
  sichtbareTeile,
  startBereiche,
  vorOrtPunkte,
  vorOrtStand,
  type VorOrtDaten,
  type VorOrtErgebnis,
} from '../lib/vorOrt'
import { tagIn } from '../lib/vorOrtAbgleich'
import { vorOrtAufgabe } from '../services/vorOrt'
import type { Geschaeft } from '../types'
import { VorOrtAbschluss } from './VorOrtAbschluss'
import { VorOrtFotoUebersicht } from './VorOrtFotoUebersicht'
import { VorOrtNetzLeiste } from './VorOrtNetzLeiste'
import { VorOrtTeil } from './VorOrtTeil'

interface Props {
  g: Geschaeft
  verkaufschanceId: string
  wert: VorOrtDaten | null
  ordner: readonly (string | null)[]
  onZurueck: () => void
  /** Nach dem Abschluss: die Akte entscheidet, ob der Stand wechselt (offertbereit → Offerte, kein Interesse). */
  onErgebnis: (ergebnis: VorOrtErgebnis) => void
}

/** Tage bis zur Aufgabe, wenn kein Datum für den nächsten Schritt erfasst ist. */
const AUFGABE_IN_TAGEN = 2

/**
 * Vor-Ort-Modus fürs Tablet (Chris 31.12.2026, Pflichtpunkte nach der Prüfung durch ChatGPT): eine Seite für den
 * ganzen Kundentermin. Oben Kunde und Bereiche, dann die Checkliste, die mitdenkt (nur was zutrifft), mit Fotos.
 * Alles liegt sofort im Gerät und geht ohne Zutun in die Datenbank, auch nach einem Funkloch. Abschluss mit
 * Ergebnis: nur «offertbereit» geht an die Offerte, sonst entsteht eine Aufgabe mit dem, was fehlt.
 */
export default function VorOrt({ g, verkaufschanceId, wert, ordner, onZurueck, onErgebnis }: Props) {
  const { t, i18n } = useTranslation()
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  const ich = useAnmeldung((z) => z.ich)
  const einstellung = useVorOrtEinstellung()
  const geraet = useVorOrtGeraet(verkaufschanceId, wert)
  const [abschluss, setAbschluss] = useState(false)
  const [schliesst, setSchliesst] = useState(false)
  const daten = geraet.daten
  const alleOrdner = [...ordner, ...geraet.wartendeOrdner]
  const bereiche = startBereiche(daten, g.interesse, einstellung)
  const punkte = vorOrtPunkte(daten, bereiche, alleOrdner, einstellung)
  const stand = vorOrtStand(punkte)

  // Ein Feld oder Foto, das in zwei Teilen vorkommt (Dachfläche bei Solar und Dach), steht nur einmal.
  const gezeigt = new Set<string>()
  const teile = sichtbareTeile(daten, bereiche, einstellung).map((teil) => {
    const vorher = new Set(gezeigt)
    for (const f of teil.felder) gezeigt.add(`f:${f.schluessel}`)
    for (const f of teil.fotos) gezeigt.add(`b:${f.schluessel}`)
    return { teil, vorher }
  })

  async function abschliessen(ergebnis: VorOrtErgebnis, text: string) {
    setSchliesst(true)
    try {
      const heute = new Date().toISOString().slice(0, 10)
      await geraet.aendern({
        ...daten,
        ergebnis,
        offen: text,
        abgeschlossenAm: new Date().toISOString(),
        ...(ich?.id ? { von: ich.id } : {}),
        ...(daten.datum ? {} : { datum: heute }),
      })
      await geraet.jetztSenden()
      const person = g.terminPersonId ?? g.personId ?? ich?.id ?? null
      if (ergebnis !== 'offertbereit' && ergebnis !== 'kein_interesse' && person) {
        if (navigator.onLine) {
          const datum = daten.werte?.naechster_schritt_am
          const faellig = datum || tagIn(AUFGABE_IN_TAGEN)
          await vorOrtAufgabe({
            verkaufschanceId,
            personId: person,
            titel: t(`verkauf.vorOrt.aufgabe_${ergebnis}`, { name: g.name }),
            text,
            faelligAm: faellig,
          })
        } else {
          melde('warnung', {
            de: 'Ohne Netz: Aufgabe bitte später erfassen',
            fr: 'Sans réseau : créer la tâche plus tard',
          })
        }
      }
      melde('ok', { de: 'Besichtigung abgeschlossen', fr: 'Visite terminée' })
      setAbschluss(false)
      onErgebnis(ergebnis)
    } catch (f) {
      meldeFehler(f, 'vor-ort-abschluss')
      melde('kritisch', { de: 'Abschluss nicht gespeichert', fr: 'Clôture non enregistrée' })
    } finally {
      setSchliesst(false)
    }
  }

  if (!geraet.bereit) return <Skelett className="h-[32rem]" />
  const adresse = [g.strasse, [g.plz, g.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const aendere = (neu: VorOrtDaten) => {
    void geraet.aendern(neu)
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 pb-32">
      <header className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onZurueck}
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

      <VorOrtFotoUebersicht teile={teile.map((x) => x.teil)} punkte={punkte} sprache={sprache} />

      {teile.map(({ teil, vorher }) => (
        <VorOrtTeil
          key={teil.schluessel}
          teil={teil}
          daten={daten}
          bereiche={bereiche}
          ordner={alleOrdner}
          schonGezeigt={vorher}
          sprache={sprache}
          onFeld={(s, w) => {
            aendere(mitFeld(daten, s, w))
          }}
          onFoto={geraet.fotoHinzu}
          onFotoOhne={(foto, grund) => {
            const ohne = Object.fromEntries(Object.entries(daten.fotoOhne ?? {}).filter(([k]) => k !== foto))
            aendere({ ...daten, fotoOhne: grund ? { ...ohne, [foto]: grund } : ohne })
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
          <VorOrtNetzLeiste
            netz={geraet.netz}
            wartend={geraet.wartend}
            fehler={geraet.fehler}
            sendet={geraet.sendet}
            onNochmals={() => void geraet.jetztSenden()}
          />
        </div>
        <Button
          size="lg"
          onClick={() => {
            setAbschluss(true)
          }}
        >
          <CheckCheck />
          {t('verkauf.vorOrt.abschliessen')}
        </Button>
      </div>

      {abschluss && (
        <VorOrtAbschluss
          offen
          fehlen={stand.total - stand.erledigt}
          laedt={schliesst}
          onSchliessen={() => {
            setAbschluss(false)
          }}
          onAbschliessen={(e, text) => void abschliessen(e, text)}
        />
      )}
    </div>
  )
}
