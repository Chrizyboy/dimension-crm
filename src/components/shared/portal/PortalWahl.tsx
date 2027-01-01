import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/schalter'
import { formatChf, formatDatum } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import {
  geltendeRegeln,
  ladePortalWahl,
  portalWahlAus,
  portalWahlFreischalten,
  schliesstAus,
  setzePaar,
  vertragGeaendert,
  vertragGrund,
  vertragRegel,
  vertragStart,
  type PortalWahl as Wahl,
  type VertragEntwurf,
  type WahlRegeln,
} from '@/services/portalWahl'
import { VariantenZeile } from './PortalVarianten'
import { PortalWahlVertrag } from './PortalWahlVertrag'

/**
 * Auswahl im Kundenportal (Entscheid 0077): Der Kunde kann die optionalen Komponenten der Eturnity-Offerte selbst
 * dazu wählen. Hier kreuzt der Berater an, was zusammengehört, und schaltet die Auswahl frei. Ohne Freischalten
 * sieht der Kunde nur das Dokument. Der Aufrufer zeigt den Abschnitt nur, wenn das Portal an ist.
 */
export function PortalWahl({ offerteId }: { offerteId: string }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const schluessel = ['portal', 'wahl', offerteId]
  const wahl = useQuery({ queryKey: schluessel, queryFn: () => ladePortalWahl(offerteId) })
  // Was angekreuzt, aber noch nicht gespeichert ist. Ohne Änderung gilt der Stand aus der Datenbank.
  const [entwurf, setEntwurf] = useState<WahlRegeln | null>(null)
  const [vertragEntwurf, setVertragEntwurf] = useState<VertragEntwurf | null>(null)
  const [laeuft, setLaeuft] = useState(false)

  if (wahl.isError) {
    return (
      <p role="alert" className="text-bad text-sm">
        {t('fachfehler.allgemein')}
      </p>
    )
  }
  const stand = wahl.data
  if (!stand || stand.optionen.length === 0) return null
  const regeln: WahlRegeln = entwurf ?? geltendeRegeln(stand)
  // «Werkvertrag gleich unterschreiben»: nur wer es einstellen darf, schickt dazu etwas mit.
  const v = stand.vertrag
  const vertrag = v ? (vertragEntwurf ?? vertragStart(v)) : null
  const mitVertrag = !!v && !!vertrag && v.darf && v.unterschrift_an
  const vertragNeu = mitVertrag && vertragGeaendert(v, vertrag)
  const vertragFehlt = mitVertrag ? vertragGrund(v, vertrag) : null
  const geaendert = !!entwurf || vertragNeu

  /** Führt eine Aktion aus und zeigt Fehler der Datenbank in einfachen Worten. */
  async function aus(aktion: () => Promise<Wahl>, meldung: string) {
    setLaeuft(true)
    try {
      qc.setQueryData(schluessel, await aktion())
      setEntwurf(null)
      setVertragEntwurf(null)
      melde('ok', zweisprachig(meldung))
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'kundenportal')
      melde('kritisch', zweisprachig(s ?? 'fachfehler.allgemein'))
    } finally {
      setLaeuft(false)
    }
  }

  const setzeBraucht = (k: string, andere: string, an: boolean) => {
    const liste = (regeln.braucht[k] ?? []).filter((x) => x !== andere)
    setEntwurf({ ...regeln, braucht: { ...regeln.braucht, [k]: an ? [...liste, andere] : liste } })
  }
  const setzeEmpfohlen = (k: string, an: boolean) => {
    const liste = regeln.empfohlen.filter((x) => x !== k)
    setEntwurf({ ...regeln, empfohlen: an ? [...liste, k] : liste })
  }

  /** Zwei Varianten derselben Art zusammen zu erlauben, ist ein ausdrücklicher Entscheid: er wird mitgespeichert. */
  const setzeNichtMit = (a: string, b: string, an: boolean) => {
    const gleicheArt = schliesstAus(stand.gleiche_art ?? [], a, b)
    setEntwurf({
      ...regeln,
      nicht_mit: setzePaar(regeln.nicht_mit, a, b, an),
      zusammen: gleicheArt ? setzePaar(regeln.zusammen, a, b, !an) : regeln.zusammen,
    })
  }

  /** Was für eine Komponente schon gilt, als kurze Sätze unter ihrem Namen. */
  const kurz = (k: string) => {
    // In der Reihenfolge der Offerte, nicht in der des Ankreuzens.
    const nur = stand.optionen.filter((x) => (regeln.braucht[k] ?? []).includes(x.k)).map((x) => x.name)
    const nicht = stand.optionen.filter((x) => x.k !== k && schliesstAus(regeln.nicht_mit, k, x.k)).map((x) => x.name)
    const erlaubt = stand.optionen.filter((x) => x.k !== k && schliesstAus(regeln.zusammen, k, x.k)).map((x) => x.name)
    return [
      ...(nur.length ? [t('portalWahl.brauchtKurz', { liste: nur.join(t('portalWahl.oder')) })] : []),
      ...(nicht.length ? [t('portalWahl.nichtMitKurz', { liste: nicht.join(', ') })] : []),
      ...(erlaubt.length ? [t('portalWahl.zusammenKurz', { liste: erlaubt.join(', ') })] : []),
    ]
  }

  return (
    <section className="border-border flex flex-col gap-3 border-t pt-3 text-sm" aria-labelledby={`wahl-${offerteId}`}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={`wahl-${offerteId}`} className="font-medium">
          {t('portalWahl.titel')}
        </h3>
        {stand.aktiv ? (
          <Badge ton="ok" punkt>
            {t('portalWahl.an')}
          </Badge>
        ) : (
          <Badge ton="neutral">{t('portalWahl.aus')}</Badge>
        )}
      </div>
      <p className="text-muted-foreground">
        {t(mitVertrag && vertrag.aktiv ? 'portalWahl.textVertrag' : 'portalWahl.text')}
      </p>
      {/* Was der Kunde im Portal gewählt hat, steht hier bei der Offerte, nicht nur in einer Aufgabe. */}
      {stand.wunsch && (
        <div className="border-border bg-surface flex flex-col gap-1 rounded-md border p-3" role="status">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{t('portalWahl.wunsch.titel', { datum: formatDatum(stand.wunsch.am) })}</span>
            <Badge ton={stand.wunsch.offen ? 'warnung' : 'ok'}>
              {t(stand.wunsch.offen ? 'portalWahl.wunsch.offen' : 'portalWahl.wunsch.beantwortet')}
            </Badge>
          </div>
          {(stand.wunsch.auswahl ?? []).length > 0 && (
            <ul className="list-disc pl-5">
              {(stand.wunsch.auswahl ?? []).map((k) => (
                <li key={k}>{stand.optionen.find((o) => o.k === k)?.name ?? k}</li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground whitespace-pre-line">{stand.wunsch.text}</p>
          {stand.wunsch.aufgabe_id && (
            <a className="text-primary underline" href={`#/tasks?aufgabe=${stand.wunsch.aufgabe_id}`}>
              {t('portalWahl.wunsch.zurAufgabe')}
            </a>
          )}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {stand.optionen.map((o) => {
          const andere = stand.optionen.filter((x) => x.k !== o.k)
          return (
            <li key={o.k} className="border-border rounded-md border p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-medium">{o.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {t('portalWahl.preis', { betrag: formatChf(o.preis_inkl_rappen, { mitWaehrung: true }) })}
                </span>
              </div>
              <label className="mt-2 flex items-center gap-2">
                <Checkbox
                  checked={regeln.empfohlen.includes(o.k)}
                  onCheckedChange={(an) => {
                    setzeEmpfohlen(o.k, an === true)
                  }}
                />
                {t('portalWahl.empfehlen')}
              </label>
              <VariantenZeile option={o} stand={stand} gespeichert={!entwurf} />
              {kurz(o.k).map((satz) => (
                <p key={satz} className="text-muted-foreground mt-1 text-xs break-words">
                  {satz}
                </p>
              ))}
              {andere.length > 0 && (
                // Zugeklappt, damit die schmale Spalte kurz bleibt; die Sätze darüber sagen, was schon gilt. Die
                // Überschriften sind ganze Sätze: ein Häkchen hier ist eine Regel, nie eine Auswahl (Chris 31.12.2026).
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium">{t('portalWahl.regeln')}</summary>
                  <fieldset className="mt-2">
                    <legend className="text-muted-foreground text-xs">{t('portalWahl.braucht')}</legend>
                    {andere.map((x) => (
                      <label key={x.k} className="mt-1 flex items-start gap-2">
                        <Checkbox
                          className="mt-0.5"
                          aria-label={t('portalWahl.brauchtName', { a: o.name, b: x.name })}
                          checked={(regeln.braucht[o.k] ?? []).includes(x.k)}
                          onCheckedChange={(an) => {
                            setzeBraucht(o.k, x.k, an === true)
                          }}
                        />
                        <span className="min-w-0 break-words">{x.name}</span>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="mt-3">
                    <legend className="text-muted-foreground text-xs">{t('portalWahl.nichtMit')}</legend>
                    {andere.map((x) => (
                      <label key={x.k} className="mt-1 flex items-start gap-2">
                        <Checkbox
                          className="mt-0.5"
                          aria-label={t('portalWahl.nichtMitName', { a: o.name, b: x.name })}
                          checked={schliesstAus(regeln.nicht_mit, o.k, x.k)}
                          onCheckedChange={(an) => {
                            setzeNichtMit(o.k, x.k, an === true)
                          }}
                        />
                        <span className="min-w-0 break-words">{x.name}</span>
                      </label>
                    ))}
                  </fieldset>
                </details>
              )}
            </li>
          )
        })}
      </ul>
      {v && vertrag && <PortalWahlVertrag stand={v} wert={vertrag} onChange={setVertragEntwurf} />}
      {!stand.fassung_id && <p className="text-muted-foreground">{t('portalWahl.zuerstFreigeben')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={stand.aktiv && !geaendert ? 'secondary' : 'primary'}
          disabled={laeuft || !stand.fassung_id || (stand.aktiv && !geaendert) || !!vertragFehlt}
          onClick={() =>
            void aus(
              () =>
                mitVertrag
                  ? portalWahlFreischalten(offerteId, regeln, vertragRegel(vertrag))
                  : portalWahlFreischalten(offerteId, regeln),
              mitVertrag && vertrag.aktiv ? 'portalWahl.freigeschaltetVertrag' : 'portalWahl.freigeschaltet',
            )
          }
        >
          {t(stand.aktiv ? 'portalWahl.speichern' : 'portalWahl.freischalten')}
        </Button>
        {stand.aktiv && (
          <Button
            size="sm"
            variant="ghost"
            disabled={laeuft}
            onClick={() => void aus(() => portalWahlAus(offerteId), 'portalWahl.ausgeschaltet')}
          >
            {t('portalWahl.ausschalten')}
          </Button>
        )}
      </div>
    </section>
  )
}
