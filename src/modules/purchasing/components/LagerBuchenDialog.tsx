import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatChf, parseChf } from '@/lib/format'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAktion } from '../hooks/useAktion'
import { useLagerplaetze } from '../hooks/useEinkauf'
import { alsZahl, formatMenge } from '../lib/anzeige'
import { ekpSetzen, lagerBuchen, lagerNotizSetzen, lagerplatzSetzen, mindestmengeSetzen } from '../services/lager'
import type { ArtikelTreffer, LagerZeile } from '../types'
import { ArtikelWahl } from './ArtikelWahl'
import { LAGER_PLANUNG } from '../lib/zusaetze'

const ARTEN = ['eingang', 'entnahme', 'korrektur', 'inventur'] as const
type Art = (typeof ARTEN)[number]
const KEIN_PLATZ = '–'

/**
 * Lager buchen ohne Bestellung: Eingang, Entnahme, Korrektur (+/−) oder Inventur (gezählter Bestand).
 * Jede Buchung steht als Bewegung im Protokoll. Dazu die Mindestmenge für die Warnung «nachbestellen» und der
 * Lagerplatz (Rüstliste und Inventur sind danach sortiert); mit Recht «preise» auch der EKP für den Lagerwert.
 */
export function LagerBuchenDialog({
  lagerortId,
  zeile,
  onSchliessen,
}: {
  lagerortId: string
  zeile: LagerZeile | null
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [artikel, setArtikel] = useState<ArtikelTreffer | null>(null)
  const [art, setArt] = useState<Art>('eingang')
  const [menge, setMenge] = useState('')
  const [notiz, setNotiz] = useState('')
  const [mindest, setMindest] = useState(zeile?.mindestmenge === null || !zeile ? '' : formatMenge(zeile.mindestmenge))
  const [platz, setPlatz] = useState(zeile?.lagerplatz ?? '')
  const [ekp, setEkp] = useState(!zeile || zeile.ekp_rappen === null ? '' : formatChf(zeile.ekp_rappen))
  const [bemerkung, setBemerkung] = useState(zeile?.notiz ?? '')
  const ich = useAnmeldung((z) => z.ich)
  const preise = hatRecht(ich, 'preise')
  const plaetze = (useLagerplaetze().data ?? []).filter((p) => p.lagerort_id === lagerortId)
  const e = ekp.trim() === '' ? null : parseChf(ekp)
  const ekpNeu = zeile !== null && preise && (ekp.trim() === '' || e !== null) && e !== zeile.ekp_rappen
  const notizNeu = zeile !== null && bemerkung.trim() !== (zeile.notiz ?? '')
  const artikelId = zeile?.artikel_id ?? artikel?.id ?? null
  const platzNeu = zeile !== null && platz.trim() !== (zeile.lagerplatz ?? '')
  const n = alsZahl(menge)
  const m = alsZahl(mindest)
  const mindestNeu = zeile && m !== zeile.mindestmenge && (mindest.trim() === '' || (m !== null && m >= 0))
  const buchungGueltig = n !== null && (art === 'korrektur' ? n !== 0 : art === 'inventur' ? n >= 0 : n > 0)

  async function speichern() {
    const ok = await aus(
      async () => {
        if (artikelId && buchungGueltig) {
          await lagerBuchen({ art, lagerort_id: lagerortId, artikel_id: artikelId, menge: n, notiz: notiz.trim() })
        }
        if (zeile && mindestNeu) await mindestmengeSetzen(zeile.id, mindest.trim() === '' ? null : m)
        if (zeile && platzNeu) await lagerplatzSetzen(lagerortId, zeile.artikel_id, platz)
        if (zeile && ekpNeu) await ekpSetzen(zeile.artikel_id, e)
        if (zeile && notizNeu) await lagerNotizSetzen(zeile.id, bemerkung.trim() || null)
      },
      { de: 'Gebucht', fr: 'Enregistré' },
    )
    if (ok) onSchliessen()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={zeile ? zeile.artikel : t('einkauf.lager.buchen')}
        beschreibung={
          zeile
            ? t('einkauf.lager.stand', {
                bestand: formatMenge(zeile.menge),
                reserviert: formatMenge(zeile.reserviert),
                einheit: zeile.einheit,
              })
            : t('einkauf.lager.buchenText')
        }
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              onClick={() => void speichern()}
              laedt={laeuft}
              disabled={!artikelId || (!buchungGueltig && !mindestNeu && !platzNeu && !ekpNeu && !notizNeu)}
            >
              {t('allgemein.speichern')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {!zeile && (
            <Feld id="lb-artikel" label={t('einkauf.zeile.artikel')} pflicht>
              {artikel ? (
                <p className="bg-muted/50 rounded-md border px-2.5 py-1.5 text-sm">{artikel.name}</p>
              ) : (
                <ArtikelWahl id="lb-artikel" onWahl={setArtikel} onFrei={() => undefined} />
              )}
            </Feld>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Feld id="lb-art" label={t('einkauf.lager.art')}>
              <Auswahl
                id="lb-art"
                value={art}
                onValueChange={(w) => {
                  setArt(w as Art)
                }}
                optionen={ARTEN.map((a) => ({ wert: a, text: t(`einkauf.lager.arten.${a}`) }))}
              />
            </Feld>
            <Feld
              id="lb-menge"
              label={art === 'inventur' ? t('einkauf.lager.gezaehlt') : t('einkauf.zeile.menge')}
              {...(art === 'korrektur' ? { hinweis: t('einkauf.lager.korrekturHinweis') } : {})}
            >
              <Input
                id="lb-menge"
                inputMode="decimal"
                value={menge}
                onChange={(e) => {
                  setMenge(e.target.value)
                }}
              />
            </Feld>
          </div>
          <Feld id="lb-notiz" label={t('einkauf.feld.notiz')}>
            <Input
              id="lb-notiz"
              value={notiz}
              onChange={(e) => {
                setNotiz(e.target.value)
              }}
            />
          </Feld>
          {zeile && (
            <div className="grid grid-cols-2 gap-3">
              <Feld id="lb-mindest" label={t('einkauf.lager.mindest')} hinweis={t('einkauf.lager.mindestHinweis')}>
                <Input
                  id="lb-mindest"
                  inputMode="decimal"
                  value={mindest}
                  onChange={(e) => {
                    setMindest(e.target.value)
                  }}
                />
              </Feld>
              {LAGER_PLANUNG && (
                <Feld id="lb-platz" label={t('einkauf.lager.platz')} hinweis={t('einkauf.lager.platzHinweis')}>
                  {plaetze.length > 0 ? (
                    <Auswahl
                      id="lb-platz"
                      value={platz || KEIN_PLATZ}
                      onValueChange={(w) => {
                        setPlatz(w === KEIN_PLATZ ? '' : w)
                      }}
                      optionen={[
                        { wert: KEIN_PLATZ, text: t('einkauf.lager.keinPlatz') },
                        ...plaetze.map((p) => ({
                          wert: p.code,
                          text: [p.code, p.beschreibung ?? p.bereich].filter(Boolean).join(' · '),
                        })),
                      ]}
                    />
                  ) : (
                    <Input
                      id="lb-platz"
                      value={platz}
                      onChange={(ev) => {
                        setPlatz(ev.target.value)
                      }}
                    />
                  )}
                </Feld>
              )}
              {preise && (
                <Feld id="lb-ekp" label={t('einkauf.lager.ekp')} hinweis={t('einkauf.lager.ekpHinweis')}>
                  <Input
                    id="lb-ekp"
                    inputMode="decimal"
                    value={ekp}
                    onChange={(ev) => {
                      setEkp(ev.target.value)
                    }}
                  />
                </Feld>
              )}
              <Feld id="lb-bemerkung" label={t('einkauf.lager.bemerkung')}>
                <Input
                  id="lb-bemerkung"
                  value={bemerkung}
                  onChange={(ev) => {
                    setBemerkung(ev.target.value)
                  }}
                />
              </Feld>
            </div>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
