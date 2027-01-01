import { useNavigate } from '@tanstack/react-router'
import { Ban, FileText, Mail, Pencil, Printer, Send, Signature, Undo2 } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auftragskette } from '@/components/shared/Auftragskette'
import { WegZumVertrag } from '@/components/shared/WegZumVertrag'
import { InPapierkorbKnopf } from '@/components/shared/papierkorb/InPapierkorbKnopf'
import { Knopfleiste } from '@/components/shared/Knopfleiste'
import { AkteAbschnitt, Angabe } from '@/components/shared/AkteAbschnitt'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { formatChf, formatDatum } from '@/lib/format'
import { formatKundennummer } from '@/lib/kontakt'
import { pdfZeigen } from '@/lib/datei'
import { meldeFehler } from '@/services/fehler'
import { ladeFassungZeichner } from '@/services/portalFassungen'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useVertragAenderung, useVertragFreigabe } from '../hooks/useWerkvertraege'
import { darfAufheben, darfSenden, darfUnterschriebenSetzen } from '../lib/freigabe'
import { NAECHSTE, VERTRAG_TON } from '../lib/status'
import { vertragInhalt, vorlagePasst } from '../lib/vertragInhalt'
import { ladePositionen } from '../services/auftragsdaten'
import { ladeEinstellung, setzeVertragStatus } from '../services/werkvertraege'
import { werkvertragPdf } from '../services/vertragPdf'
import type { Werkvertrag, WerkvertragStatus } from '../types'
import { AuftragStand } from './AuftragStand'
import { SendenDialog } from './SendenDialog'
import { VertragFreigabe } from './VertragFreigabe'
import { VertragPortal } from './VertragPortal'
import { Zahlungsplan } from './Zahlungsplan'

const StatusDialog = lazy(() => import('./StatusDialog'))

/** Für die Anzeige in der Akte reichen Platzhalter; Unterzeichner usw. stehen erst im PDF. */
const LEER = {
  unterzeichner: '',
  ansprechperson: '',
  telefon_de: null,
  telefon_fr: null,
  email: null,
  adresse: '',
  kondition_pv: 'normal',
  kondition_batterie: '70_30',
}

/**
 * Ein Werkvertrag (V232): Angaben, Zahlungsplan, Vertragstext in der Vertragssprache und die Schritte
 * Versendet, Unterschrieben (mit Datum) und Storniert (mit Grund). «An Kunden senden» legt Vertrag und
 * Anzahlungsrechnung in eine Mail, «PDF ansehen» zeigt den Vertrag nach Vorlage Muri, «Bearbeiten» öffnet
 * den Auftrag noch einmal (Zahlungsbedingung, Termine, Material; nach Versand eine neue Version).
 */
export default function VertragAkte({
  vertrag: w,
  onNeuErstellen,
  onSchliessen,
}: {
  vertrag: Werkvertrag | null
  onNeuErstellen: (offerteId: string) => void
  onSchliessen: () => void
}) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'unterschrieben' | 'storniert' | 'mail' | null>(null)
  const [pdfLaeuft, setPdfLaeuft] = useState(false)
  const schritt = useVertragAenderung((ziel: WerkvertragStatus) => setzeVertragStatus(w?.id ?? '', ziel))
  // Freigabe (nur in Mandaten mit Regel): Solange sie lädt, zeigen wir die Knöpfe zum Senden noch nicht.
  const freigabe = useVertragFreigabe(w?.id ?? null)
  const senden = !freigabe.isPending && darfSenden(freigabe.data)
  // Stornieren und Papierkorb: bei Halora nur, wer zeichnet. Alle anderen lesen darunter, wen sie fragen.
  const aufheben = !freigabe.isPending && darfAufheben(freigabe.data)

  async function setze(ziel: WerkvertragStatus) {
    try {
      await schritt.mutateAsync(ziel)
      melde('ok', zweisprachig(`werkvertraege.status.${ziel}`))
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'werkvertraege.status')
      melde('kritisch', zweisprachig(s ?? 'fachfehler.allgemein'))
    }
  }

  /**
   * Wer unter der Linie der Unternehmerin steht, solange der Vertrag nicht freigegeben ist: Unterschreibt der Kunde im
   * Portal, wird die Person erst bei der Freigabe gewählt. Die Vorschau nennt dann nicht irgendwen aus den
   * Einstellungen, sondern die einzige mögliche Person oder «wird bei der Freigabe festgelegt» (Prüfrunde 5, K5-06d).
   */
  async function unterzeichnerVorschau(v: Werkvertrag, standard: string): Promise<string> {
    try {
      const z = await ladeFassungZeichner('werkvertrag', v.id)
      if (!z.noetig) return standard
      const einzige = z.personen.length === 1 ? z.personen[0]?.name : undefined
      return einzige ?? i18n.getFixedT(v.sprache)('werkvertraege.unterzeichnerBeiFreigabe')
    } catch {
      return standard
    }
  }

  /** Vertrag als PDF ansehen (zum Drucken oder Prüfen), ohne ihn abzulegen. */
  async function zeigePdf() {
    if (!w) return
    setPdfLaeuft(true)
    try {
      const inhalt = vertragInhalt(w, await ladeEinstellung(), await ladePositionen(w.offerteId))
      pdfZeigen(
        await werkvertragPdf({ ...inhalt, unterzeichner: await unterzeichnerVorschau(w, inhalt.unterzeichner) }),
      )
    } catch (f) {
      meldeFehler(f, 'werkvertraege.pdf')
    } finally {
      setPdfLaeuft(false)
    }
  }

  const ab = w?.angaben.art === 'auftragsbestaetigung'
  // Eine Auftragsbestätigung unterschreibt der Kunde nicht (die Offerte ist schon unterschrieben).
  const moeglich = w ? NAECHSTE[w.status].filter((z) => !(ab && z === 'unterschrieben')) : []
  const inhalt = w ? vertragInhalt(w, LEER) : null
  return (
    <Dialog
      open
      onOpenChange={(offen) => {
        if (!offen) onSchliessen()
      }}
    >
      <DialogInhalt
        art="seite"
        titel={
          w
            ? `${t(ab ? 'werkvertraege.art.auftragsbestaetigung' : 'werkvertraege.akte.titel')} ${w.nummer}`
            : t('werkvertraege.titel')
        }
        {...(w ? { beschreibung: `${w.name} · ${formatKundennummer(w.kundennummer)}` } : {})}
      >
        {!w ? (
          <p className="text-muted-foreground text-sm">{t('werkvertraege.akte.nichtMehr')}</p>
        ) : (
          <div className="flex flex-col">
            <Auftragskette art="werkvertrag" id={w.id} className="pb-3" />
            <div className="flex flex-wrap items-center gap-1.5 pb-3">
              <Badge ton={VERTRAG_TON[w.status]} punkt>
                {t(`werkvertraege.status.${w.status}`)}
              </Badge>
              <Badge ton="neutral">{w.sprache === 'fr' ? 'FR' : 'DE'}</Badge>
              {w.version > 1 && <Badge ton="neutral">V{w.version}</Badge>}
              {ab && <Badge ton="info">{t('werkvertraege.art.kurzAb')}</Badge>}
            </div>
            <div className="pb-3">
              <AuftragStand vertrag={w} />
            </div>
            {/* Bis zur Unterschrift die gemeinsame Liste vom Termin bis zum Vertrag; danach zeigt AuftragStand den Rest. */}
            {w.offerteId && w.status !== 'unterschrieben' && (
              <WegZumVertrag hier="vertrag" anker={{ offerteId: w.offerteId }} />
            )}
            {!vorlagePasst(w) && (
              <p role="alert" className="bg-warn-soft text-warn mb-3 rounded-md p-3 text-sm">
                {t('werkvertraege.vorlagePasstNicht')}
              </p>
            )}
            <Knopfleiste haupt="erste" className="border-b pb-3">
              {senden && w.status !== 'storniert' && w.status !== 'unterschrieben' && (
                <Button
                  size="sm"
                  onClick={() => {
                    setDialog('mail')
                  }}
                >
                  <Mail />
                  {t('werkvertraege.akte.senden')}
                </Button>
              )}
              <Button size="sm" variant="secondary" laedt={pdfLaeuft} onClick={() => void zeigePdf()}>
                <Printer />
                {t('werkvertraege.akte.drucken')}
              </Button>
              {senden && moeglich.includes('versendet') && (
                <Button size="sm" variant="secondary" laedt={schritt.isPending} onClick={() => void setze('versendet')}>
                  <Send />
                  {t('werkvertraege.akte.versendet')}
                </Button>
              )}
              {moeglich.includes('unterschrieben') && darfUnterschriebenSetzen(freigabe.data, w) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDialog('unterschrieben')
                  }}
                >
                  <Signature />
                  {t('werkvertraege.akte.unterschrieben')}
                </Button>
              )}
              {w.status === 'storniert' && (
                <Button size="sm" variant="secondary" laedt={schritt.isPending} onClick={() => void setze('erstellt')}>
                  <Undo2 />
                  {t('werkvertraege.akte.reaktivieren')}
                </Button>
              )}
              {w.offerteId && w.status !== 'unterschrieben' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onNeuErstellen(w.offerteId ?? '')
                  }}
                >
                  <Pencil />
                  {t('werkvertraege.akte.bearbeiten')}
                </Button>
              )}
              {w.offerteId && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigate({
                      to: '/quotes',
                      search: { offerte: w.offerteId ?? '', ansicht: w.standort ?? 'muri' },
                    })
                  }}
                >
                  <FileText />
                  {t('werkvertraege.akte.offerte')}
                </Button>
              )}
              {aufheben && moeglich.includes('storniert') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDialog('storniert')
                  }}
                >
                  <Ban />
                  {t('werkvertraege.akte.stornieren')}
                </Button>
              )}
              {aufheben && (
                <InPapierkorbKnopf
                  tabelle="werkvertraege"
                  id={w.id}
                  name={`${t('werkvertraege.akte.titel')} ${w.nummer}`}
                  onFertig={onSchliessen}
                />
              )}
            </Knopfleiste>
            {freigabe.data && !darfAufheben(freigabe.data) && (
              <p className="text-muted-foreground mt-2 text-xs">
                {t('werkvertraege.freigabe.aufhebenNur', { namen: freigabe.data.freigeber.join(', ') })}
              </p>
            )}
            <VertragFreigabe w={w} stand={freigabe.data} />
            <VertragPortal w={w} />
            <AkteAbschnitt titel={t('werkvertraege.akte.angaben')}>
              <dl>
                <Angabe label={t('werkvertraege.akte.betrag')}>
                  {w.betragRappen ? formatChf(w.betragRappen, { mitWaehrung: true }) : '–'}
                </Angabe>
                <Angabe label={t('werkvertraege.akte.anlage')}>
                  {[
                    w.kwp ? `${w.kwp} kWp` : null,
                    w.anzahlModule ? `${w.anzahlModule} ${t('werkvertraege.akte.module')}` : null,
                    w.batterie,
                  ]
                    .filter(Boolean)
                    .join(' · ') || '–'}
                </Angabe>
                <Angabe label={t('werkvertraege.akte.objekt')}>
                  {[w.objekt.strasse, [w.objekt.plz, w.objekt.ort].filter(Boolean).join(' ')]
                    .filter(Boolean)
                    .join(', ') || '–'}
                </Angabe>
                <Angabe label={t('werkvertraege.akte.firma')}>{w.firma.name ?? '–'}</Angabe>
                <Angabe label={t('werkvertraege.akte.offerte')}>
                  {[w.offerteNummer, w.angebotAm ? formatDatum(w.angebotAm) : null].filter(Boolean).join(' · ') || '–'}
                </Angabe>
                <Angabe label={t('werkvertraege.akte.erstellt')}>
                  {w.erstelltDatum ? formatDatum(w.erstelltDatum) : '–'}
                </Angabe>
                {w.versendetAm && (
                  <Angabe label={t('werkvertraege.akte.versendetAm')}>{formatDatum(w.versendetAm)}</Angabe>
                )}
                {w.unterschriebenAm && (
                  <Angabe label={t('werkvertraege.akte.unterschriebenAm')}>{formatDatum(w.unterschriebenAm)}</Angabe>
                )}
                {w.notiz && (
                  <Angabe label={t('werkvertraege.akte.notiz')}>
                    <span className="whitespace-pre-line">{w.notiz}</span>
                  </Angabe>
                )}
              </dl>
            </AkteAbschnitt>
            <AkteAbschnitt titel={t('werkvertraege.akte.zahlungsplan')} zusatz={w.zahlungsplan.length || undefined}>
              <Zahlungsplan tranchen={w.zahlungsplan} />
            </AkteAbschnitt>
            <AkteAbschnitt titel={t('werkvertraege.akte.imVertrag')}>
              <dl>
                <Angabe label={t('werkvertraege.felder.art')}>
                  {t(`werkvertraege.art.${w.angaben.art ?? 'werkvertrag'}`)}
                </Angabe>
                <Angabe label={t('werkvertraege.felder.gegenstand')}>{inhalt?.gegenstand}</Angabe>
                {inhalt?.ziele && inhalt.ziele.punkte.length > 0 && (
                  <Angabe label={t('werkvertraege.felder.ziele')}>
                    <ul className="list-disc pl-4">
                      {inhalt.ziele.punkte.map((p) => (
                        <li key={p.map((x) => x.text).join('')}>{p.map((x) => x.text).join('')}</li>
                      ))}
                    </ul>
                  </Angabe>
                )}
                {w.angaben.bemerkungen && (
                  <Angabe label={t('werkvertraege.felder.bemerkungen')}>
                    <span className="whitespace-pre-line">{w.angaben.bemerkungen}</span>
                  </Angabe>
                )}
                {inhalt?.termine.map(([l, wert]) => (
                  <Angabe key={l} label={l.replace(/\s*:$/, '')}>
                    {wert}
                  </Angabe>
                ))}
                <Angabe label={t('werkvertraege.akte.anzahlungsrechnung')}>
                  {w.anzahlung?.rechnungNr
                    ? t('werkvertraege.akte.rechnungNr', { nummer: w.anzahlung.rechnungNr })
                    : t('werkvertraege.akte.nochKeine')}
                </Angabe>
              </dl>
            </AkteAbschnitt>
          </div>
        )}
        {w && dialog === 'mail' && (
          <SendenDialog
            vertrag={w}
            onSchliessen={() => {
              setDialog(null)
            }}
            onGesendet={() => {
              if (moeglich.includes('versendet')) void setze('versendet')
            }}
          />
        )}
        <Suspense>
          {w && dialog && dialog !== 'mail' && (
            <StatusDialog
              vertrag={w}
              ziel={dialog}
              onSchliessen={() => {
                setDialog(null)
              }}
            />
          )}
        </Suspense>
      </DialogInhalt>
    </Dialog>
  )
}
