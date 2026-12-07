import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatChf, parseChf } from '@/lib/format'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAktion } from '../hooks/useAktion'
import { alsZahl, formatMenge } from '../lib/anzeige'
import {
  artikelnummerSetzen,
  ekpSetzen,
  lagerBereichSetzen,
  lagerBuchen,
  lagerImport,
  lagerNotizSetzen,
  lagerplatzSetzen,
  mindestmengeSetzen,
} from '../services/lager'
import type { ArtikelTreffer, LagerZeile } from '../types'
import { ArtikelWahl } from './ArtikelWahl'
import { LagerEtikettKnopf } from './LagerEtikett'
import { LAGER_PLANUNG } from '../lib/zusaetze'

const ARTEN = ['eingang', 'entnahme', 'korrektur', 'inventur'] as const
/** Auf der Seite «Lager» nur, was man beim Einräumen und Holen braucht (Chris 01.12.2026: «zu kompliziert»). */
const ARTEN_EINFACH = ['eingang', 'entnahme', 'inventur'] as const
const Lager3d = lazy(() => import('./Lager3d'))
type Art = (typeof ARTEN)[number]
const KEIN = '–'

/**
 * Lager buchen ohne Bestellung: Eingang, Entnahme, Korrektur (+/−) oder Inventur (gezählter Bestand).
 * Wer einräumt, wählt den Bereich und schreibt den Platz frei dazu (Chris 30.11.2026: Plätze sind nicht fest).
 * Gibt es den Artikel noch nicht, wird er hier erfasst (mit Recht «preise», wie alle Artikel). Daneben zeigt die
 * 3D-Vorschau, wohin er im Lager Bulle kommt (Chris 01.12.2026). `einfach` blendet Mindestmenge, Notizen und EKP
 * bestehender Artikel aus (Seite «Lager»); im Einkauf bleibt alles.
 */
export function LagerBuchenDialog({
  lagerortId,
  zeile,
  onSchliessen,
  einfach = false,
  startArt = 'eingang',
  startPlatz = '',
  startBereich = '',
}: {
  lagerortId: string
  zeile: LagerZeile | null
  onSchliessen: () => void
  einfach?: boolean
  /** Vorgewählte Buchung, z. B. «inventur» für «Bestand anpassen» aus der Stückliste. */
  startArt?: Art
  /** Platz und Bereich für einen neuen Artikel, z. B. aus «Hier einlagern» beim gewählten Fach. */
  startPlatz?: string
  startBereich?: string
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const bereiche = useAuswahl('lagerbereich')
  const ich = useAnmeldung((z) => z.ich)
  const preise = hatRecht(ich, 'preise')
  const [artikel, setArtikel] = useState<ArtikelTreffer | null>(null)
  const [neuName, setNeuName] = useState<string | null>(null)
  const [einheit, setEinheit] = useState('Stk')
  const [art, setArt] = useState<Art>(startArt)
  const [nummer, setNummer] = useState(zeile?.artikelnummer ?? '')
  const [menge, setMenge] = useState('')
  const [notiz, setNotiz] = useState('')
  const [mindest, setMindest] = useState(zeile?.mindestmenge === null || !zeile ? '' : formatMenge(zeile.mindestmenge))
  const [bereich, setBereich] = useState(zeile?.bereich ?? startBereich)
  const [platz, setPlatz] = useState(zeile?.lagerplatz ?? startPlatz)
  const [ekp, setEkp] = useState(!zeile || zeile.ekp_rappen === null ? '' : formatChf(zeile.ekp_rappen))
  const [bemerkung, setBemerkung] = useState(zeile?.notiz ?? '')

  const e = ekp.trim() === '' ? null : parseChf(ekp)
  const ekpGueltig = ekp.trim() === '' || e !== null
  const ekpNeu = zeile !== null && preise && ekpGueltig && e !== zeile.ekp_rappen
  const notizNeu = zeile !== null && bemerkung.trim() !== (zeile.notiz ?? '')
  const artikelId = zeile?.artikel_id ?? artikel?.id ?? null
  const platzNeu = platz.trim() !== (zeile?.lagerplatz ?? '')
  const bereichNeu = bereich !== (zeile?.bereich ?? '')
  const nummerNeu = zeile !== null && preise && nummer.trim() !== (zeile.artikelnummer ?? '')
  const n = alsZahl(menge)
  const m = alsZahl(mindest)
  const mindestNeu = zeile && m !== zeile.mindestmenge && (mindest.trim() === '' || (m !== null && m >= 0))
  const buchungGueltig = n !== null && (art === 'korrektur' ? n !== 0 : art === 'inventur' ? n >= 0 : n > 0)
  const neu = neuName !== null
  const bereit = neu
    ? neuName.trim() !== '' && n !== null && n >= 0 && ekpGueltig
    : !!artikelId &&
      (buchungGueltig || !!mindestNeu || (!!zeile && (platzNeu || bereichNeu)) || ekpNeu || notizNeu || nummerNeu)

  async function speichern() {
    const ok = await aus(
      async () => {
        if (neu) {
          // Neuer Artikel: wie eine Zeile der Zählliste (Artikel anlegen, Bereich, Platz, Erstbestand).
          await lagerImport(
            lagerortId,
            {
              artikel: [
                {
                  artikelnummer: nummer.trim(),
                  name: neuName.trim(),
                  bereich,
                  lagerplatz: platz.trim(),
                  einheit: einheit.trim() || 'Stk',
                  ekp_rappen: preise ? e : null,
                  mindestmenge: null,
                  kategorie: '',
                  inventur: n,
                  lieferant: '',
                  bemerkung: '',
                },
              ],
              bewegungen: [],
              reservierungen: [],
            },
            false,
          )
          return
        }
        if (!artikelId) return
        if (buchungGueltig) {
          await lagerBuchen({ art, lagerort_id: lagerortId, artikel_id: artikelId, menge: n, notiz: notiz.trim() })
        }
        if (platzNeu) await lagerplatzSetzen(lagerortId, artikelId, platz)
        if (bereichNeu) await lagerBereichSetzen(lagerortId, artikelId, bereich || null)
        if (zeile && mindestNeu) await mindestmengeSetzen(zeile.id, mindest.trim() === '' ? null : m)
        if (zeile && ekpNeu) await ekpSetzen(zeile.artikel_id, e)
        if (zeile && nummerNeu) await artikelnummerSetzen(zeile.artikel_id, nummer.trim() || null)
        if (zeile && notizNeu) await lagerNotizSetzen(zeile.id, bemerkung.trim() || null)
      },
      { de: 'Gebucht', fr: 'Enregistré' },
    )
    if (ok) onSchliessen()
  }

  const ortFelder = LAGER_PLANUNG && (
    <div className="grid grid-cols-2 gap-3">
      <Feld id="lb-bereich" label={t('einkauf.lager.bereich')}>
        <Auswahl
          id="lb-bereich"
          value={bereich || KEIN}
          onValueChange={(w) => {
            setBereich(w === KEIN ? '' : w)
          }}
          optionen={[
            { wert: KEIN, text: t('einkauf.lager.keinBereich') },
            ...bereiche.werte.map((b) => ({ wert: b.schluessel, text: bereiche.text(b.schluessel) })),
          ]}
        />
      </Feld>
      <Feld id="lb-platz" label={t('einkauf.lager.platz')} hinweis={t('einkauf.lager.platzHinweis')}>
        <div className="flex items-center gap-1">
          <Input
            id="lb-platz"
            value={platz}
            onChange={(ev) => {
              setPlatz(ev.target.value)
            }}
          />
          <LagerEtikettKnopf
            deaktiviert={!platz.trim() || (neu ? !neuName.trim() : !zeile && !artikel)}
            inhalt={{
              platz: platz.trim(),
              bereich: bereich ? bereiche.text(bereich) : null,
              artikel: zeile?.artikel ?? artikel?.name ?? neuName ?? '',
              artikelnummer: nummer.trim() || (zeile?.artikelnummer ?? artikel?.artikelnummer ?? null),
            }}
          />
        </div>
      </Feld>
    </div>
  )
  const ekpFeld = preise && (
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
  )

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        className="md:max-w-4xl"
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
            <Button onClick={() => void speichern()} laedt={laeuft} disabled={!bereit}>
              {t('allgemein.speichern')}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="flex flex-col gap-3">
            {!zeile && (
              <Feld id="lb-artikel" label={neu ? t('einkauf.lager.neu') : t('einkauf.zeile.artikel')} pflicht>
                {neu ? (
                  <Input
                    id="lb-artikel"
                    value={neuName}
                    onChange={(ev) => {
                      setNeuName(ev.target.value)
                    }}
                  />
                ) : artikel ? (
                  <p className="bg-muted/50 rounded-md border px-2.5 py-1.5 text-sm">{artikel.name}</p>
                ) : (
                  <ArtikelWahl
                    id="lb-artikel"
                    onWahl={setArtikel}
                    onFrei={(text) => {
                      if (preise) setNeuName(text)
                    }}
                    {...(preise ? { freiText: t('einkauf.lager.neuerArtikel') } : {})}
                  />
                )}
              </Feld>
            )}
            <div className="grid grid-cols-2 gap-3">
              {neu ? (
                <Feld id="lb-einheit" label={t('einkauf.zeile.einheit')}>
                  <Input
                    id="lb-einheit"
                    value={einheit}
                    onChange={(ev) => {
                      setEinheit(ev.target.value)
                    }}
                  />
                </Feld>
              ) : (
                <Feld id="lb-art" label={t('einkauf.lager.art')}>
                  <Auswahl
                    id="lb-art"
                    value={art}
                    onValueChange={(w) => {
                      setArt(w as Art)
                    }}
                    optionen={(einfach ? ARTEN_EINFACH : ARTEN).map((a) => ({
                      wert: a,
                      text: t(`einkauf.lager.arten.${a}`),
                    }))}
                  />
                </Feld>
              )}
              <Feld
                id="lb-menge"
                label={art === 'inventur' || neu ? t('einkauf.lager.gezaehlt') : t('einkauf.zeile.menge')}
                {...(art === 'korrektur' && !neu ? { hinweis: t('einkauf.lager.korrekturHinweis') } : {})}
              >
                <Input
                  id="lb-menge"
                  inputMode="decimal"
                  value={menge}
                  onChange={(ev) => {
                    setMenge(ev.target.value)
                  }}
                />
              </Feld>
            </div>
            {(neu || (zeile && preise)) && (
              <Feld
                id="lb-nummer"
                label={t('einkauf.lager.artikelnummer')}
                hinweis={t('einkauf.lager.artikelnummerHinweis')}
              >
                <Input
                  id="lb-nummer"
                  value={nummer}
                  onChange={(ev) => {
                    setNummer(ev.target.value)
                  }}
                />
              </Feld>
            )}
            {ortFelder}
            {neu && ekpFeld}
            {!neu && !einfach && (
              <Feld id="lb-notiz" label={t('einkauf.feld.notiz')}>
                <Input
                  id="lb-notiz"
                  value={notiz}
                  onChange={(ev) => {
                    setNotiz(ev.target.value)
                  }}
                />
              </Feld>
            )}
            {zeile && !einfach && (
              <div className="grid grid-cols-2 gap-3">
                <Feld id="lb-mindest" label={t('einkauf.lager.mindest')} hinweis={t('einkauf.lager.mindestHinweis')}>
                  <Input
                    id="lb-mindest"
                    inputMode="decimal"
                    value={mindest}
                    onChange={(ev) => {
                      setMindest(ev.target.value)
                    }}
                  />
                </Feld>
                {ekpFeld}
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
          {LAGER_PLANUNG && (
            <Suspense fallback={<div className="bg-surface-2 h-56 rounded-xl border md:h-full" />}>
              <Lager3d bereich={bereich} platz={platz} />
            </Suspense>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
