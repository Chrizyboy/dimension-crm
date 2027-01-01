// Teil der Attrappe: der Termin vor der Offerte. Hält sich an denselben Vertrag wie die Edge Function: Bestätigen
// und «passt nicht» nennen den Zeitpunkt, den die Kundin gesehen hat; gilt er nicht mehr, wird abgelehnt.

export const LEAD = '44444444-4444-4444-8444-444444444444'
const ERSTER = '2027-01-12T13:00:00+00:00'
const ZWEITER = '2027-01-15T08:30:00+00:00'

/** Für die Tests: versetzt die Attrappe in die Zeit vor dem ersten Termin (noch keine Offerte, kein Vertrag). */
export function terminAn(welt) {
  welt.termin = { am: ERSTER, bestaetigt: false, wunsch: null }
}

/** Für die Tests: Halora verschiebt den Termin im CRM. Ein offener Wunsch ist damit beantwortet. */
export function terminNeu(welt) {
  if (!welt.termin) return
  const offen = welt.anliegen.find((x) => x.id === welt.termin.wunsch)
  if (offen)
    Object.assign(offen, {
      stand: 'beantwortet',
      antwort: 'Ihr neuer Termin: 15.01.2027, 9.30 Uhr.',
      beantwortet_am: new Date().toISOString(),
      beantwortet_von: 'Loris Pisciotta',
    })
  welt.termin = { am: ZWEITER, bestaetigt: false, wunsch: null }
}

/** Beantwortet die beiden Aktionen zum Termin. */
export function terminAktion(welt, a) {
  const t = welt.termin
  const zaehler = a.aktion === 'termin_bestaetigen' ? 'terminBestaetigen' : 'terminWunsch'
  welt.zaehler[zaehler]++
  if (!t || a.termin !== LEAD) return [404, { ok: false, fehler: 'termin' }]
  if (Date.parse(a.am) !== Date.parse(t.am)) return [409, { ok: false, fehler: 'geaendert' }]
  if (a.aktion === 'termin_bestaetigen') {
    // Zweiter Klick, zweites Gerät: dieselbe Antwort, aber nur eine Bestätigung.
    if (!t.bestaetigt) {
      t.bestaetigt = true
      welt.zaehler.terminBestaetigt++
    }
    return [200, { ok: true }]
  }
  if (typeof a.text !== 'string' || a.text.trim().length < 2) return [400, { ok: false, fehler: 'text' }]
  // Ein Wunsch je Termin: nochmals gesendet (auch mit neuer Kennung) bleibt es dieselbe Nachricht.
  if (!t.wunsch) {
    t.wunsch = a.id
    welt.anliegen.push({
      id: a.id,
      art: 'nachricht',
      text: `Bitte verschieben Sie meinen Termin vom 12.01.2027, 14.00 Uhr. Mir passt besser: ${a.text.trim()}`,
      am: new Date().toISOString(),
      fassung_id: null,
      objekt_id: null,
      ich: true,
      von: 'Hans Meier',
      stand: 'offen',
      nummer: null,
      termin_am: null,
      // Mit «/termin-bald» läge die übliche Antwortfrist erst nach dem Termin vom 12.01.
      rueckmeldung_bis: welt.terminBald ? '2027-01-13' : '2027-01-04',
      ueberfaellig: false,
      antwort: null,
      beantwortet_am: null,
      beantwortet_von: null,
    })
    welt.zaehler.vorgaenge++
  }
  return [200, { ok: true, rueckmeldung_bis: welt.terminBald ? '2027-01-13' : '2027-01-04' }]
}

/** Was die Kundensicht vor dem ersten Termin zeigt (ersetzt Vorhaben, Unterlagen und «Bisher erledigt»). */
export function terminSicht(welt) {
  const t = welt.termin
  if (!t) return { termine: [] }
  const fr = welt.sprache === 'fr'
  const wunsch = welt.anliegen.find((x) => x.id === t.wunsch && !x.antwort)
  return {
    dokumente: [],
    erledigt: [
      {
        art: 'anfrage',
        am: '2026-12-28T10:00:00Z',
        text: fr ? 'Nous avons reçu votre demande' : 'Ihre Anfrage ist bei uns angekommen',
      },
    ],
    vorgaenge: [
      {
        id: 'v1',
        titel: fr ? 'Installation solaire avec batterie' : 'Solaranlage mit Speicher',
        station: 0,
        phase: 'termin',
        satz: fr ? 'Nous nous réjouissons de vous rencontrer.' : 'Wir freuen uns auf den Termin bei Ihnen.',
        rueckmeldung: { art: 'treffen', am: t.am, spaetestens: false },
        zustaendig: { name: 'Loris Pisciotta' },
      },
    ],
    termine: [
      {
        id: LEAD,
        art: 'beratung',
        am: t.am,
        dauer_min: 90,
        mit: 'Loris Pisciotta',
        ort: 'Sonnenweg 8, 5630 Muri',
        bestaetigt: t.bestaetigt,
        verschieben: wunsch ? { am: wunsch.am, rueckmeldung_bis: wunsch.rueckmeldung_bis, ueberfaellig: false } : null,
        ablauf: fr
          ? 'Nous examinons votre bâtiment ensemble, discutons de vos souhaits et répondons à vos questions. Nous préparons ensuite votre offre.'
          : 'Wir schauen uns Ihr Gebäude gemeinsam an, besprechen Ihre Wünsche und beantworten Ihre Fragen. Danach erstellen wir Ihre Offerte.',
        vorbereitung: [
          {
            text: fr
              ? 'Votre dernière facture d’électricité (consommation annuelle)'
              : 'Ihre letzte Stromrechnung (Jahresverbrauch)',
            upload: 'stromrechnung',
            erledigt: welt.uploads.some((u) => u.am && u.art === 'stromrechnung'),
          },
          {
            text: fr ? 'Accès au tableau électrique et aux combles' : 'Zugang zum Zählerkasten und zum Estrich',
            upload: null,
            erledigt: false,
          },
        ],
      },
    ],
  }
}
