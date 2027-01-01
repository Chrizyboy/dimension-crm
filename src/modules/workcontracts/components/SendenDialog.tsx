import { mailAnrede } from '@/lib/mailAnrede'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CircleAlert, FileText, ListChecks, Mail, PenLine, Receipt } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MailDialog } from '@/components/shared/MailDialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/schalter'
import i18n from '@/i18n'
import { formatChf } from '@/lib/format'
import { hatRecht } from '@/lib/rechte'
import { fachFehlerSchluessel } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { rechnungPdf } from '@/services/rechnungPdf'
import { ladeRechnung, rechnungPdfAblegen } from '@/services/rechnungsdaten'
import { ladeUnterschrift } from '@/services/unterschrift'
import { useAnmeldung } from '@/stores/anmeldung'
import { VERTRAG_SCHLUESSEL } from '../hooks/useWerkvertraege'
import { vertragInhalt, vorlagePasst } from '../lib/vertragInhalt'
import { ladePositionen } from '../services/auftragsdaten'
import { anzahlungsrechnung, ladeEinstellung, ladeVertragDateien, vertragPdfAblegen } from '../services/werkvertraege'
import { werkvertragPdf } from '../services/vertragPdf'
import type { Werkvertrag } from '../types'
import { kundenSprache } from '@/stores/sprachen'

type Datei = { id: string; name: string; vorgewaehlt?: boolean }

/** Punkte, die vor dem Versand abgehakt sein müssen (Fall Weller: Dokument muss zur Offerte passen). */
const PRUEFPUNKTE = ['positionen', 'ziele', 'termin', 'sprache'] as const
type Pruefpunkt = (typeof PRUEFPUNKTE)[number]

/** Kann die Anzahlungsrechnung beigelegt werden? Sonst der Grund (Text-Schlüssel). */
function rechnungMoeglich(w: Werkvertrag, finanzen: boolean): { ok: boolean; grund: string } {
  // Chris 1.1.2027: Raten (und damit die Anzahlungsrechnung) erst ab der Unterschrift.
  if (!w.projektId) return { ok: false, grund: 'nachUnterschrift' }
  const a = w.anzahlung
  if (!a) return { ok: false, grund: 'keinPlan' }
  if (a.rechnungId) return { ok: finanzen, grund: finanzen ? 'vorhanden' : 'keinRecht' }
  if (a.rechnungNr || a.abaninja || a.bezahltAm) return { ok: false, grund: 'schonVerrechnet' }
  return { ok: finanzen, grund: finanzen ? 'neu' : 'keinRecht' }
}

/**
 * «An Kunden senden»: Werkvertrag als PDF und (wenn möglich) die Anzahlungsrechnung mit QR-Zahlteil in einer
 * Mail. Erst nach «Mail vorbereiten» wird die Rechnung gestellt; gesendet wird nur aus dem Mail-Fenster über
 * den Ausgangskorb (Regel 6). Danach steht der Vertrag auf «versendet».
 */
export function SendenDialog({
  vertrag: w,
  onSchliessen,
  onGesendet,
}: {
  vertrag: Werkvertrag
  onSchliessen: () => void
  onGesendet: () => void
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const ich = useAnmeldung((z) => z.ich)
  const moeglich = rechnungMoeglich(w, hatRecht(ich, 'finanzen'))
  const [mitRechnung, setMitRechnung] = useState(moeglich.ok)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [dateien, setDateien] = useState<Datei[] | null>(null)
  // Eigene Unterschrift (Mein Konto): undefined = lädt, null = keine abgelegt.
  const [unterschrift, setUnterschrift] = useState<Uint8Array | null | undefined>(undefined)
  const [mitUnterschrift, setMitUnterschrift] = useState(true)
  const ab = w.angaben.art === 'auftragsbestaetigung'
  const fehlt: Record<Pruefpunkt, boolean> = {
    positionen: false,
    ziele: !w.angaben.ziele?.length,
    termin: !w.angaben.beginn?.trim(),
    sprache: false,
  }
  useEffect(() => {
    if (!ich) return
    ladeUnterschrift(ich.id)
      .then(setUnterschrift)
      .catch(() => {
        setUnterschrift(null)
      })
  }, [ich])
  const ts = i18n.getFixedT(kundenSprache(w.sprache))
  const betrag = w.anzahlung ? formatChf(w.anzahlung.betragRappen, { mitWaehrung: true }) : ''

  async function vorbereiten() {
    setLaeuft(true)
    setFehler(null)
    try {
      const e = await ladeEinstellung()
      const inhalt = vertragInhalt(w, e, await ladePositionen(w.offerteId))
      // Wer mit eigener Unterschrift sendet, unterschreibt selbst: Bild in den Kasten, eigener Name darunter.
      const signiert =
        mitUnterschrift && unterschrift && ich
          ? { ...inhalt, unterzeichner: ich.name, unterschriftBild: unterschrift }
          : inhalt
      const vertrag = await vertragPdfAblegen(w, await werkvertragPdf(signiert))
      const neu: Datei[] = [{ ...vertrag, vorgewaehlt: true }]
      // Die Rechnung erst nach dem Vertrags-PDF: «anzahlungsrechnung» stellt sie (Nummer, fest). Fehlen IBAN oder
      // MWST-Nummer, bricht es hier ab; die Meldung sagt, dass man auch ohne Rechnung senden kann.
      if (mitRechnung) {
        const r = await ladeRechnung(await anzahlungsrechnung(w.id))
        neu.push({ ...(await rechnungPdfAblegen(r, await rechnungPdf(r, ts))), vorgewaehlt: true })
        await qc.invalidateQueries({ queryKey: ['rechnungen'] })
      }
      // Ältere Fassungen desselben Namens (z. B. nach erneutem Vorbereiten) nicht noch einmal anbieten.
      const namen = new Set(neu.map((n) => n.name))
      const weitere = (await ladeVertragDateien(w)).filter((d) => {
        if (neu.some((n) => n.id === d.id) || namen.has(d.name)) return false
        namen.add(d.name)
        return true
      })
      await qc.invalidateQueries({ queryKey: VERTRAG_SCHLUESSEL })
      setDateien([...neu, ...weitere])
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'werkvertraege.senden')
      setFehler(t(s ?? 'fachfehler.allgemein'))
    } finally {
      setLaeuft(false)
    }
  }

  if (dateien) {
    const mitR = dateien.length > 1 && mitRechnung
    const m = ab ? 'mail.auftragsbestaetigung' : 'mail.werkvertrag'
    return (
      <MailDialog
        titel={t('mail.vertragTitel', { nummer: w.nummer })}
        vorlage={{
          an: w.email ?? '',
          betreff: ts(mitR ? `${m}.betreffMitRechnung` : `${m}.betreff`, { nummer: w.nummer }),
          text: ts(mitR ? `${m}.textMitRechnung` : `${m}.text`, {
            anrede: mailAnrede(ts, w.name),
            absender: ich?.name ?? '',
            betrag,
          }),
          sprache: kundenSprache(w.sprache),
          art: 'werkvertrag',
          kontakt_id: w.kontaktId,
          bezug_tabelle: 'werkvertraege',
          bezug_id: w.id,
          ...(w.projektId ? { projekt_id: w.projektId } : {}),
          ...(w.offerteId ? { offerte_id: w.offerteId } : {}),
        }}
        dateien={dateien}
        onSchliessen={onSchliessen}
        onGesendet={onGesendet}
      />
    )
  }

  return (
    <Dialog
      open
      onOpenChange={(offen) => {
        if (!offen) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t(ab ? 'werkvertraege.senden.titelAb' : 'werkvertraege.senden.titel')}
        beschreibung={`${w.name} · ${w.email ?? t('werkvertraege.senden.keineMail')}`}
        fuss={
          <>
            <Button variant="secondary" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button laedt={laeuft} disabled={!w.email} onClick={() => void vorbereiten()}>
              <Mail />
              {t('werkvertraege.senden.weiter')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-sm">
          {!vorlagePasst(w) && (
            <p role="alert" className="bg-warn-soft text-warn rounded-md p-3">
              {t('werkvertraege.vorlagePasstNicht')}
            </p>
          )}
          <p className="flex items-center gap-2">
            <FileText className="text-muted-foreground size-4" />
            {t(ab ? 'werkvertraege.senden.ab' : 'werkvertraege.senden.vertrag', {
              sprache: w.sprache === 'fr' ? 'Français' : 'Deutsch',
            })}
          </p>
          {/* Früher vier Häkchen zum Abhaken; jetzt zeigt die Liste, was fehlt (Chris 1.1.2027: eine gemeinsame Liste). */}
          <div className="bg-muted/40 flex flex-col gap-2 rounded-md p-3">
            <p className="flex items-center gap-2 text-xs font-medium">
              <ListChecks className="text-muted-foreground size-4" />
              {t('werkvertraege.senden.pruefen')}
            </p>
            <ul className="flex flex-col gap-1.5">
              {PRUEFPUNKTE.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  {fehlt[p] ? (
                    <CircleAlert aria-hidden="true" className="text-warn mt-0.5 size-4 shrink-0" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" className="text-ok mt-0.5 size-4 shrink-0" />
                  )}
                  <span className="flex flex-col gap-0.5">
                    <span>
                      {t(`werkvertraege.senden.punkt.${p}`, {
                        nummer: w.offerteNummer ?? '',
                        sprache: w.sprache === 'fr' ? 'Français' : 'Deutsch',
                      })}
                    </span>
                    {fehlt[p] && <span className="text-warn text-xs">{t(`werkvertraege.senden.fehlt.${p}`)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <label className="flex items-start gap-2">
            <Checkbox
              checked={mitRechnung}
              disabled={!moeglich.ok}
              onCheckedChange={(an) => {
                setMitRechnung(an === true)
              }}
            />
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <Receipt className="text-muted-foreground size-4" />
                {t('werkvertraege.senden.rechnung', { betrag })}
              </span>
              <span className="text-muted-foreground text-xs">
                {t(`werkvertraege.senden.grund.${moeglich.grund}`, { nummer: w.anzahlung?.rechnungNr ?? '' })}
              </span>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <Checkbox
              checked={!!unterschrift && mitUnterschrift}
              disabled={!unterschrift}
              onCheckedChange={(an) => {
                setMitUnterschrift(an === true)
              }}
            />
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <PenLine className="text-muted-foreground size-4" />
                {t('werkvertraege.senden.mitUnterschrift')}
              </span>
              <span className="text-muted-foreground text-xs">
                {unterschrift === null
                  ? t('werkvertraege.senden.keineUnterschrift')
                  : t('werkvertraege.senden.unterschriftHinweis')}
              </span>
            </span>
          </label>
          {fehler && (
            <p role="alert" className="text-bad">
              {fehler}
            </p>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
