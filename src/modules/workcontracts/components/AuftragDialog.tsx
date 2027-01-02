import { ClipboardCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMandat } from '@/stores/mandat'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/schalter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { mitMwst, useMwst } from '@/hooks/useMwst'
import { formatChf, parseChf } from '@/lib/format'
import { sprachOptionen, wirksameSprache } from '@/lib/sprachen'
import { meldeFehler } from '@/services/fehler'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useSprachen } from '@/stores/sprachen'
import {
  useAuftragsOfferte,
  useStandorte,
  useVertragAenderung,
  useVertragFreigabe,
  useWerkvertragEinstellung,
} from '../hooks/useWerkvertraege'
import { vorschlagGegenstand, vorschlagMaterial } from '../lib/vertragInhalt'
import { optionenVorschlag } from '../lib/gewerke'
import { aufteilen } from '../lib/positionen'
import { berechneZahlungsplan, eigeneTranchen, ratenGueltig, ratenStart, vorschlagKondition } from '../lib/zahlungsplan'
import { erstelleAuftrag, setzeVertragStatus, vorbereiteAuftrag } from '../services/werkvertraege'
import type { AuftragsOfferte, EigeneRate, KonditionTranche, VertragAngaben } from '../types'
import { VertragFelder } from './VertragFelder'
import { ZahlungWahl } from './ZahlungWahl'

function heute(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function tranchenAus(eigenschaften: Record<string, unknown> | undefined): KonditionTranche[] {
  const roh = eigenschaften?.tranchen
  return Array.isArray(roh) ? (roh as KonditionTranche[]) : []
}

/** Formular, sobald die Offerte geladen ist (Startwerte hängen von ihr ab). */
function Formular({ o, onSchliessen }: { o: AuftragsOfferte; onSchliessen: (vertrag: string | null) => void }) {
  const { t } = useTranslation()
  const satz = useMwst()
  const standorte = useStandorte()
  const halora = useMandat((z) => z.aktiv) === 'halora'
  const konditionen = useAuswahl('zahlungskondition')
  const einstellung = useWerkvertragEinstellung().data
  // Bearbeiten: Werte des bestehenden Vertrags; neu: Vorschläge aus Offerte und Einstellung.
  const alt = o.vertrag
  // Der Kunde hat unterschrieben: In einem Mandat mit Zeichnenden ändern Preis und Zahlungsbedingung nur sie
  // (Chris, 2.1.2027); die Datenbank prüft dasselbe.
  const freigabe = useVertragFreigabe(alt?.unterschrieben ? (alt.id ?? null) : null)
  const festHinweis =
    !alt?.unterschrieben || !freigabe.data?.regel ? null : freigabe.data.darf ? 'zeichner' : 'gesperrt'
  const [standortId, setStandortId] = useState(o.standortId ?? '')
  // Die Sprache folgt dem Standort (Bulle FR, Muri DE), bis man sie selbst wählt.
  const [sprache, setSprache] = useState<'de' | 'fr' | null>(null)
  const [kondition, setKondition] = useState(
    alt?.angaben.zahlung?.kondition ??
      vorschlagKondition(o, {
        pv: einstellung?.kondition_pv ?? 'normal',
        batterie: einstellung?.kondition_batterie ?? 'normal',
      }),
  )
  const [anzahlung, setAnzahlung] = useState(
    alt?.angaben.zahlung?.anzahlung_rappen ? formatChf(alt.angaben.zahlung.anzahlung_rappen) : '',
  )
  const [raten, setRaten] = useState<EigeneRate[]>(alt?.angaben.zahlung?.raten ?? [])
  // Die Zahlung steht oben (eigene Felder), darum nicht in den Angaben.
  const [angaben, setAngaben] = useState<VertragAngaben>(() => {
    const kopie = { ...alt?.angaben }
    delete kopie.zahlung
    // Neuer Vertrag: Optionen der gewählten Variante schon angehakt (Prüfrunde 5, S2).
    if (!alt) {
      const vorschlag = optionenVorschlag(o, o.positionen ?? [])
      if (vorschlag.length) kopie.gewaehlt = vorschlag
    }
    return kopie
  })
  const [wert, setWert] = useState(
    alt?.betragRappen ? formatChf(alt.betragRappen) : o.betragRappen ? formatChf(mitMwst(o.betragRappen, satz)) : '',
  )
  const [datum, setDatum] = useState(alt?.unterzeichnet ?? heute())
  const [mitVertrag, setMitVertrag] = useState(true)
  // Chris 1.1.2027: Projekt, Datum und Raten erst mit der Unterschrift. Ohne Häkchen wird der Werkvertrag nur
  // vorbereitet; hat der Kunde schon unterschrieben (Papier), gilt das eingetragene Datum.
  const [schonUnterschrieben, setSchonUnterschrieben] = useState(!!alt?.unterzeichnet)
  const [fehler, setFehler] = useState<string | null>(null)
  const standort = standorte.data?.find((s) => s.id === standortId)
  // Halora bietet nur Deutsch an: Der Vertrag entsteht dann immer deutsch, was auch am Standort oder an der Offerte steht.
  const kundenSprachen = useSprachen((z) => z.kunden)
  const spracheJetzt = wirksameSprache(sprache ?? (standort?.sprache === 'fr' ? 'fr' : o.sprache), kundenSprachen)
  const rappen = parseChf(wert)
  const anzahlungRappen = kondition === 'anzahlung' ? parseChf(anzahlung) : null
  const tranchen =
    kondition === 'eigene'
      ? ratenGueltig(raten)
        ? eigeneTranchen(raten)
        : []
      : tranchenAus(konditionen.finde(kondition)?.eigenschaften)
  // Werkvertrag (nicht Auftragsbestätigung): der Kunde unterschreibt ihn noch.
  const istWerkvertrag = mitVertrag && angaben.art !== 'auftragsbestaetigung'
  const nurVorbereiten = istWerkvertrag && !schonUnterschrieben
  const vorschau = rappen
    ? berechneZahlungsplan(
        rappen,
        tranchen,
        spracheJetzt,
        nurVorbereiten ? heute() : datum || heute(),
        null,
        anzahlungRappen,
      )
    : []
  const fuerVorschlag = {
    kwp: o.kwp,
    anzahlModule: o.anzahlModule,
    batterie: o.batterie,
    wechselrichter: o.wechselrichter ?? null,
    titel: o.titel ?? null,
    sprache: spracheJetzt,
    objekt: { strasse: null, plz: null, ort: o.ort ?? null },
  }

  const speichern = useVertragAenderung(async () => {
    const gemeinsam = {
      standort_id: standortId,
      sprache: spracheJetzt,
      kondition,
      vertragswert_rappen: rappen ?? 0,
      anzahlung_rappen: anzahlungRappen,
      raten: kondition === 'eigene' ? raten : null,
      angaben,
    }
    if (nurVorbereiten) return vorbereiteAuftrag(o.id, gemeinsam)
    const vertrag = await erstelleAuftrag(o.id, { ...gemeinsam, unterzeichnet_am: datum, werkvertrag: mitVertrag })
    // Neu auf Papier unterschrieben: der Vertrag steht gleich auf «Unterschrieben».
    if (istWerkvertrag && vertrag && !alt?.unterschrieben)
      await setzeVertragStatus(vertrag, 'unterschrieben', { datum })
    return vertrag
  })

  async function absenden() {
    setFehler(null)
    if (!standortId || !rappen || (!nurVorbereiten && !datum)) {
      setFehler(t('werkvertraege.auftrag.pflicht'))
      return
    }
    if (kondition === 'anzahlung' && !anzahlungRappen) {
      setFehler(t('werkvertraege.auftrag.anzahlungFehlt'))
      return
    }
    if (kondition === 'eigene' && !ratenGueltig(raten)) {
      setFehler(t('fachfehler.auftrag_raten_summe'))
      return
    }
    try {
      const vertrag = await speichern.mutateAsync(undefined)
      melde(
        'ok',
        zweisprachig(nurVorbereiten ? 'werkvertraege.auftrag.vorbereitet' : 'werkvertraege.auftrag.erstellt', {
          nummer: o.nummer,
        }),
      )
      onSchliessen(mitVertrag && vertrag ? vertrag : null)
    } catch (f) {
      const s = fachFehlerSchluessel(f)
      if (!s) meldeFehler(f, 'werkvertraege.auftrag')
      setFehler(t(s ?? 'fachfehler.allgemein'))
    }
  }

  return (
    <DialogInhalt
      titel={t(alt ? 'werkvertraege.auftrag.bearbeiten' : 'werkvertraege.auftrag.titel')}
      beschreibung={`${o.nummer} · ${o.name}`}
      fuss={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              onSchliessen(null)
            }}
          >
            {t('allgemein.abbrechen')}
          </Button>
          <Button laedt={speichern.isPending} onClick={() => void absenden()}>
            <ClipboardCheck />
            {t(
              alt
                ? 'werkvertraege.auftrag.speichern'
                : nurVorbereiten
                  ? 'werkvertraege.auftrag.vorbereiten'
                  : 'werkvertraege.auftrag.erstellen',
            )}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void absenden()
        }}
      >
        {festHinweis && (
          <p className="bg-warn-soft text-warn rounded-lg px-3 py-2 text-sm" role="status">
            {t(`werkvertraege.auftrag.fest.${festHinweis}`, { namen: (freigabe.data?.freigeber ?? []).join(', ') })}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Feld id="auftrag-standort" label={t('werkvertraege.auftrag.standort')} pflicht>
            <Auswahl
              id="auftrag-standort"
              value={standortId}
              onValueChange={setStandortId}
              optionen={(standorte.data ?? [])
                // Halora hat keinen Standort Bulle (Chris 15.12.2026); ist die Offerte schon dort, bleibt er wählbar
                // (Prüfrunde 5, S9).
                .filter((s) => !halora || s.kuerzel !== 'bulle' || s.id === standortId)
                .map((s) => ({ wert: s.id, text: s.name }))}
            />
          </Feld>
          {kundenSprachen.length > 1 && (
            <Feld id="auftrag-sprache" label={t('werkvertraege.auftrag.sprache')}>
              <Auswahl
                id="auftrag-sprache"
                value={spracheJetzt}
                onValueChange={(v) => {
                  setSprache(v === 'fr' ? 'fr' : 'de')
                }}
                optionen={sprachOptionen(kundenSprachen)}
              />
            </Feld>
          )}
          <Feld
            id="auftrag-wert"
            label={t('werkvertraege.auftrag.wert')}
            {...(o.betragRappen
              ? { hinweis: t('werkvertraege.auftrag.wertHinweis', { betrag: formatChf(o.betragRappen), satz }) }
              : {})}
            pflicht
          >
            <Input
              id="auftrag-wert"
              inputMode="decimal"
              value={wert}
              onChange={(e) => {
                setWert(e.target.value)
              }}
            />
          </Feld>
          {!nurVorbereiten && (
            <Feld id="auftrag-datum" label={t('werkvertraege.auftrag.datum')} pflicht>
              <Input
                id="auftrag-datum"
                type="date"
                value={datum}
                max={heute()}
                onChange={(e) => {
                  setDatum(e.target.value)
                }}
              />
            </Feld>
          )}
        </div>
        {istWerkvertrag && (
          <div className="flex flex-col gap-1">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={schonUnterschrieben}
                disabled={!!alt?.unterzeichnet}
                onCheckedChange={(an) => {
                  setSchonUnterschrieben(an === true)
                }}
              />
              {t('werkvertraege.auftrag.schonUnterschrieben')}
            </label>
            {nurVorbereiten && (
              <p className="text-muted-foreground text-xs">{t('werkvertraege.auftrag.erstMitUnterschrift')}</p>
            )}
          </div>
        )}
        <AkteAbschnitt titel={t('werkvertraege.auftrag.zahlung')}>
          <ZahlungWahl
            zurWahl={einstellung?.konditionen ?? ['normal', '70_30', 'eigene']}
            maxRaten={einstellung?.max_raten ?? 4}
            kondition={kondition}
            anzahlung={anzahlung}
            raten={raten}
            vorschau={vorschau}
            onKondition={(k) => {
              // «Eigene Raten» startet mit der bisher gewählten Vorlage, damit man nur anpasst.
              if (k === 'eigene' && raten.length === 0) {
                setRaten(ratenStart(tranchenAus(konditionen.finde(kondition)?.eigenschaften), spracheJetzt))
              }
              setKondition(k)
            }}
            onAnzahlung={setAnzahlung}
            onRaten={setRaten}
          />
        </AkteAbschnitt>
        {mitVertrag && (
          <AkteAbschnitt titel={t('werkvertraege.auftrag.imVertrag')}>
            <VertragFelder
              angaben={angaben}
              vorschlag={{
                gegenstand: vorschlagGegenstand(
                  fuerVorschlag,
                  aufteilen(o.positionen ?? [], angaben.gewaehlt).bestellt,
                ),
                material: vorschlagMaterial(fuerVorschlag),
              }}
              positionen={o.positionen ?? []}
              onChange={setAngaben}
            />
          </AkteAbschnitt>
        )}
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={mitVertrag}
            onCheckedChange={(an) => {
              setMitVertrag(an === true)
            }}
          />
          {t('werkvertraege.auftrag.mitVertrag')}
        </label>
        {fehler && (
          // Die Meldung steht unten im langen Fenster: hinführen, sonst sieht man nach «Speichern» nichts.
          <p
            role="alert"
            className="text-bad text-sm"
            ref={(el) => {
              el?.scrollIntoView({ block: 'nearest' })
            }}
          >
            {fehler}
          </p>
        )}
      </form>
    </DialogInhalt>
  )
}

/**
 * «Auftrag erstellen» (V232) und «Vertrag bearbeiten»: Standort, Sprache, Vertragswert inkl. MWST, Zahlungsbedingung
 * per Klick (mit Vorschau des Zahlungsplans) und was im Vertrag steht. Ein Werkvertrag wird zuerst nur vorbereitet;
 * Projekt, Zahlungsplan und «angenommen» kommen mit der Unterschrift (Chris 1.1.2027). Hat der Kunde schon auf
 * Papier unterschrieben, oder ist es eine Auftragsbestätigung, legt Speichern mit dem Datum alles gleich an.
 */
export default function AuftragDialog({
  offerteId,
  onSchliessen,
}: {
  offerteId: string
  onSchliessen: (vertrag: string | null) => void
}) {
  const { t } = useTranslation()
  const offerte = useAuftragsOfferte(offerteId)
  return (
    <Dialog
      open
      onOpenChange={(offen) => {
        if (!offen) onSchliessen(null)
      }}
    >
      {offerte.data ? (
        <Formular o={offerte.data} onSchliessen={onSchliessen} />
      ) : (
        <DialogInhalt titel={t('werkvertraege.auftrag.titel')}>
          {offerte.isPending ? (
            <Skelett className="h-64" />
          ) : (
            <p className="text-muted-foreground text-sm">{t('werkvertraege.auftrag.keineOfferte')}</p>
          )}
        </DialogInhalt>
      )}
    </Dialog>
  )
}
