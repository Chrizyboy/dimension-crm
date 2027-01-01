import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Unterschriftfeld } from '@/components/shared/Unterschriftfeld'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Checkbox, Switch } from '@/components/ui/schalter'
import { melde } from '@/services/meldungen'
import { useBilder, usePflichtfotos, usePruefpunkte, useRapportNachtraege } from '../hooks/useBaustelle'
import { useRapportInfo } from '../hooks/useLeitung'
import { fehlendePflichtfotos, pflichtFuer } from '../lib/pflichtfotos'
import { istPflicht, messwertFalsch, pruefpunktGueltig } from '../lib/pruefpunkte'
import { rapportAbschliessen } from '../services/monteur'
import { useUi } from '@/stores/ui'
import type { Rapport, Verrechnung } from '../types'
import { VerrechnungWahl } from './VerrechnungWahl'

/**
 * Rapport abschliessen: Kunde unterschreibt auf dem Handy (bestätigt damit auch offene Nachträge) oder
 * der Grund, warum keine Unterschrift möglich war. Montage: «fertig» meldet das Projekt zur IBN.
 */
export function AbschlussDialog({ rapport: r, onSchliessen }: { rapport: Rapport; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [bild, setBild] = useState<Blob | null>(null)
  const [name, setName] = useState(r.kunde ?? '')
  const [ohne, setOhne] = useState(false)
  const [grund, setGrund] = useState('')
  const [fertig, setFertig] = useState(r.montage_fertig)
  const [erledigt, setErledigt] = useState(true)
  const [werbung, setWerbung] = useState(false)
  const [verrechnung, setVerrechnung] = useState<Verrechnung | null>(r.verrechnung)
  const [laeuft, setLaeuft] = useState(false)
  const [punkteOk, setPunkteOk] = useState(false)
  const [vorbehalte, setVorbehalte] = useState<string[]>([])
  const nachtraege = useRapportNachtraege(r.id)
  const info = useRapportInfo(r.einsatz_id).data ?? null
  // Unterschrift nur bei der Abnahme und für Nachträge; ein normaler Tagesrapport braucht keine (Entscheid 0045).
  const mitNachtrag = r.nachtraege_anzahl > 0 || (nachtraege.data?.length ?? 0) > 0
  const brauchtUnterschrift = r.art !== 'montage' || fertig || mitNachtrag
  const schritteHeute = Object.values(r.schritte).some(Boolean)
  const sprache = useUi((z) => z.sprache)
  const bilder = useBilder(r.id)
  const jeArt = pflichtFuer(usePflichtfotos().data, r.art)
  // IBN-Protokoll, gleiche Regeln wie die Datenbank (rapport_abschliessen): erst nach der Montage, Pflichtpunkte des
  // Ablaufs (Einstellung «pflicht») gültig beantwortet, Messwerte als Zahl > 0. Nicht jeder Punkt passt zu jeder
  // Anlage (Wärmepumpe, ohne Batterie): die übrigen offenen Punkte bestätigt die Person ausdrücklich.
  const punkte = usePruefpunkte()
  const werteIbn = r.pruefpunkte
  const istIbn = r.art === 'ibn'
  const montageOffen =
    istIbn && r.projekt_id != null && ['ausstehend', 'terminiert'].includes(r.projekt_bau_status ?? '')
  const falsch = istIbn ? (punkte.data ?? []).filter((p) => messwertFalsch(p, werteIbn[p.schluessel])) : []
  const nichtGueltig = istIbn ? (punkte.data ?? []).filter((p) => !pruefpunktGueltig(p, werteIbn[p.schluessel])) : []
  const pflichtOffen = nichtGueltig.filter((p) => istPflicht(p, r.ablauf))
  const punkteOffen = nichtGueltig.filter((p) => !istPflicht(p, r.ablauf))
  // Gar kein Punkt beantwortet sperrt. Ist die Liste (offline) nicht geladen, zählt jeder ausgefüllte Punkt.
  const keinerBeantwortet =
    istIbn &&
    (punkte.data
      ? punkte.data.length > 0 && !punkte.data.some((p) => pruefpunktGueltig(p, werteIbn[p.schluessel]))
      : !Object.values(werteIbn).some((v) => (typeof v === 'boolean' ? v : v != null && v.trim() !== '')))
  const name_ = (p: { de: string; fr: string }) => (sprache === 'fr' ? p.fr : p.de)
  const punkteListe = punkteOffen.map(name_).join(', ')
  // Montage mit Einsatz: Pflichtfotos gelten für die ganze Baustelle und erst bei der Abnahme.
  const fotosFehlen =
    r.art === 'montage' && info
      ? fertig
        ? fehlendePflichtfotos(info.fotos, [
            ...(bilder.data ?? []),
            ...info.fotos_da.map((k) => ({ ordner: 'fotos', kategorie: k })),
          ])
        : []
      : fehlendePflichtfotos(jeArt, bilder.data ?? [])

  const fehlt =
    !r.arbeiten?.trim() && !schritteHeute
      ? t('baustelle.abschluss.arbeitenFehlen')
      : montageOffen
        ? t('baustelle.abschluss.montageOffen')
        : falsch.length > 0
          ? t('baustelle.abschluss.messwertFalsch', { liste: falsch.map(name_).join(', ') })
          : keinerBeantwortet
            ? t('baustelle.abschluss.pruefpunkteFehlen')
            : pflichtOffen.length > 0
              ? t('baustelle.abschluss.pruefpunktePflicht', { liste: pflichtOffen.map(name_).join(', ') })
              : punkteOffen.length > 0 && !punkteOk
                ? t('baustelle.abschluss.pruefpunkteBestaetigen')
                : fotosFehlen.length > 0
                  ? t('baustelle.abschluss.fotosFehlen', {
                      liste: fotosFehlen.map((p) => (sprache === 'fr' ? p.fr : p.de)).join(', '),
                    })
                  : (r.art === 'service' || r.art === 'wartung') && !verrechnung
                    ? t('baustelle.abschluss.verrechnungFehlt')
                    : !brauchtUnterschrift
                      ? false
                      : ohne
                        ? !grund.trim() && t('baustelle.abschluss.grundFehlt')
                        : (!bild || !name.trim()) && t('baustelle.abschluss.unterschriftFehlt')

  async function abschliessen() {
    setLaeuft(true)
    try {
      await rapportAbschliessen(r.id, {
        ...(!brauchtUnterschrift
          ? {}
          : ohne
            ? { ohne_unterschrift: grund.trim() }
            : bild
              ? { unterschrift: { bild, name: name.trim() } }
              : {}),
        ...(fertig ? { vorbehalte: vorbehalte.filter((v) => v.trim()).map((text) => ({ text: text.trim() })) } : {}),
        verrechnung,
        ...(r.art === 'montage' ? { montage_fertig: fertig } : {}),
        ...(r.art === 'service' ? { fall_erledigt: erledigt } : {}),
        ...(werbung ? { fotos_werbung: true } : {}),
      })
      await qc.invalidateQueries({ queryKey: ['baustelle'] })
      melde('ok', { de: 'Rapport abgeschlossen', fr: 'Rapport clôturé' })
      onSchliessen()
    } catch {
      melde('kritisch', { de: 'Nicht gespeichert', fr: 'Non enregistré' })
    } finally {
      setLaeuft(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('baustelle.abschluss.titel')}
        beschreibung={t(`baustelle.abschluss.text.${r.art}`)}
        fuss={
          <Button
            variant="accent"
            size="lg"
            laedt={laeuft}
            disabled={Boolean(fehlt)}
            onClick={() => void abschliessen()}
          >
            <CheckCircle2 />
            {t('baustelle.rapport.abschliessen')}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          {punkteOffen.length > 0 && !keinerBeantwortet && pflichtOffen.length === 0 && falsch.length === 0 && (
            <div role="alert" className="bg-warn-soft flex flex-col gap-2 rounded-md p-3 text-sm">
              <p>{t('baustelle.abschluss.pruefpunkteOffen', { liste: punkteListe })}</p>
              <label className="flex items-start gap-2">
                <Checkbox
                  checked={punkteOk}
                  onCheckedChange={(an) => {
                    setPunkteOk(an === true)
                  }}
                />
                <span>{t('baustelle.abschluss.pruefpunkteTreffenNicht')}</span>
              </label>
            </div>
          )}
          {r.art === 'montage' && (
            <label className="flex items-center justify-between gap-3 text-sm">
              {t('baustelle.abschluss.montageFertig')}
              <Switch checked={fertig} onCheckedChange={setFertig} />
            </label>
          )}
          {r.art === 'service' && (
            <label className="flex items-center justify-between gap-3 text-sm">
              {t('baustelle.abschluss.fallErledigt')}
              <Switch checked={erledigt} onCheckedChange={setErledigt} />
            </label>
          )}
          {(r.art === 'montage' || r.art === 'ibn') && (
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="flex flex-col">
                {t('baustelle.abschluss.fotosWerbung')}
                <span className="text-muted-foreground text-xs">{t('baustelle.abschluss.fotosWerbungHinweis')}</span>
              </span>
              <Switch checked={werbung} onCheckedChange={setWerbung} />
            </label>
          )}
          {(r.art === 'service' || r.art === 'wartung') && (
            <VerrechnungWahl wert={verrechnung} onWahl={setVerrechnung} />
          )}
          {r.art === 'montage' && fertig && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t('baustelle.abschluss.vorbehalte')}</p>
              {vorbehalte.map((v, i) => (
                <Input
                  key={i}
                  aria-label={t('baustelle.abschluss.vorbehalt', { nr: i + 1 })}
                  value={v}
                  onChange={(e) => {
                    setVorbehalte(vorbehalte.map((x, j) => (j === i ? e.target.value : x)))
                  }}
                />
              ))}
              <Button
                variant="secondary"
                className="self-start"
                onClick={() => {
                  setVorbehalte([...vorbehalte, ''])
                }}
              >
                <Plus />
                {t('baustelle.abschluss.vorbehaltDazu')}
              </Button>
              <p className="text-muted-foreground text-xs">{t('baustelle.abschluss.vorbehalteHinweis')}</p>
            </div>
          )}
          {!brauchtUnterschrift ? (
            <p className="text-muted-foreground text-sm">{t('baustelle.abschluss.ohneNoetig')}</p>
          ) : ohne ? (
            <Feld id="ab-grund" label={t('baustelle.abschluss.grund')} pflicht>
              <Input
                id="ab-grund"
                placeholder={t('baustelle.abschluss.grundPlatzhalter')}
                value={grund}
                onChange={(e) => {
                  setGrund(e.target.value)
                }}
              />
            </Feld>
          ) : (
            <>
              <Feld id="ab-name" label={t('baustelle.abschluss.name')} pflicht>
                <Input
                  id="ab-name"
                  autoComplete="off"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                  }}
                />
              </Feld>
              <Unterschriftfeld beschriftung={t('baustelle.abschluss.unterschrift')} onBild={setBild} />
              <p className="text-muted-foreground text-xs">{t('baustelle.abschluss.bestaetigt')}</p>
            </>
          )}
          {brauchtUnterschrift && (
            <Button
              variant="link"
              className="self-start"
              onClick={() => {
                setOhne(!ohne)
              }}
            >
              {t(ohne ? 'baustelle.abschluss.mitUnterschrift' : 'baustelle.abschluss.ohneUnterschrift')}
            </Button>
          )}
          {fehlt && <p className="text-warn text-sm">{fehlt}</p>}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
