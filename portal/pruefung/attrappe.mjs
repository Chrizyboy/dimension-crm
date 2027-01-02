// Ersatz für die Edge Function «portal», nur zum Entwickeln und für die Browser-Tests. Erfundene Daten, nie echte
// Kunden. Hält sich an den Vertrag in docs/kundenportal.md: gleiche Aktionen, gleiche Antworten, gleiche Fehler.
import http from 'node:http'

import { anfrageAktion, anfrageSicht, richtAn } from './attrappeAnfrage.mjs'
import { belegDaten } from './attrappeBeleg.mjs'
import { portraitSicht } from './attrappePortrait.mjs'
import { anlageSicht, liveSicht } from './attrappeAnlage.mjs'
import { projektAn, projektSicht } from './attrappeProjekt.mjs'
import { rechnungAktion, rechnungenSicht } from './attrappeRechnungen.mjs'
import { terminAktion, terminAn, terminNeu, terminSicht } from './attrappeTermin.mjs'
import { speicherPut, uploadAktion, uploadSicht } from './attrappeUpload.mjs'
import { anhaengeVon, ergaenzungAktion, maengelSicht, protokollSicht } from './attrappeErgaenzung.mjs'
import { variantenAktion, variantenAn, variantenSicht } from './attrappeVarianten.mjs'
import { gewerkAn, gewerkSicht } from './attrappeGewerk.mjs'
import {
  vertragAktion,
  vertragAn,
  vertragFassung,
  vertragSicht,
  vertragSpeicher,
  vertragZurueck,
} from './attrappeVertrag.mjs'
import { wahlAktion, wahlAn, wahlSicht } from './attrappeWahl.mjs'

export const SCHLUESSEL = 'nur-fuer-die-attrappe'
export const EMAIL = 'hans.meier@test.local'
export const CODE = '123456'
export const SMS_CODE = '654321'
const FASSUNG = '11111111-1111-4111-8111-111111111111'
const OFFERTE = '22222222-2222-4222-8222-222222222222'
const GEBAEUDE = '33333333-3333-4333-8333-333333333333'
const ARTEN = ['frage', 'nachricht', 'stoerung', 'mangel']
/** Erfundene Angaben der Firma, wie sie `portal_kontakt` aus den Einstellungen liefert. */
const KONTAKT = {
  firma: 'Halora Energie AG',
  adresse: 'Beispielweg 1, 5000 Probe',
  telefon: '+41 56 555 01 23',
  email: 'info@test.local',
  impressum: 'https://www.halora.test/impressum/',
  datenschutz: 'https://www.halora.test/datenschutz/',
}

/** Der Anfangszustand. `zaehler` zeigt den Tests, wie oft etwas wirklich ausgelöst wurde. */
const anfang = () => ({
  unterzeichnet: null,
  codeAngefordert: false,
  plan: false,
  vertragRaten: false,
  // Eine zweite Person muss mitunterschreiben; und: die angemeldete Person ist nur Mitunterzeichnerin.
  zweite: false,
  nurZeichner: false,
  zeichnung: null,
  gesperrt: false,
  anliegen: [],
  uploads: [],
  termin: null,
  terminBald: false,
  wahl: null,
  vertrag: null,
  projekt: null,
  // Zeit «Richtpreis liegt bereit»: muss hier stehen, sonst bleibt sie nach dem Zurücksetzen für den nächsten Test an.
  richt: null,
  protokollWeg: false,
  // Werte von jetzt zur Anlage: «an» oder «alt». Und: Die Ansprechperson hat ein Bild von sich hinterlegt.
  live: null,
  portrait: false,
  // Offene Punkte nach der Abnahme: «alle» oder «erledigt» (nur noch der erledigte).
  maengel: null,
  maengelHand: null,
  // Die Offerte (und die Richtofferte) hat mehrere Varianten; `gewaehlt` ist der Buchstabe oder nichts.
  varianten: null,
  // Die Offerte als Wärmepumpe, Klimaanlage oder Dachsanierung statt Solar (nur die Namen).
  gewerk: null,
  sprache: 'de',
  // Sprachen, die das Mandat anbietet (`einstellungen.sprachen`). Schalter /nur-deutsch blendet Französisch aus.
  sprachen: ['de', 'fr'],
  zaehler: {
    unterschreiben: 0,
    beleg: 0,
    abschluss: 0,
    code: 0,
    anliegen: 0,
    vorgaenge: 0,
    uploads: 0,
    abgelegt: 0,
    dokumente: 0,
    terminBestaetigen: 0,
    terminBestaetigt: 0,
    terminWunsch: 0,
    wunsch: 0,
    wunschGeaendert: 0,
    vertragVorbereitet: 0,
    vertragAbgelegt: 0,
    vertragFassungen: 0,
    vertragPdf: 0,
    rechnungGeoeffnet: 0,
    anfrage: 0,
    uploadGeoeffnet: 0,
    protokollGeoeffnet: 0,
    zurueckgezogen: 0,
    anhaenge: 0,
    rueckfrage: 0,
    varianteGewaehlt: 0,
    varianteGeoeffnet: 0,
  },
})

/** Zustand der Attrappe. */
export const welt = { sitzungen: new Set(), ...anfang() }

/** Setzt die Attrappe zurück (zwischen zwei Tests). */
export function zuruecksetzen() {
  welt.sitzungen.clear()
  Object.assign(welt, anfang())
  vertragZurueck()
}

function sicht() {
  // Vor dem ersten Termin (nur wenn ein Test das einschaltet) zeigt die Sicht Termin statt Offerte und Vertrag;
  // in der Zeit «Offerte bereit» (ebenso eingeschaltet) die Offerte zum Zusammenstellen.
  const { vertrag, dokument } = vertragSicht(welt)
  return gewerkSicht(
    welt,
    variantenSicht(welt, {
      ...grundSicht(),
      ...wahlSicht(welt, vertrag, dokument),
      ...terminSicht(welt),
      ...projektSicht(welt),
      ...anlageSicht(welt),
      ...liveSicht(welt),
      ...portraitSicht(welt),
      ...protokollSicht(welt),
      ...maengelSicht(welt),
      ...rechnungenSicht(welt),
      ...anfrageSicht(welt),
      // Nur zum Mitunterschreiben eingetragen: kein eigenes Vorhaben, nur der Vertrag.
      ...(welt.nurZeichner ? { vorgaenge: [], projekte: [], zahlungen: [], rechnungen: [] } : {}),
    }),
  )
}

function grundSicht() {
  const fertig = !!welt.unterzeichnet
  return {
    person: { anrede: 'Herr', vorname: 'Hans', nachname: 'Meier', firma: null, sprache: welt.sprache },
    zugang: { email: EMAIL, sprache: welt.sprache, geraete: welt.sitzungen.size },
    personen: [
      {
        objekt_id: GEBAEUDE,
        name: 'Hans Meier',
        rolle: 'eigentuemer',
        rolle_text: welt.sprache === 'fr' ? 'Propriétaire' : 'Eigentümerin oder Eigentümer',
        unterschreiben: true,
        ich: true,
        angemeldet: true,
      },
      {
        objekt_id: GEBAEUDE,
        name: 'Sandra Meier',
        rolle: 'mitbewohner',
        rolle_text: welt.sprache === 'fr' ? 'Cohabitant' : 'Mitbewohnerin oder Mitbewohner',
        unterschreiben: false,
        ich: false,
        angemeldet: false,
      },
    ],
    absender: 'Halora Energie',
    kontakt: KONTAKT,
    ansprechperson: { name: 'Loris Pisciotta', email: 'beratung@test.local' },
    anliegen: [...welt.anliegen].reverse().map((a) => ({ zu_id: null, ...a, anhaenge: anhaengeVon(welt, a.id) })),
    ...uploadSicht(welt),
    melden: [{ objekt_id: GEBAEUDE, stoerung: true, mangel: true }],
    gebaeude: [
      {
        id: GEBAEUDE,
        strasse: 'Sonnenweg 8',
        plz: '5630',
        ort: 'Muri',
        rolle: 'eigentuemer',
        unterschreiben: true,
        preise: true,
      },
    ],
    erledigt: [
      ...(fertig ? [{ art: 'vertrag_unterzeichnet', am: welt.unterzeichnet, text: 'Werkvertrag unterschrieben' }] : []),
      { art: 'offerte_bereit', am: '2027-01-14T09:00:00Z', text: 'Offerte für Sie bereitgestellt' },
      { art: 'termin_bestaetigt', am: '2027-01-12T13:00:00Z', text: 'Termin bei Ihnen zu Hause' },
    ],
    dokumente: [
      {
        id: FASSUNG,
        art: 'werkvertrag',
        titel: 'Werkvertrag H-2027-0042',
        fassung: 1,
        freigegeben_am: '2027-01-18T10:00:00Z',
        annahme_bis: '2027-02-17T22:59:59Z',
        offen: true,
        werklohn_rappen: 3845000,
        // Wie die Datenbank: Gegenstand und Raten stehen am Vertrag, auch bevor ein Projekt besteht.
        ...(welt.vertragRaten
          ? {
              gegenstand: 'Solaranlage 12.4 kWp mit Batteriespeicher 10 kWh',
              raten: [
                { text: 'Anzahlung 50 % bei Vertragsunterzeichnung', betrag_rappen: 1922500 },
                { text: '30 % vor Beginn der Arbeiten', betrag_rappen: 1153500 },
                { text: 'Schlusszahlung 20 % nach Inbetriebnahme', betrag_rappen: 769000 },
              ],
            }
          : {}),
        unterschrift: {
          stand: fertig ? (welt.zweite ? 'teil' : 'unterzeichnet') : 'offen',
          ich: fertig ? 'unterzeichnet' : 'offen',
          kann: !fertig,
          zeichnung: true,
          // Wohin der Code geht, und ob schon einer unterwegs ist (mit der Unterschrift dazu): wie in der Datenbank.
          ...(fertig
            ? {}
            : {
                code: {
                  kanal: 'sms',
                  an: '… 67',
                  gueltig_min: 10,
                  ...(welt.codeAngefordert
                    ? { offen_bis: new Date(Date.now() + 8 * 60000).toISOString(), zeichnung: welt.zeichnung }
                    : {}),
                },
              }),
          unterzeichner: [
            {
              name: 'Hans Meier',
              funktion: 'Eigentümer',
              am: welt.unterzeichnet,
              weg: fertig ? 'portal' : null,
              ich: true,
              zeichnung: fertig ? welt.zeichnung : null,
            },
            ...(welt.zweite
              ? [{ name: 'Petra Meier', funktion: 'Miteigentümerin', am: null, weg: null, ich: false }]
              : []),
          ],
          erklaerungen: {
            zustimmung: 'Ich habe den Werkvertrag und die Bedingungen gelesen und bin damit einverstanden.',
            berechtigung: 'Ich bin berechtigt, diesen Vertrag in der angegebenen Funktion abzuschliessen.',
          },
        },
      },
      {
        id: OFFERTE,
        art: 'offerte',
        titel: 'Offerte Solaranlage mit Speicher',
        fassung: 1,
        freigegeben_am: '2027-01-14T09:00:00Z',
        annahme_bis: '2027-02-13T22:59:59Z',
        offen: true,
        unterschrift: null,
      },
    ],
    vorgaenge: [
      fertig && !welt.zweite
        ? {
            id: 'v1',
            titel: 'Solaranlage mit Speicher',
            station: 3,
            phase: 'vorbereitung',
            satz: 'Ihr Auftrag ist bestätigt. Wir bereiten die Montage vor.',
            rueckmeldung: null,
            zustaendig: { name: 'Loris Pisciotta' },
            werkvertrag_id: 'wv1',
          }
        : {
            id: 'v1',
            titel: 'Solaranlage mit Speicher',
            station: 2,
            phase: 'vertrag_bereit',
            satz: 'Ihr Werkvertrag ist bereit.',
            rueckmeldung: { art: 'melden', am: '2027-01-21', spaetestens: true },
            zustaendig: { name: 'Loris Pisciotta' },
            werkvertrag_id: 'wv1',
          },
    ],
  }
}

/** Die Fassung, um die es gerade geht: der feste Werkvertrag oder der aus der Auswahl entstandene. */
const istVertrag = (id) => id === FASSUNG || (!!id && id === vertragFassung(welt))

/** Beantwortet eine Anfrage wie die Edge Function. */
export function antworte(schluessel, a) {
  if (schluessel !== SCHLUESSEL) return [401, { ok: false, fehler: 'schluessel' }]
  if (a.aktion === 'kontakt') return [200, { ok: true, kontakt: KONTAKT, sprachen: welt.sprachen }]
  if (a.aktion === 'code') return (welt.zaehler.code++, [200, { ok: true }])
  if (a.aktion === 'anmelden') {
    if (a.email !== EMAIL || a.code !== CODE || welt.gesperrt) return [401, { ok: false, fehler: 'code' }]
    const token = `tok_${Math.random().toString(36).slice(2).padEnd(24, 'x')}${Date.now()}`
    welt.sitzungen.add(token)
    return [200, { ok: true, token, gueltig_bis: new Date(Date.now() + 86_400_000).toISOString() }]
  }
  if (!welt.sitzungen.has(a.token) || welt.gesperrt) return [401, { ok: false, fehler: 'sitzung' }]
  if (a.aktion === 'abmelden') return (welt.sitzungen.delete(a.token), [200, { ok: true }])
  if (a.aktion === 'abmelden_alle') return (welt.sitzungen.clear(), [200, { ok: true }])
  if (a.aktion === 'sprache') {
    if (!welt.sprachen.includes(a.sprache)) return [400, { ok: false, fehler: 'sprache' }]
    welt.sprache = a.sprache
    return [200, { ok: true, sprache: a.sprache }]
  }
  const rechnung = rechnungAktion(welt, a, PORT)
  if (rechnung) return rechnung
  if (a.aktion === 'dokument') {
    // Der Vertrag aus der Auswahl ist das echte PDF, das der Portal-Server gezeichnet und abgelegt hat.
    if (a.fassung && a.fassung === vertragFassung(welt))
      return [
        200,
        {
          ok: true,
          titel: 'Werkvertrag',
          url: `http://127.0.0.1:${PORT}/storage/v1/object/sign/portal/${welt.vertrag.pfad}?token=x`,
        },
      ]
    return a.fassung === FASSUNG || a.fassung === OFFERTE
      ? [200, { ok: true, titel: 'Dokument', url: `http://127.0.0.1:${PORT}/datei/${a.fassung}.pdf` }]
      : [404, { ok: false, fehler: 'dokument' }]
  }
  if (a.aktion === 'beleg') {
    if (!istVertrag(a.fassung)) return [404, { ok: false, fehler: 'dokument' }]
    if (!welt.unterzeichnet) return [404, { ok: false, fehler: 'beleg' }]
    welt.zaehler.beleg++
    return [200, { ok: true, beleg: belegDaten(welt) }]
  }
  if (a.aktion === 'unterschrift_code') {
    if (!istVertrag(a.fassung)) return [404, { ok: false, fehler: 'dokument' }]
    if (a.zustimmung !== true || a.berechtigung !== true) return [400, { ok: false, fehler: 'erklaerung' }]
    if (welt.unterzeichnet) return [409, { ok: false, fehler: 'unterzeichnet' }]
    // Wie die Datenbank: ohne Unterschrift von Hand (Striche aus ganzen Zahlen im Feld 1000 × 400) kein Code.
    const striche = a.zeichnung?.striche
    const ok =
      Array.isArray(striche) &&
      striche.length > 0 &&
      striche.every(
        (s) =>
          Array.isArray(s) &&
          s.length >= 4 &&
          s.length % 2 === 0 &&
          s.every((n, i) => Number.isInteger(n) && n >= 0 && n <= (i % 2 ? 400 : 1000)),
      ) &&
      striche.reduce((n, s) => n + s.length / 2, 0) >= 8
    if (!ok) return [400, { ok: false, fehler: 'zeichnung' }]
    welt.zeichnung = { striche }
    welt.codeAngefordert = true
    return [200, { ok: true, kanal: 'sms', an: '… 67', gueltig_min: 10 }]
  }
  if (a.aktion === 'unterschreiben') {
    welt.zaehler.unterschreiben++
    if (!istVertrag(a.fassung)) return [404, { ok: false, fehler: 'dokument' }]
    // Dieselbe Anfrage zweimal gibt dieselbe Antwort, abgeschlossen wird genau einmal.
    if (welt.unterzeichnet) return [200, { ok: true, stand: 'unterzeichnet', unterzeichner: [] }]
    // «999999» steht für einen Code, der nicht mehr gilt (abgelaufen oder gesperrt).
    if (welt.codeAngefordert && a.code === '999999') {
      welt.codeAngefordert = false
      return [401, { ok: false, fehler: 'code_weg' }]
    }
    if (!welt.codeAngefordert || a.code !== SMS_CODE) return [401, { ok: false, fehler: 'code' }]
    welt.unterzeichnet = new Date().toISOString()
    welt.zaehler.abschluss++
    return [200, { ok: true, stand: welt.zweite ? 'teil' : 'unterzeichnet', unterzeichner: [] }]
  }
  if (a.aktion === 'anliegen') {
    welt.zaehler.anliegen++
    if (!ARTEN.includes(a.was)) return [400, { ok: false, fehler: 'art' }]
    if (typeof a.text !== 'string' || a.text.trim().length < 2) return [400, { ok: false, fehler: 'text' }]
    // Dieselbe Kennung zweimal: dieselbe Antwort, aber kein zweiter Vorgang.
    let eintrag = welt.anliegen.find((x) => x.id === a.id)
    if (!eintrag) {
      const service = a.was === 'stoerung' || a.was === 'mangel'
      eintrag = {
        id: a.id,
        art: a.was,
        text: a.text.trim(),
        am: new Date().toISOString(),
        fassung_id: a.fassung ?? null,
        objekt_id: a.objekt ?? null,
        ich: true,
        von: 'Hans Meier',
        stand: 'offen',
        nummer: service ? `S-2027-00${welt.anliegen.length + 1}` : null,
        termin_am: null,
        rueckmeldung_bis: '2027-01-21',
        ueberfaellig: false,
        antwort: null,
        beantwortet_am: null,
        beantwortet_von: null,
      }
      welt.anliegen.push(eintrag)
      welt.zaehler.vorgaenge++
    }
    return [200, { ok: true, rueckmeldung_bis: eintrag.rueckmeldung_bis, nummer: eintrag.nummer }]
  }
  if (a.aktion === 'upload_beginnen' || a.aktion === 'upload_abschliessen') return uploadAktion(welt, a, PORT)
  const ergaenzung = ergaenzungAktion(welt, a, PORT)
  if (ergaenzung) return ergaenzung
  const variante = variantenAktion(welt, a, PORT)
  if (variante) return variante
  if (a.aktion === 'termin_bestaetigen' || a.aktion === 'termin_verschieben') return terminAktion(welt, a)
  if (a.aktion === 'offerte_wunsch') return wahlAktion(welt, a)
  if (a.aktion === 'anfrage') return anfrageAktion(welt, a)
  if (a.aktion === 'vertrag_vorbereiten' || a.aktion === 'vertrag_freigeben' || a.aktion === 'vertrag_unterschrieben')
    return vertragAktion(welt, a, PORT, FASSUNG)
  return [200, { ok: true, sicht: sicht() }]
}

/** Für die Tests: Halora beantwortet die neueste Meldung (im CRM macht das die zuständige Person). */
export function beantworte() {
  const a = welt.anliegen.at(-1)
  if (!a) return
  Object.assign(a, {
    stand: 'beantwortet',
    antwort: a.wunsch
      ? 'Gerne. Die angepasste Offerte finden Sie morgen hier im Portal.'
      : 'Ja, der Speicher ist im Preis enthalten.',
    beantwortet_am: new Date().toISOString(),
    beantwortet_von: 'Loris Pisciotta',
  })
}

export const PORT = Number(process.env.ATTRAPPE_PORT ?? 8799)

/** Startet die Attrappe als kleinen Server. Zusätzlich für die Tests: /zustand (lesen), /zuruecksetzen, /sperren, /antworten, /termin, /termin-neu, /offerte, /offerte-vertrag, /projekt und /projekt-fertig. */
export function starte() {
  return http
    .createServer(async (req, res) => {
      const sende = (status, daten, typ = 'application/json') => (
        res.writeHead(status, { 'content-type': typ }),
        res.end(typ === 'application/json' ? JSON.stringify(daten) : daten)
      )
      if (req.url === '/zustand') return sende(200, { ...welt, sitzungen: welt.sitzungen.size })
      if (req.url === '/zuruecksetzen') return (zuruecksetzen(), sende(200, { ok: true }))
      if (req.url === '/sperren') return ((welt.gesperrt = true), sende(200, { ok: true }))
      if (req.url === '/antworten') return (beantworte(), sende(200, { ok: true }))
      if (req.url === '/termin') return (terminAn(welt), sende(200, { ok: true }))
      if (req.url === '/termin-neu') return (terminNeu(welt), sende(200, { ok: true }))
      if (req.url === '/termin-bald') return ((welt.terminBald = true), sende(200, { ok: true }))
      if (req.url === '/offerte') return (wahlAn(welt), sende(200, { ok: true }))
      if (req.url === '/richtpreis') return (richtAn(welt), sende(200, { ok: true }))
      if (req.url === '/offerte-vertrag') return (vertragAn(welt), sende(200, { ok: true }))
      // Der Werkvertrag hat einen Zahlungsplan, verrechnet ist noch nichts.
      if (req.url === '/zahlungsplan') return ((welt.plan = true), sende(200, { ok: true }))
      if (req.url === '/vertrag-raten') return ((welt.vertragRaten = true), sende(200, { ok: true }))
      if (req.url === '/zweite-person') return ((welt.zweite = true), sende(200, { ok: true }))
      if (req.url === '/nur-zeichner') return ((welt.nurZeichner = true), sende(200, { ok: true }))
      if (req.url === '/projekt') return (projektAn(welt), sende(200, { ok: true }))
      if (req.url === '/projekt-fertig') return (projektAn(welt, 'fertig'), sende(200, { ok: true }))
      if (req.url === '/protokoll-weg') return ((welt.protokollWeg = true), sende(200, { ok: true }))
      if (req.url === '/maengel') return ((welt.maengel = 'alle'), sende(200, { ok: true }))
      if (req.url === '/varianten') return (variantenAn(welt), sende(200, { ok: true }))
      if (req.url.startsWith('/gewerk-'))
        return (
          gewerkAn(welt, { wp: 'waermepumpe', klima: 'klima', dach: 'dach' }[req.url.slice(8)]),
          sende(200, { ok: true })
        )
      if (req.url === '/nur-deutsch') return ((welt.sprachen = ['de']), (welt.sprache = 'de'), sende(200, { ok: true }))
      if (req.url === '/live') return ((welt.live = 'an'), sende(200, { ok: true }))
      if (req.url === '/live-alt') return ((welt.live = 'alt'), sende(200, { ok: true }))
      if (req.url === '/portrait') return ((welt.portrait = true), sende(200, { ok: true }))
      if (req.url === '/maengel-erledigt') return ((welt.maengel = 'erledigt'), sende(200, { ok: true }))
      if (req.url === '/maengel-hand') return ((welt.maengelHand = 'offen'), sende(200, { ok: true }))
      if (req.url === '/maengel-hand-erledigt') return ((welt.maengelHand = 'erledigt'), sende(200, { ok: true }))
      const vertrag = await vertragSpeicher(welt, req)
      if (vertrag)
        return vertrag.datei
          ? sende(200, vertrag.datei, vertrag.typ)
          : sende(vertrag.status, { ok: vertrag.status === 200 })
      if (req.url?.startsWith('/datei/')) return sende(200, '%PDF-1.4 Attrappe', 'application/pdf')
      const abgelegt = await speicherPut(welt, req)
      if (abgelegt) return sende(abgelegt, { ok: abgelegt === 200 })
      let text = ''
      for await (const teil of req) text += teil
      const [status, daten] = antworte(
        (req.headers.authorization ?? '').replace(/^Bearer\s+/i, ''),
        JSON.parse(text || '{}'),
      )
      sende(status, daten)
    })
    .listen(PORT, '127.0.0.1')
}
