import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, FileSignature, Globe, Mail, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDatum } from '@/lib/format'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import {
  fassungAdresse,
  fassungFreigeben,
  fassungHinweis,
  fassungZurueckziehen,
  gueltigeFassung,
  imPortalUnterschrieben,
  istAbgeschlossen,
  ladeFassungZeichner,
  ladeFassungen,
  ladeUnterzeichnerKandidaten,
  unterschriebenPfad,
  type FassungArt,
  type PortalFassung,
} from '@/services/portalFassungen'
import { useMandat } from '@/stores/mandat'
import { FreigebenDialog, ZurueckziehenDialog } from './FassungDialoge'
import { Unterzeichner } from './Unterzeichner'

/**
 * Fassungen einer Offerte oder eines Werkvertrags fürs Kundenportal: freigeben, ansehen, zurückziehen.
 * Mit `erzeuge` hält die App den jetzigen Stand selbst als PDF fest, sonst wählt man die Datei.
 * Der Aufrufer zeigt den Abschnitt nur, wenn das Portal an ist (`usePortalAktiv`).
 */
export function PortalFassungen({
  art,
  bezugId,
  erzeuge,
  kontaktId,
  kundeId,
}: {
  art: FassungArt
  bezugId: string
  /** Hält den jetzigen Stand als PDF fest; `fuerUns` ist der Name der Person, die für uns unterschreibt. */
  erzeuge?: (fuerUns?: string) => Promise<Blob>
  /** Kunde des Vertrags: damit lassen sich weitere Personen eintragen, die unterzeichnen müssen. */
  kontaktId?: string
  /** Kunde, dessen Zugang zum Portal der Dialog prüft, wenn `kontaktId` fehlt (Offerte). */
  kundeId?: string
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const mandant = useMandat((z) => z.aktiv)
  const schluessel = ['portal', 'fassungen', art, bezugId]
  const fassungen = useQuery({ queryKey: schluessel, queryFn: () => ladeFassungen(art, bezugId) })
  const [offen, setOffen] = useState<'freigeben' | PortalFassung | null>(null)
  // Wer für uns unterschreibt, fragt nur der Werkvertrag, und erst wenn der Dialog offen ist.
  const zeichner = useQuery({
    queryKey: ['portal', 'zeichner', art, bezugId],
    queryFn: () => ladeFassungZeichner(art, bezugId),
    enabled: art === 'werkvertrag' && offen === 'freigeben',
  })
  // Hat der Kunde noch keinen Zugang zum Portal, sagt es der Dialog, bevor jemand eine Hinweis-Mail erwartet.
  const zugaenge = useQuery({
    queryKey: ['portal', 'personen', kontaktId ?? kundeId],
    queryFn: () => ladeUnterzeichnerKandidaten(kontaktId ?? kundeId ?? ''),
    enabled: !!(kontaktId ?? kundeId) && offen === 'freigeben',
  })
  const [laeuft, setLaeuft] = useState(false)
  const liste = fassungen.data ?? []
  const gueltig = gueltigeFassung(liste)
  // Oben steht die neueste Fassung (gültig oder zuletzt zurückgezogen), ältere klappen auf.
  const [aktuell, ...fruehere] = liste

  /** Führt eine Aktion aus und zeigt Fehler der Datenbank in einfachen Worten. */
  async function aus(aktion: () => Promise<void>) {
    setLaeuft(true)
    try {
      await aktion()
      setOffen(null)
      await qc.invalidateQueries({ queryKey: schluessel })
      // Eine neue Fassung kann die Auswahl im Portal ausschalten (geänderte Komponenten oder Preise).
      await qc.invalidateQueries({ queryKey: ['portal', 'wahl'] })
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'kundenportal')
      melde('kritisch', zweisprachig(s ?? 'fachfehler.allgemein'))
    } finally {
      setLaeuft(false)
    }
  }

  async function ansehen(f: PortalFassung) {
    try {
      if (f.speicher_pfad) window.open(await fassungAdresse(f.speicher_pfad), '_blank', 'noopener')
    } catch (fehler) {
      meldeFehler(fehler, 'kundenportal')
      melde('kritisch', zweisprachig('fachfehler.allgemein'))
    }
  }

  /** Sagt, ob die Hinweis-Mail rausging, schon draussen ist oder (ohne Zugang des Kunden) nicht gehen konnte. */
  function meldeHinweis(h: { gesendet: number; schon: number }, n?: number) {
    const vorne = n === undefined ? '' : 'freigegebenUnd.'
    if (h.gesendet > 0) melde('ok', zweisprachig(`portalFassung.hinweis.${vorne}gesendet`, { n, anzahl: h.gesendet }))
    else if (h.schon > 0) melde('info', zweisprachig(`portalFassung.hinweis.${vorne}schon`, { n }))
    else melde('info', zweisprachig(`portalFassung.hinweis.${vorne}niemand`, { n }))
  }

  /** Der Vertrag mit den Unterschriften im Unterschriftsfeld; ihn legt der Portal-Server nach der Unterschrift ab. */
  async function unterschriebenAnsehen(f: PortalFassung) {
    try {
      window.open(await fassungAdresse(unterschriebenPfad(mandant, f.id)), '_blank', 'noopener')
    } catch {
      melde('info', zweisprachig('portalFassung.unterschriebenFehlt'))
    }
  }

  /** Eine Fassung: Nummer und Stand, darunter Daten und Grund, darunter die Knöpfe (passt auch in schmale Spalten). */
  function zeile(f: PortalFassung) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{t('portalFassung.fassung', { n: f.fassung })}</span>
          {f.zurueckgezogen_am ? (
            <Badge ton="neutral">{t('portalFassung.zurueckgezogen')}</Badge>
          ) : istAbgeschlossen(f) ? (
            <Badge ton="ok">{t('portalFassung.abgeschlossen')}</Badge>
          ) : (
            <Badge ton="ok" punkt>
              {t('portalFassung.sichtbar')}
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground text-xs">
          {f.freigegeben_am && t('portalFassung.freigegebenAm', { datum: formatDatum(f.freigegeben_am) })}
          {!f.zurueckgezogen_am &&
            f.annahme_bis &&
            ` · ${t('portalFassung.annahmeBis', { datum: formatDatum(f.annahme_bis) })}`}
          {f.zurueckgezogen_am &&
            ` · ${t('portalFassung.zurueckgezogenAm', { datum: formatDatum(f.zurueckgezogen_am) })}`}
          {f.zurueckgezogen_grund && ` · ${t('portalFassung.grundZeile', { grund: f.zurueckgezogen_grund })}`}
        </p>
        <Unterzeichner f={f} kontaktId={kontaktId} laeuft={laeuft} aus={aus} />
        <div className="flex flex-wrap gap-1">
          {f.speicher_pfad && (
            <Button size="sm" variant="ghost" onClick={() => void ansehen(f)}>
              <Eye />
              {t('portalFassung.ansehen')}
            </Button>
          )}
          {art === 'werkvertrag' && imPortalUnterschrieben(f) && (
            <Button size="sm" variant="ghost" onClick={() => void unterschriebenAnsehen(f)}>
              <FileSignature />
              {t('portalFassung.unterschrieben')}
            </Button>
          )}
          {!f.zurueckgezogen_am && !istAbgeschlossen(f) && (
            <Button
              size="sm"
              variant="ghost"
              disabled={laeuft}
              onClick={() =>
                void aus(async () => {
                  meldeHinweis(await fassungHinweis(f.id))
                })
              }
            >
              <Mail />
              {t('portalFassung.hinweis.knopf')}
            </Button>
          )}
          {!f.zurueckgezogen_am && !istAbgeschlossen(f) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setOffen(f)
              }}
            >
              <Undo2 />
              {t('portalFassung.zurueckziehen')}
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (fassungen.isError) {
    return (
      <p role="alert" className="text-bad text-sm">
        {t('fachfehler.allgemein')}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3 text-sm">
      {liste.length === 0 && <p className="text-muted-foreground">{t('portalFassung.keine')}</p>}
      {aktuell && zeile(aktuell)}
      {fruehere.length > 0 && (
        <details>
          <summary className="text-muted-foreground cursor-pointer text-xs">
            {t('portalFassung.fruehere', { n: fruehere.length })}
          </summary>
          <ul className="flex flex-col gap-2 pt-2">
            {fruehere.map((f) => (
              <li key={f.id}>{zeile(f)}</li>
            ))}
          </ul>
        </details>
      )}
      {!(gueltig && istAbgeschlossen(gueltig)) && (
        <div>
          <Button
            size="sm"
            variant={gueltig ? 'secondary' : 'primary'}
            onClick={() => {
              setOffen('freigeben')
            }}
          >
            <Globe />
            {t(gueltig ? 'portalFassung.neueFassung' : 'portalFassung.freigeben')}
          </Button>
        </div>
      )}
      {offen === 'freigeben' && (
        <FreigebenDialog
          mitDatei={!erzeuge}
          ersetzt={gueltig?.fassung ?? null}
          laeuft={laeuft || (art === 'werkvertrag' && zeichner.isPending)}
          zeichner={zeichner.data}
          ohneZugang={zugaenge.data?.length === 0}
          onSchliessen={() => {
            setOffen(null)
          }}
          onFreigeben={(datei, fuerUns, informieren) =>
            void aus(async () => {
              const pdf = erzeuge ? await (fuerUns ? erzeuge(fuerUns.name) : erzeuge()) : datei
              if (!pdf) return
              const neu = fuerUns
                ? await fassungFreigeben(art, bezugId, pdf, mandant, fuerUns.id)
                : await fassungFreigeben(art, bezugId, pdf, mandant)
              if (!informieren) {
                melde('ok', zweisprachig('portalFassung.freigegeben', { n: neu.fassung }))
                return
              }
              // Freigegeben ist die Fassung in jedem Fall; scheitert nur die Mail, sagt die Meldung genau das.
              try {
                meldeHinweis(await fassungHinweis(neu.id), neu.fassung)
              } catch (f) {
                meldeFehler(f, 'kundenportal')
                melde('warnung', zweisprachig('portalFassung.hinweis.fehler', { n: neu.fassung }))
              }
            })
          }
        />
      )}
      {offen && offen !== 'freigeben' && (
        <ZurueckziehenDialog
          nummer={offen.fassung}
          laeuft={laeuft}
          onSchliessen={() => {
            setOffen(null)
          }}
          onZurueckziehen={(grund) =>
            void aus(async () => {
              await fassungZurueckziehen(offen.id, grund)
              melde('ok', zweisprachig('portalFassung.zurueckgezogenMeldung'))
            })
          }
        />
      )}
    </div>
  )
}
