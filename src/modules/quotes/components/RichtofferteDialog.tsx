import { useQuery } from '@tanstack/react-query'
import { FileCheck2, FileText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { Fehlerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { useMwst } from '@/hooks/useMwst'
import i18n from '@/i18n'
import { formatDatum } from '@/lib/format'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useAnmeldung } from '@/stores/anmeldung'
import { useMandat } from '@/stores/mandat'
import { useOffertAenderung } from '../hooks/useOfferten'
import {
  checkliste,
  eingabeAusLead,
  moduleAusFlaeche,
  richtofferteFehler,
  rechneRichtofferte,
  richtofferteVarianten,
  speicherAusVerbrauch,
  type RoEingabe,
} from '../lib/richtofferte'
import { setzeAngaben } from '../services/ablauf'
import { legeOfferteAn, legePdfAb, markiereRichtofferte } from '../services/offerten'
import {
  ladeOffertNummer,
  ladeRichtofferteAbsender,
  ladeRichtofferteGrundlage,
  ladeRichtoffertePreise,
  ladeRichtofferteTermin,
} from '../services/richtofferte'
import { richtoffertePdf } from '../services/richtoffertePdf'
import type { Eingang } from '../types'
import { RichtofferteAngaben } from './RichtofferteAngaben'
import { RichtofferteErgebnis } from './RichtofferteErgebnis'
import { kundenSprache } from '@/stores/sprachen'

/**
 * «Richtofferte erstellen» (Chris 27.12.2026, Logik aus «Richtofferten Halora»): Dimension Work rechnet aus Dach,
 * Verbrauch und echten Eturnity-Preisen, Andy prüft Zeilen, Annahmen und Checkliste, dann entsteht die Offerte mit
 * dem PDF. Gesendet wird erst aus der Offerte über «Per Mail senden» (Ausgangskorb, Regel 6).
 */
export default function RichtofferteDialog({
  eintrag: e,
  onSchliessen,
  onOffertOeffnen,
}: {
  eintrag: Eingang
  onSchliessen: () => void
  onOffertOeffnen: (id: string, standort: 'muri' | 'bulle') => void
}) {
  const { t } = useTranslation()
  const mwst = useMwst()
  const mandant = useMandat((z) => z.aktiv)
  const ich = useAnmeldung((z) => z.ich)
  const daten = useQuery({
    queryKey: ['richtofferte', e.id],
    queryFn: async () => {
      const [grundlage, preise] = await Promise.all([ladeRichtofferteGrundlage(e.id), ladeRichtoffertePreise()])
      return { grundlage, preise }
    },
    staleTime: 5 * 60_000,
  })
  // Eigene Änderungen von Andy; bis dahin gilt der Vorschlag aus dem Lead.
  const [eigene, setEigene] = useState<RoEingabe | null>(null)
  const [unabhaengigkeit, setUnabhaengigkeit] = useState('')
  // «Termin vor Ort ab» schlägt der Kalender vor (erster freier Termin von Chris oder Loris, Chris 28.12.2026);
  // null = noch nicht angefasst, dann gilt der Vorschlag. Fehlt die Funktion (Cloud noch alt), bleibt das Feld leer.
  const [eigenerTermin, setTerminAb] = useState<string | null>(null)
  const termin = useQuery({
    queryKey: ['richtofferte-termin'],
    queryFn: ladeRichtofferteTermin,
    staleTime: 5 * 60_000,
    retry: false,
  })
  const vorschlagTermin = termin.data
    ? new Date(termin.data.beginn).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
    : ''
  const terminAb = eigenerTermin ?? vorschlagTermin
  const [annahmen, setAnnahmen] = useState<string | null>(null)
  // Andy muss das PDF einmal gesehen haben; das merkt der Dialog selbst (früher ein Häkchen ohne Prüfung, M7).
  const [pdfGesehen, setPdfGesehen] = useState(false)
  const [laeuft, setLaeuft] = useState<'pdf' | 'anlegen' | null>(null)

  const leerLead = {
    flaecheM2: null,
    ertragKwh: null,
    verbrauchKwh: null,
    gebaeudeart: null,
    interesse: [],
    heizung: null,
  }
  const eingabe = eigene ?? (daten.data ? eingabeAusLead(daten.data.grundlage ?? leerLead, mwst) : null)

  const ergebnis =
    eingabe && daten.data ? rechneRichtofferte(eingabe, daten.data.preise.preise, daten.data.preise.regeln) : null
  const varianten =
    eingabe && daten.data ? richtofferteVarianten(eingabe, daten.data.preise.preise, daten.data.preise.regeln) : []
  const sprache = kundenSprache(daten.data?.grundlage?.sprache ?? e.sprache)
  const tk = i18n.getFixedT(sprache)
  const vorschlagAnnahmen = ergebnis ? ergebnis.annahmen.map((a) => tk(a.k, a.w ?? {})).join('\n') : ''
  const punkte = eingabe && ergebnis ? checkliste(eingabe, ergebnis) : []
  const eingabeFehler = eingabe && daten.data ? richtofferteFehler(eingabe, daten.data.preise.regeln) : null
  // Auch nur Wärmepumpe, Dach oder Klima als Richtpreis ist eine Richtofferte (Prüfung 1.1.2027: «kann nur Solar»).
  const leer =
    !ergebnis || (ergebnis.exklRappen <= 0 && !ergebnis.optionen.some((o) => o.richtwert)) || eingabeFehler !== null

  async function pdf(nummer: string): Promise<Uint8Array> {
    if (!eingabe || !ergebnis || !daten.data?.grundlage || !ich) throw new Error('Richtofferte unvollständig')
    const absender = await ladeRichtofferteAbsender(mandant, e.standort, ich)
    const kicker = [
      eingabe.solar && ergebnis.kwp > 0 ? 'photovoltaik' : null,
      ergebnis.speicherKwh > 0 ? 'speicher' : null,
      eingabe.ladestation ? 'ladestation' : null,
      eingabe.klima ? 'klima' : null,
      eingabe.wp !== 'keine' ? 'waermepumpe' : null,
      eingabe.dach !== 'keine' ? 'dach' : null,
    ].flatMap((x) => (x ? [tk(`offerten.ro.kicker.${x}`)] : []))
    return richtoffertePdf(
      {
        nummer,
        datum: new Date(),
        kunde: daten.data.grundlage,
        absender,
        ergebnis,
        mwstProzent: mwst,
        unabhaengigkeit,
        annahmen: (annahmen ?? vorschlagAnnahmen).split('\n'),
        kicker,
        terminAb: terminAb ? formatDatum(terminAb) : null,
        auswahl: {
          solar: eingabe.solar && ergebnis.kwp > 0,
          waermepumpe: eingabe.waermepumpe,
          ladestation: eingabe.ladestation,
        },
        terminVereinbart: e.terminAm ? formatDatum(e.terminAm) : null,
        varianten: varianten.map((v) => ({ k: v.k, titel: tk(v.titel.k), ergebnis: v.ergebnis })),
      },
      tk,
    )
  }

  const anlegen = useOffertAenderung(async () => {
    if (!ergebnis || !daten.data?.grundlage) throw new Error('Richtofferte unvollständig')
    const id = await legeOfferteAn({
      verkaufschance_id: e.id,
      titel: tk('offerten.ro.pdf.titel'),
      ...(ergebnis.exklRappen > 0 ? { betrag_rappen: ergebnis.exklRappen } : {}),
      ...(ergebnis.kwp > 0 ? { leistung_kwp: ergebnis.kwp, anzahl_module: ergebnis.module } : {}),
      ...(ergebnis.speicherKwh > 0 ? { batterie: `${ergebnis.speicherKwh} kWh` } : {}),
    })
    // Im Kundenportal ist sie damit ein Richtpreis: nicht bestellbar, mit «Termin anfragen».
    await markiereRichtofferte(
      id,
      ergebnis.investitionRappen > 0
        ? {
            investition_rappen: ergebnis.investitionRappen,
            von_rappen: ergebnis.bandbreite[0],
            bis_rappen: ergebnis.bandbreite[1],
            termin_ab: terminAb || null,
          }
        : undefined,
    )
    // Varianten in die Offerte (Chris 1.1.2027); gewählt ist die angekreuzte, vollständige.
    if (varianten.length > 1)
      await setzeAngaben(id, {
        varianten: varianten.map((v) => ({
          k: v.k,
          titel: tk(v.titel.k),
          betragRappen: v.ergebnis.exklRappen,
          kwp: v.ergebnis.kwp || null,
          batterie: v.ergebnis.speicherKwh > 0 ? `${v.ergebnis.speicherKwh} kWh` : null,
          text: null,
          quelle: 'richtofferte',
          // Prüfrunde 6 (K5-04): dieselben Beträge wie im PDF («Ihre Investition» nach Förderung, Bandbreite),
          // damit das Portal nicht einen eigenen Betrag aus «exkl. MWST» rechnet.
          investitionRappen: v.ergebnis.investitionRappen,
          vonRappen: v.ergebnis.bandbreite[0],
          bisRappen: v.ergebnis.bandbreite[1],
        })),
        variante: varianten.at(-1)?.k ?? null,
      })
    const nummer = await ladeOffertNummer(id)
    const bytes = await pdf(nummer)
    const name = `${tk('offerten.ro.pdf.titel')}_${nummer}_${daten.data.grundlage.name}.pdf`.replace(/[^\w.\- ]+/g, '_')
    await legePdfAb({ id, kontaktId: e.kontaktId }, new File([bytes as BlobPart], name, { type: 'application/pdf' }))
    return id
  })

  async function zeigePdf() {
    setLaeuft('pdf')
    try {
      const bytes = await pdf(t('offerten.ro.entwurf'))
      window.open(URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })), '_blank', 'noopener')
      setPdfGesehen(true)
    } catch (f) {
      meldeFehler(f, 'offerten.richtofferte')
    } finally {
      setLaeuft(null)
    }
  }

  async function erstelle() {
    setLaeuft('anlegen')
    try {
      const id = await anlegen.mutateAsync(undefined)
      melde('ok', zweisprachig('offerten.ro.angelegt'))
      onOffertOeffnen(id, e.standort ?? 'muri')
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'offerten.richtofferte')
      melde('kritisch', zweisprachig(s ?? 'fachfehler.allgemein'))
    } finally {
      setLaeuft(null)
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
        art="seite"
        breite="breit"
        titel={t('offerten.ro.titel', { name: e.name })}
        beschreibung={t('offerten.ro.beschreibung')}
        fuss={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!pdfGesehen && !leer && (
              <span className="text-muted-foreground text-xs">{t('offerten.ro.erstCheckliste')}</span>
            )}
            <Button variant="secondary" disabled={leer} laedt={laeuft === 'pdf'} onClick={() => void zeigePdf()}>
              <FileText />
              {t('offerten.ro.pdfAnsehen')}
            </Button>
            <Button disabled={leer || !pdfGesehen} laedt={laeuft === 'anlegen'} onClick={() => void erstelle()}>
              <FileCheck2 />
              {t('offerten.ro.anlegen')}
            </Button>
          </div>
        }
      >
        {daten.isError ? (
          <Fehlerzustand details={String(daten.error)} onNochmal={() => void daten.refetch()} />
        ) : !eingabe || !ergebnis || !daten.data ? (
          <p className="text-muted-foreground text-sm">{t('offerten.ro.laedt')}</p>
        ) : (
          <div className="flex flex-col">
            {!daten.data.grundlage?.flaecheM2 && (
              <p className="bg-info-soft text-info mb-3 rounded-md p-3 text-sm">{t('offerten.ro.ohneDach')}</p>
            )}
            <RichtofferteAngaben
              e={eingabe}
              setze={(teil) => {
                setEigene({ ...eingabe, ...teil })
              }}
              vorschlagModule={moduleAusFlaeche(eingabe, daten.data.preise.regeln)}
              vorschlagSpeicher={speicherAusVerbrauch(eingabe)}
              unabhaengigkeit={unabhaengigkeit}
              setzeUnabhaengigkeit={setUnabhaengigkeit}
              terminAb={terminAb}
              setzeTerminAb={setTerminAb}
              terminVorschlag={eigenerTermin === null && termin.data ? termin.data : null}
            />
            {eingabeFehler && (
              <p role="alert" className="bg-bad-soft text-bad mb-3 rounded-md p-3 text-sm">
                {t(eingabeFehler)}
              </p>
            )}
            <RichtofferteErgebnis r={ergebnis} quellen={daten.data.preise} varianten={varianten} />
            <AkteAbschnitt titel={t('offerten.ro.annahmen')}>
              <Textarea
                aria-label={t('offerten.ro.annahmen')}
                rows={5}
                value={annahmen ?? vorschlagAnnahmen}
                onChange={(ev) => {
                  setAnnahmen(ev.target.value)
                }}
              />
              <p className="text-muted-foreground pt-1 text-xs">{t('offerten.ro.annahmenHinweis')}</p>
            </AkteAbschnitt>
            <AkteAbschnitt titel={t('offerten.ro.checkliste')}>
              <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-5 text-sm">
                {punkte.map((p) => (
                  <li key={p}>{t(p)}</li>
                ))}
              </ul>
            </AkteAbschnitt>
          </div>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
