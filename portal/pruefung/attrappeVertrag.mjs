// Teil der Attrappe: der Werkvertrag aus der Auswahl (Entscheid 0079). Hält sich an denselben Vertrag wie die Edge
// Function: «vorbereiten» nennt die Daten fürs PDF und einen Ablageort, die Datei kommt per PUT dorthin, «freigeben»
// macht daraus die Fassung zum Unterschreiben, «unterschrieben» nennt, was das unterschriebene PDF braucht.
// Alle Namen, Preise und die Unterschrift von «Max Muster» sind erfunden.
import { readFile } from 'node:fs/promises'

import { GRUND, OFFERTE, gehtZusammen, optionen } from './attrappeWahl.mjs'

const WERKVERTRAG = '55555555-5555-4555-8555-555555555555'
const ABLEGEN = '/storage/v1/object/upload/sign/portal/'
const LESEN = '/storage/v1/object/sign/'
export const FUER_HALORA = 'Max Muster'

/** Der «Speicher»: Pfad → Datei. Ausserhalb von `welt`, damit /zustand klein bleibt. */
const speicher = new Map()
/** Leert den Speicher (zwischen zwei Tests). */
export const vertragZurueck = () => speicher.clear()

/** Ein kleines, gültiges PDF mit einer leeren Seite: der fest hinterlegte Werkvertrag der Attrappe. */
function leeresPdf() {
  const teile = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]>>',
  ]
  let text = '%PDF-1.4\n'
  const stellen = teile.map((t, i) => {
    const stelle = text.length
    text += `${i + 1} 0 obj\n${t}\nendobj\n`
    return stelle
  })
  const xref = text.length
  text += `xref\n0 ${teile.length + 1}\n0000000000 65535 f \n`
  for (const stelle of stellen) text += `${String(stelle).padStart(10, '0')} 00000 n \n`
  text += `trailer\n<</Size ${teile.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(text, 'latin1')
}

/** Für die Tests: «Offerte bereit» mit freigeschalteter Auswahl und «Werkvertrag gleich unterschreiben». */
export function vertragAn(welt) {
  welt.wahl = { wunsch: null, vertrag: true }
  welt.vertrag = null
}

const fassungId = (version) => `44444444-4444-4444-8444-${String(version).padStart(12, '0')}`

/** Die Fassung des Werkvertrags aus dem Portal, die gerade gilt (oder nichts). */
export const vertragFassung = (welt) => welt.vertrag?.fassung ?? null

/** Die erfundenen Angaben, aus denen der Portal-Server das PDF zeichnet (Form von `portal_vertrag_vorbereiten`). */
function daten(welt, gewaehlt, summe) {
  const erste = Math.round((summe * 0.7) / 100) * 100
  return {
    mandant: 'halora',
    unterzeichner: FUER_HALORA,
    einstellung: {
      mandate: {
        halora: {
          firma: 'Halora Energie AG',
          marke: 'halora',
          adresse: 'Aarauerstrasse 7, 5630 Muri',
          email: 'info@test.local',
          telefon_de: null,
          telefon_fr: null,
          unterzeichner: FUER_HALORA,
          ansprechperson: '',
        },
      },
    },
    stueckliste: [
      { gruppe: 'Solarstromanlage', bezeichnung: 'Solarmodul 450 W', menge: 22, einheit: 'St.', optional: false },
      { gruppe: 'Solarstromanlage', bezeichnung: 'Wechselrichter 10 kW', menge: 1, einheit: 'St.', optional: false },
      {
        gruppe: 'Solarstromanlage',
        bezeichnung: 'Montage und Inbetriebnahme',
        menge: 1,
        einheit: 'psch',
        art: 'leistung',
      },
      ...optionen(false).map((o) => ({
        gruppe: o.gruppe,
        bezeichnung: o.name,
        menge: 1,
        einheit: 'St.',
        optional: true,
      })),
    ],
    zeile: {
      id: WERKVERTRAG,
      nummer: 'H-2027-0042',
      status: 'erstellt',
      sprache: welt.sprache === 'fr' ? 'fr' : 'de',
      version: welt.vertrag.version,
      betrag_rappen: summe,
      erstellt_datum: new Date().toISOString().slice(0, 10),
      offerte_id: OFFERTE,
      projekt_id: null,
      kontakt_id: '66666666-6666-4666-8666-666666666666',
      name: 'Hans Meier',
      kundennummer: 10042,
      anrede: 'Herr',
      vorname: 'Hans',
      nachname: 'Meier',
      email: 'hans.meier@test.local',
      kontakt_strasse: 'Sonnenweg 8',
      kontakt_plz: '5630',
      kontakt_ort: 'Muri',
      objekt_strasse: 'Sonnenweg 8',
      objekt_plz: '5630',
      objekt_ort: 'Muri',
      firma_name: 'Halora Energie AG',
      firma_strasse: 'Aarauerstrasse 7',
      firma_plz: '5630',
      firma_ort: 'Muri',
      offerte_nummer: 'H-2027-0042',
      titel: 'Solaranlage',
      leistung_kwp: 9.9,
      anzahl_module: 22,
      wechselrichter: 'Wechselrichter 10 kW',
      standort: 'muri',
      angaben: { gewaehlt: gewaehlt.map((o) => o.name), zahlung: { kondition: '70_30' } },
      zahlungsplan: [
        { bezeichnung: '70 % Material, bei Vertragsunterzeichnung', betrag_rappen: erste },
        { bezeichnung: '30 % nach Inbetriebnahme', betrag_rappen: summe - erste },
      ],
    },
  }
}

/** Beantwortet die drei Aktionen zum Werkvertrag aus der Auswahl. */
export function vertragAktion(welt, a, port, fest) {
  if (a.aktion === 'vertrag_vorbereiten') {
    welt.zaehler.vertragVorbereitet++
    if (!welt.wahl?.vertrag) return [409, { ok: false, fehler: 'geaendert' }]
    if (a.fassung !== OFFERTE) return [404, { ok: false, fehler: 'dokument' }]
    if (welt.unterzeichnet) return [409, { ok: false, fehler: 'vertrag_besteht' }]
    if (!gehtZusammen(a.auswahl)) return [400, { ok: false, fehler: 'auswahl' }]
    // Dieselbe Sendung nochmals und die Fassung liegt bereit: direkt zur Unterschrift.
    if (welt.vertrag?.id === a.id && welt.vertrag.fassung)
      return [200, { ok: true, fertig: true, fassung_id: welt.vertrag.fassung, werkvertrag_id: WERKVERTRAG }]
    const gewaehlt = optionen(false).filter((o) => a.auswahl.includes(o.k))
    const summe = gewaehlt.reduce((s, o) => s + o.preis_inkl_rappen, GRUND)
    const version = (welt.vertrag?.version ?? 0) + 1
    // Anders gewählt: die bisherige Fassung gilt nicht mehr, Häkchen und Code dazu auch nicht.
    welt.vertrag = {
      id: a.id,
      version,
      auswahl: a.auswahl,
      summe,
      pfad: `halora/werkvertrag/${a.id}-${version}.pdf`,
      fassung: null,
    }
    welt.codeAngefordert = false
    welt.zeichnung = null
    return [
      200,
      {
        ok: true,
        fertig: false,
        werkvertrag_id: WERKVERTRAG,
        upload: `http://127.0.0.1:${port}${ABLEGEN}${welt.vertrag.pfad}?token=x`,
        daten: daten(welt, gewaehlt, summe),
      },
    ]
  }
  if (a.aktion === 'vertrag_freigeben') {
    const v = welt.vertrag
    if (!v || a.werkvertrag !== WERKVERTRAG) return [404, { ok: false, fehler: 'dokument' }]
    if (!v.fassung) {
      if (!speicher.has(v.pfad)) return [409, { ok: false, fehler: 'datei_fehlt' }]
      v.fassung = fassungId(v.version)
      v.sha256 = a.sha256
      welt.zaehler.vertragFassungen++
    }
    return [200, { ok: true, fassung_id: v.fassung }]
  }
  // vertrag_unterschrieben: für den Vertrag aus der Auswahl und für den fest hinterlegten (ohne Felder im PDF und
  // ohne Unterschrift von uns: dort hängt der Server eine Seite «Unterschriften» an).
  const ausWahl = !!welt.vertrag?.fassung && a.fassung === welt.vertrag.fassung
  if (!ausWahl && a.fassung !== fest) return [404, { ok: false, fehler: 'dokument' }]
  if (!welt.unterzeichnet) return [404, { ok: false, fehler: 'beleg' }]
  const v = ausWahl ? welt.vertrag : { fassung: fest, pfad: 'halora/werkvertrag/fest.pdf' }
  if (!ausWahl && !speicher.has(v.pfad)) speicher.set(v.pfad, leeresPdf())
  const fertig = `halora/unterschrieben/${v.fassung}.pdf`
  const da = speicher.has(fertig)
  const adresse = (pfad) => `http://127.0.0.1:${port}${LESEN}${pfad}?token=x`
  welt.zaehler.vertragPdf++
  return [
    200,
    {
      ok: true,
      nummer: 'H-2027-0042',
      sprache: welt.sprache,
      ort: 'Muri',
      unterschriften: [
        { name: 'Hans Meier', am: welt.unterzeichnet, weg: 'portal', kanal: 'sms', zeichnung: welt.zeichnung },
      ],
      halora: ausWahl
        ? {
            name: FUER_HALORA,
            am: welt.unterzeichnet,
            bild_url: da ? null : adresse('unterschriften/beispiel/unterschrift.png'),
          }
        : null,
      fertig_url: da ? adresse(`portal/${fertig}`) : null,
      fassung_url: da ? null : adresse(`portal/${v.pfad}`),
      upload: da ? null : `http://127.0.0.1:${port}${ABLEGEN}${fertig}?token=x`,
    },
  ]
}

/** Der «Speicher» für Verträge: nimmt jede Datei genau einmal an und gibt sie wieder heraus. */
export async function vertragSpeicher(welt, req) {
  const pfad = (req.url ?? '').split('?')[0]
  if (req.method === 'PUT' && pfad.startsWith(ABLEGEN)) {
    const teile = []
    for await (const teil of req) teile.push(teil)
    const name = pfad.slice(ABLEGEN.length)
    if (speicher.has(name)) return { status: 400 }
    speicher.set(name, Buffer.concat(teile))
    welt.zaehler.vertragAbgelegt++
    return { status: 200 }
  }
  if (req.method === 'GET' && pfad.startsWith(`${LESEN}portal/`)) {
    const datei = speicher.get(pfad.slice(`${LESEN}portal/`.length))
    return datei ? { status: 200, datei, typ: 'application/pdf' } : { status: 404 }
  }
  if (req.method === 'GET' && pfad === `${LESEN}unterschriften/beispiel/unterschrift.png`) {
    const datei = await readFile(new URL('./beispiel-unterschrift.png', import.meta.url))
    return { status: 200, datei, typ: 'image/png' }
  }
  return null
}

/** Was die Kundensicht zum Vertrag zeigt: Stand in der Auswahl und das Dokument zum Unterschreiben. */
export function vertragSicht(welt) {
  if (!welt.wahl?.vertrag) return { vertrag: null, dokument: null }
  const v = welt.vertrag
  const fertig = !!welt.unterzeichnet
  const fr = welt.sprache === 'fr'
  return {
    vertrag: {
      moeglich: !fertig,
      fassung_id: v?.fassung ?? null,
      stand: v?.fassung ? (fertig ? 'unterzeichnet' : 'offen') : null,
      auswahl: v?.fassung ? v.auswahl : null,
      summe_inkl_rappen: v?.fassung ? v.summe : null,
      fuer_halora: FUER_HALORA,
    },
    dokument: v?.fassung
      ? {
          id: v.fassung,
          art: 'werkvertrag',
          titel: fr ? 'Contrat d’entreprise H-2027-0042' : 'Werkvertrag H-2027-0042',
          fassung: v.version,
          freigegeben_am: new Date().toISOString(),
          annahme_bis: '2027-02-13T22:59:59Z',
          offen: true,
          unterschrift: {
            stand: fertig ? 'unterzeichnet' : 'offen',
            ich: fertig ? 'unterzeichnet' : 'offen',
            kann: !fertig,
            zeichnung: true,
            unterzeichner: [
              {
                name: 'Hans Meier',
                funktion: 'Eigentümer',
                am: welt.unterzeichnet,
                weg: fertig ? 'portal' : null,
                ich: true,
                zeichnung: fertig ? welt.zeichnung : null,
              },
            ],
            erklaerungen: {
              zustimmung: 'Ich habe den Werkvertrag und die Bedingungen gelesen und bin damit einverstanden.',
              berechtigung: 'Ich bin berechtigt, diesen Vertrag in der angegebenen Funktion abzuschliessen.',
            },
          },
        }
      : null,
  }
}
