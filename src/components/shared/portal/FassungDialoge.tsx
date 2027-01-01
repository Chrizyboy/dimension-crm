import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Textarea } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { Filterchips } from '@/components/shared/Filterchips'
import { zeichnerGrund, type FassungZeichner, type ZeichnerStand } from '@/services/portalFassungen'

/**
 * Rückfrage vor der Freigabe: Was hier bestätigt wird, sieht der Kunde. Ohne `erzeuge` wählt man das PDF selbst
 * (Offerte aus Eturnity), sonst hält die App den jetzigen Stand als PDF fest (Werkvertrag). Kann der Kunde den
 * Werkvertrag im Portal unterschreiben (`zeichner.noetig`), wählt man hier, wer für uns unterschreibt: Ohne eine
 * Person mit bereitliegender Unterschrift gibt es keine Freigabe, sonst wäre der Vertrag einseitig unterschrieben.
 */
export function FreigebenDialog({
  mitDatei,
  ersetzt,
  laeuft,
  zeichner,
  ohneZugang = false,
  onFreigeben,
  onSchliessen,
}: {
  mitDatei: boolean
  ersetzt: number | null
  laeuft: boolean
  zeichner?: ZeichnerStand | undefined
  /** Der Kunde hat noch keinen Zugang zum Portal: Dann geht keine Hinweis-Mail, und der Dialog sagt es vorher. */
  ohneZugang?: boolean
  /** `informieren` = die kurze Hinweis-Mail an den Kunden geht gleich mit (der Klick ist ihre Freigabe). */
  onFreigeben: (datei: File | null, fuerUns: FassungZeichner | null, informieren: boolean) => void
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const [datei, setDatei] = useState<File | null>(null)
  const [informieren, setInformieren] = useState(true)
  // Gibt es nur eine Person mit bereitliegender Unterschrift, ist sie vorgewählt.
  const bereite = zeichner?.personen.filter((p) => p.bereit) ?? []
  const [wahl, setWahl] = useState<string | null>(null)
  const gewaehlt = wahl ?? (bereite.length === 1 ? (bereite[0]?.id ?? null) : null)
  const fuerUns = zeichner?.personen.find((p) => p.id === gewaehlt) ?? null
  const grund = zeichner ? zeichnerGrund(zeichner, gewaehlt) : null
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('portalFassung.freigeben')}
        beschreibung={t(mitDatei ? 'portalFassung.freigebenTextDatei' : 'portalFassung.freigebenTextErzeugt')}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              variant="primary"
              laedt={laeuft}
              disabled={(mitDatei && !datei) || grund !== null || zeichner?.darf === false}
              onClick={() => {
                onFreigeben(datei, zeichner?.noetig ? fuerUns : null, informieren && !ohneZugang)
              }}
            >
              {t('portalFassung.freigeben')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-sm">
          {/* Wer nicht freigeben darf, erfährt es gleich, nicht erst nach dem Ausfüllen. */}
          {zeichner?.darf === false && (
            <p className="text-warn text-sm" role="status">
              {zeichner.freigeber?.length
                ? t(zeichner.anfragen ? 'portalFassung.nichtBerechtigtAnfragen' : 'portalFassung.nichtBerechtigtWer', {
                    namen: zeichner.freigeber.join(', '),
                  })
                : t('portalFassung.nichtBerechtigt')}
            </p>
          )}
          {mitDatei && (
            <Feld
              id="portal-fassung-datei"
              label={t('portalFassung.datei')}
              hinweis={t('portalFassung.dateiHinweis')}
              pflicht
            >
              <input
                id="portal-fassung-datei"
                type="file"
                accept="application/pdf,.pdf"
                className="text-sm"
                onChange={(e) => {
                  setDatei(e.target.files?.[0] ?? null)
                }}
              />
            </Feld>
          )}
          {zeichner?.noetig && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium">{t('portalWahl.vertrag.unterzeichner')}</span>
              {zeichner.personen.length === 0 ? (
                <p className="text-warn text-xs">{t('portalWahl.vertrag.niemand')}</p>
              ) : (
                <Filterchips
                  einzeln
                  beschriftung={t('portalWahl.vertrag.unterzeichner')}
                  optionen={zeichner.personen.map((u) => ({ wert: u.id, text: u.name }))}
                  gewaehlt={gewaehlt ? [gewaehlt] : []}
                  onChange={(w) => {
                    if (w[0]) setWahl(w[0])
                  }}
                />
              )}
              {fuerUns?.bereit && (
                <p className="text-muted-foreground text-xs">
                  {t('portalWahl.vertrag.bereit', { name: fuerUns.name })}
                </p>
              )}
              {grund && zeichner.personen.length > 0 && (
                <p className="text-warn text-xs" role="status">
                  {t(`portalWahl.vertrag.gruende.${grund.art}`, { name: grund.name })}
                </p>
              )}
            </div>
          )}
          <label className="flex items-start gap-2">
            <Checkbox
              checked={informieren && !ohneZugang}
              disabled={ohneZugang}
              onCheckedChange={(an) => {
                setInformieren(an === true)
              }}
            />
            <span className="flex flex-col gap-0.5">
              <span>{t('portalFassung.informieren')}</span>
              {ohneZugang ? (
                <span className="text-warn text-xs" role="status">
                  {t('portalFassung.ohneZugang')}
                </span>
              ) : (
                <span className="text-muted-foreground text-xs">{t('portalFassung.informierenHinweis')}</span>
              )}
            </span>
          </label>
          <p>{t('portalFassung.fest')}</p>
          {ersetzt !== null && <p className="text-muted-foreground">{t('portalFassung.ersetzt', { n: ersetzt })}</p>}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}

/** Fassung zurückziehen: der Kunde sieht sie danach nicht mehr; der Grund ist Pflicht und steht im Verlauf. */
export function ZurueckziehenDialog({
  nummer,
  laeuft,
  onZurueckziehen,
  onSchliessen,
}: {
  nummer: number
  laeuft: boolean
  onZurueckziehen: (grund: string) => void
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const [grund, setGrund] = useState('')
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('portalFassung.zurueckziehenTitel', { n: nummer })}
        beschreibung={t('portalFassung.zurueckziehenText')}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              variant="danger"
              laedt={laeuft}
              disabled={!grund.trim()}
              onClick={() => {
                onZurueckziehen(grund.trim())
              }}
            >
              {t('portalFassung.zurueckziehen')}
            </Button>
          </>
        }
      >
        <Feld
          id="portal-fassung-grund"
          label={t('portalFassung.grund')}
          hinweis={t('portalFassung.grundHinweis')}
          pflicht
        >
          <Textarea
            id="portal-fassung-grund"
            rows={3}
            value={grund}
            onChange={(e) => {
              setGrund(e.target.value)
            }}
          />
        </Feld>
      </DialogInhalt>
    </Dialog>
  )
}
