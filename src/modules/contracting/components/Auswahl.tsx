import { Building2, Check, Eye, X } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Karte } from '@/components/ui/karte'
import { Kbd } from '@/components/ui/diverses'
import { useTaste } from '@/hooks/useTaste'
import { cn } from '@/lib/utils'
import { useAktion } from '../hooks/useAktion'
import { useDarfUebernehmen, useGrossprojekte, useRegeln, useSucheStand } from '../hooks/useGrossprojekte'
import { useAnmeldung } from '@/stores/anmeldung'
import { name, zahl } from '../lib/anzeige'
import { auftragPv, fehlt, magnetGruende, magnetMax, summe } from '../lib/magnet'
import { inArbeit, kwpVon } from '../lib/pipeline'
import { entscheiden, rechercheUebernehmen } from '../services/grossprojekte'
import type { Grossprojekt } from '../types'
import { EntscheidDialog } from './EntscheidDialog'
import { PunkteMarke } from './PunkteMarke'
import { EignungMarken } from './Verkaufsblatt'

/** Montag dieser Woche als JJJJ-MM-TT (Entscheide «diese Woche»). */
function montag(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.toLocaleDateString('sv-SE')
}

/**
 * Eine Karte der Wochenliste (PV-Magnet, Entscheid 0082): oben der mögliche Auftrag (CHF und kWp), dann in Worten,
 * warum er sich lohnt, wer entscheidet und wen man anruft. Fehlt Eigentümer oder Person, steht es rot da.
 */
function AuswahlKarte({
  g,
  aktiv,
  darf,
  darfNein,
  onWahl,
  onOeffnen,
}: {
  g: Grossprojekt
  aktiv: boolean
  darf: boolean
  /** Später und Nein: wer übernehmen darf oder verantwortlich ist (wie `grossprojekt_entscheiden`). */
  darfNein: boolean
  onWahl: (art: 'ja' | 'beobachten' | 'verwerfen') => void
  onOeffnen: () => void
}) {
  const { t } = useTranslation()
  const r = g.recherche
  const eigentuemer = g.bauherr ?? r?.eigentuemer?.name
  const person = g.ansprechperson ?? r?.ansprechpersonen?.[0]
  const regeln = useRegeln().data
  const inv = auftragPv(g)
  const kwp = g.schaetzung.kwp ?? 0
  // Anlage auf den Verbrauch (wie in der Akte); das Dach allein wäre zu gross versprochen.
  const anlage = g.eignung.kwp_empfohlen
  const gruende = magnetGruende(g, 3, magnetMax(regeln))
  const luecken = fehlt(g)
  // Warum dieses Gebäude: aus dem Verkaufsblatt der Recherche, sonst die Zusammenfassung.
  const warum = r?.verkauf?.warum ?? r?.zusammenfassung
  return (
    <Karte
      className={cn('grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto]', aktiv && 'ring-accent ring-2')}
      aria-current={aktiv ? 'true' : undefined}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {inv > 0 && (
            <span className="zahlen text-lg font-semibold">
              {t('grossprojekte.auswahl.auftrag', { chf: zahl(inv / 100) })}
            </span>
          )}
          {kwp > 0 && (
            <span className="zahlen text-muted-foreground text-sm">
              {anlage && anlage < kwp
                ? t('grossprojekte.auswahl.kwpAnlage', { kwp: zahl(anlage), dach: zahl(kwp) })
                : t('grossprojekte.auswahl.kwpDach', { kwp: zahl(kwp) })}
            </span>
          )}
          <PunkteMarke g={g} t={t} />
          <EignungMarken g={g} />
        </div>
        <button
          type="button"
          onClick={onOeffnen}
          className="focus-visible:ring-ring rounded text-left font-semibold outline-none hover:underline focus-visible:ring-2"
        >
          {name(g)}
        </button>
        <p className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
          {[
            [g.strasse, g.plz, g.gemeinde].filter(Boolean).join(' '),
            g.dachflaeche_m2 ? `${zahl(g.dachflaeche_m2)} m²` : null,
            g.eignung.ersparnis_chf
              ? t('grossprojekte.eignung.kunde_spart', { chf: zahl(g.eignung.ersparnis_chf) })
              : null,
            // Viel Verbrauch ist Pflicht: immer zeigen, ob er gemessen (Rechnung) oder nur geschätzt ist.
            g.eignung.verbrauch_kwh
              ? t(
                  g.eignung.verbrauch_quelle === 'rechnung'
                    ? 'grossprojekte.auswahl.verbrauchRechnung'
                    : 'grossprojekte.auswahl.verbrauchGeschaetzt',
                  { kwh: zahl(g.eignung.verbrauch_kwh) },
                )
              : null,
            t(`grossprojekte.quelle.${g.quelle}`, { defaultValue: g.quelle }),
          ]
            .filter(Boolean)
            .map((x) => (
              <span key={x}>{x}</span>
            ))}
        </p>
        {gruende.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t('grossprojekte.auswahl.warum')}>
            {gruende.map((x) => (
              <li key={x.was}>
                <Badge ton="ok">{t(`grossprojekte.grund.${x.was}`, { wert: grundWert(x.was, x.wert, t) })}</Badge>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm">
          <b>{t('grossprojekte.auswahl.entscheidet')}:</b>{' '}
          {eigentuemer ?? <span className="text-bad">{t('grossprojekte.auswahl.unbekannt')}</span>}
          {r?.eigentuemer?.sicherheit && !g.bauherr
            ? ` (${t(`grossprojekte.recherche.sicherheit.${r.eigentuemer.sicherheit}`)})`
            : ''}
          {' · '}
          <b>{t('grossprojekte.auswahl.anrufen')}:</b>{' '}
          {person ? (
            [person.name, person.funktion, person.telefon].filter(Boolean).join(', ')
          ) : (
            <span className="text-bad">{t('grossprojekte.auswahl.unbekannt')}</span>
          )}
        </p>
        {luecken.length > 0 && (
          <p className="text-muted-foreground text-xs">{t('grossprojekte.auswahl.rechercheLaeuft')}</p>
        )}
        {warum && <p className="text-muted-foreground line-clamp-2 text-sm">{warum}</p>}
      </div>
      <div className="flex flex-row flex-wrap items-start gap-2 sm:flex-col">
        {darf && (
          <Button
            onClick={() => {
              onWahl('ja')
            }}
          >
            <Check />
            {t('grossprojekte.auswahl.ja')}
          </Button>
        )}
        {darfNein && (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                onWahl('beobachten')
              }}
            >
              <Eye />
              {t('grossprojekte.auswahl.spaeter')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                onWahl('verwerfen')
              }}
            >
              <X />
              {t('grossprojekte.auswahl.nein')}
            </Button>
          </>
        )}
      </div>
    </Karte>
  )
}

/** Der Wert eines Grundes in Worten («820», «Kühlhaus», «Firma», «Neubau gemeldet», «18»). */
function grundWert(was: string, wert: string | number | null, t: TFunction): string {
  switch (was) {
    case 'groesse':
      return zahl(Number(wert ?? 0))
    case 'eigenverbrauch':
      return t(`grossprojekte.nutzung.${String(wert)}`)
    case 'entscheid':
      return t(`grossprojekte.bauherrArt.${String(wert ?? 'unbekannt')}`)
    case 'anlass':
      return t(`grossprojekte.anlass.${String(wert)}`)
    default:
      return String(wert ?? '')
  }
}

/**
 * «Diese Woche»: die besten offenen Treffer als Karten mit allem, was für den Entscheid nötig ist. Mit den Tasten
 * J (übernehmen), B (später), N (nein mit Grund) und Pfeil ab/auf geht es in Sekunden. Übernehmen nimmt das Projekt
 * in Arbeit, ohne Lead: das Tagesgeschäft sieht es erst nach «An Verkauf übergeben» (Entscheid 0082).
 */
export function Auswahl({ onOeffnen }: { onOeffnen: (id: string) => void }) {
  const { t } = useTranslation()
  const daten = useGrossprojekte()
  const stand = useSucheStand().data
  const { aus } = useAktion()
  const [index, setIndex] = useState(0)
  const [frage, setFrage] = useState<{ id: string; art: 'verwerfen' | 'beobachten' } | null>(null)
  const darf = useDarfUebernehmen()
  const ich = useAnmeldung((z) => z.ich?.id)
  const darfNein = (g: Grossprojekt | undefined) => darf || (!!g?.verantwortlich_id && g.verantwortlich_id === ich)
  const offen = (daten.data ?? []).filter((g) => g.stand === 'pruefen' && !g.ausschluss)
  const seit = montag()
  const woche = (daten.data ?? []).filter((g) => g.entschieden_am && g.entschieden_am.slice(0, 10) >= seit)
  const aktiv = offen[Math.min(index, offen.length - 1)]
  const arbeit = (daten.data ?? []).filter(inArbeit)
  const inSumme = summe(arbeit, kwpVon)

  function wahl(g: Grossprojekt | undefined, art: 'ja' | 'beobachten' | 'verwerfen') {
    if (!g) return
    if (art === 'ja') {
      // Ja auf der Karte heisst auch: der gezeigte Eigentümer und die Ansprechperson stimmen (wie «Übernehmen»).
      const r = g.recherche
      const vorschlag = !g.bauherr && r?.eigentuemer?.name
      if (darf)
        void aus(
          async () => {
            if (vorschlag)
              await rechercheUebernehmen(g.id, {
                bauherr: r.eigentuemer?.name ?? null,
                bauherr_art: r.eigentuemer?.art ?? null,
                ansprechperson: g.ansprechperson ?? r.ansprechpersonen?.[0] ?? null,
              })
            await entscheiden(g.id, 'bewilligen')
          },
          { de: 'Übernommen: in Arbeit', fr: 'Repris : en cours' },
        )
      return
    }
    setFrage({ id: g.id, art })
  }
  const tasten = !frage && offen.length > 0
  useTaste(
    'j',
    () => {
      wahl(aktiv, 'ja')
    },
    tasten && darf,
    t('grossprojekte.auswahl.tasteJa'),
  )
  useTaste(
    'b',
    () => {
      wahl(aktiv, 'beobachten')
    },
    tasten && darfNein(aktiv),
    t('grossprojekte.auswahl.tasteB'),
  )
  useTaste(
    'n',
    () => {
      wahl(aktiv, 'verwerfen')
    },
    tasten && darfNein(aktiv),
    t('grossprojekte.auswahl.tasteN'),
  )
  useTaste(
    'arrowdown',
    () => {
      setIndex(Math.min(index + 1, offen.length - 1))
    },
    tasten,
  )
  useTaste(
    'arrowup',
    () => {
      setIndex(Math.max(index - 1, 0))
    },
    tasten,
  )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-3">
        {darf || darfNein(aktiv) ? (
          <p className="text-muted-foreground hidden text-xs sm:block">
            {t('grossprojekte.auswahl.tasten')} {darf && <Kbd>J</Kbd>} <Kbd>B</Kbd> <Kbd>N</Kbd> <Kbd>↓</Kbd>
          </p>
        ) : (
          offen.length > 0 && <p className="text-muted-foreground text-xs">{t('grossprojekte.akte.bewilligtAndy')}</p>
        )}
        {/* Ein Ladefehler (z. B. Datenbank noch nicht aktualisiert) darf nie wie «Nichts zu prüfen» aussehen. */}
        {daten.error ? (
          <Fehlerzustand details={String(daten.error)} onNochmal={() => void daten.refetch()} />
        ) : offen.length === 0 && !daten.isPending ? (
          <Leerzustand
            icon={Building2}
            titel={t('grossprojekte.leer.pruefen')}
            text={t('grossprojekte.auswahl.leer')}
          />
        ) : (
          offen.map((g) => (
            <AuswahlKarte
              key={g.id}
              g={g}
              aktiv={g.id === aktiv?.id}
              darf={darf}
              darfNein={darfNein(g)}
              onWahl={(a) => {
                wahl(g, a)
              }}
              onOeffnen={() => {
                onOeffnen(g.id)
              }}
            />
          ))
        )}
      </div>
      <Karte className="flex flex-col gap-2 p-3 text-sm">
        <h2 className="text-sm font-semibold">{t('grossprojekte.auswahl.woche')}</h2>
        {(['bewilligt', 'beobachten', 'verworfen'] as const).map((s) => (
          <p key={s} className="flex justify-between">
            <span>{t(`grossprojekte.auswahl.anzahl.${s}`)}</span>
            <b className="zahlen">{woche.filter((g) => g.stand === s).length}</b>
          </p>
        ))}
        <p className="flex justify-between">
          <span>{t('grossprojekte.auswahl.anzahl.offen')}</span>
          <b className="zahlen">{offen.length}</b>
        </p>
        <h2 className="mt-2 border-t pt-2 text-sm font-semibold">{t('grossprojekte.auswahl.inArbeit')}</h2>
        <p className="zahlen">{t('grossprojekte.auswahl.inArbeitSumme', { n: arbeit.length, kwp: zahl(inSumme) })}</p>
        {stand && (
          <p className="text-muted-foreground text-xs">
            {t('grossprojekte.auswahl.vorrat', { n: stand.vorrat, woche: stand.diese_woche, max: stand.pro_woche })}
          </p>
        )}
      </Karte>
      {frage && (
        <EntscheidDialog
          id={frage.id}
          art={frage.art}
          onSchliessen={() => {
            setFrage(null)
          }}
        />
      )}
    </div>
  )
}
