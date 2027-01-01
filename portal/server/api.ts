// Schnittstelle des Portal-Servers für die eigene Oberfläche (/api/…). Sie übersetzt zwischen Browser und Edge
// Function: Der Browser kennt nur das Cookie, das Token der Sitzung sieht er nie. Regeln stehen in der Datenbank.

import { rufeEdge, type Abruf, type EdgeAntwort, type Umgebung } from './edge.ts'
import { behandleBeleg } from './beleg.ts'
import { behandleHochladen } from './hochladen.ts'
import { behandleKalender } from './kalender.ts'
import { json, leseSitzung, loescheSitzung, setzeSitzung, vonUns } from './kopf.ts'
import { behandleVertragErstellen, behandleVertragPdf, unterschriebenerVertrag } from './vertrag.ts'

/** Grösster Körper einer Anfrage, gleich wie in der Edge Function (eine Meldung hat bis 2000 Zeichen). */
const HOECHSTENS_BYTES = 12_000

/** Pfad → Aktion der Edge Function und ob es dafür eine Sitzung braucht. */
const WEGE: Record<string, { aktion: string; sitzung: boolean; felder: string[] }> = {
  '/api/code': { aktion: 'code', sitzung: false, felder: ['email'] },
  '/api/anmelden': { aktion: 'anmelden', sitzung: false, felder: ['email', 'code'] },
  // Telefon und E-Mail der Firma, auch ohne Anmeldung: Wer nicht hineinkommt, muss uns erreichen können.
  '/api/kontakt': { aktion: 'kontakt', sitzung: false, felder: ['sprache'] },
  '/api/sicht': { aktion: 'sicht', sitzung: true, felder: [] },
  '/api/abmelden': { aktion: 'abmelden', sitzung: true, felder: [] },
  '/api/abmelden-alle': { aktion: 'abmelden_alle', sitzung: true, felder: [] },
  '/api/sprache': { aktion: 'sprache', sitzung: true, felder: ['sprache'] },
  '/api/dokument': { aktion: 'dokument', sitzung: true, felder: ['fassung'] },
  '/api/rechnung': { aktion: 'rechnung', sitzung: true, felder: ['rechnung'] },
  '/api/unterschrift-code': {
    aktion: 'unterschrift_code',
    sitzung: true,
    felder: ['fassung', 'zustimmung', 'berechtigung', 'zeichnung'],
  },
  '/api/unterschreiben': { aktion: 'unterschreiben', sitzung: true, felder: ['fassung', 'code'] },
  // Frage, Nachricht, Störung oder Mangel. «id» kommt vom Gerät, damit eine Wiederholung nichts doppelt anlegt.
  // Termin: «am» ist der Zeitpunkt, den die Kundin gesehen hat. Gilt er nicht mehr, lehnt die Datenbank ab.
  '/api/termin-bestaetigen': { aktion: 'termin_bestaetigen', sitzung: true, felder: ['termin', 'am'] },
  '/api/termin-verschieben': { aktion: 'termin_verschieben', sitzung: true, felder: ['id', 'termin', 'am', 'text'] },
  '/api/anliegen': { aktion: 'anliegen', sitzung: true, felder: ['id', 'was', 'text', 'objekt', 'fassung'] },
  // Anfrage mit festem Zweck: Termin vor Ort zur Richtofferte oder eine weitere Leistung.
  '/api/anfrage': {
    aktion: 'anfrage',
    sitzung: true,
    felder: ['id', 'zweck', 'text', 'fassung', 'objekt', 'leistungen'],
  },
  // Eigenen Upload wieder ansehen oder zurückziehen; Foto an die eigene Störungsmeldung hängen; Rückfrage auf eine
  // Antwort. Wem was gehört, prüft die Datenbank.
  '/api/upload-datei': { aktion: 'upload_datei', sitzung: true, felder: ['id'] },
  '/api/upload-zurueck': { aktion: 'upload_zurueck', sitzung: true, felder: ['id'] },
  '/api/anliegen-anhang': { aktion: 'anliegen_anhang', sitzung: true, felder: ['anliegen', 'upload'] },
  '/api/rueckfrage': { aktion: 'rueckfrage', sitzung: true, felder: ['id', 'zu', 'text'] },
  '/api/protokoll': { aktion: 'protokoll_datei', sitzung: true, felder: ['id'] },
  // Varianten einer Offerte: eine wählen oder ihr PDF öffnen. Was es gibt und was noch geht, prüft die Datenbank.
  '/api/variante-waehlen': { aktion: 'variante_waehlen', sitzung: true, felder: ['fassung', 'variante'] },
  '/api/variante-datei': { aktion: 'variante_datei', sitzung: true, felder: ['fassung', 'variante'] },
  // Wunsch zur Offerte: die gewählten optionalen Komponenten. Ob sie zusammengehen, prüft die Datenbank.
  '/api/offerte-wunsch': { aktion: 'offerte_wunsch', sitzung: true, felder: ['id', 'fassung', 'auswahl', 'bemerkung'] },
}

/** Liest den Körper als JSON-Objekt, höchstens 12 KB. `null`, wenn er zu gross oder kein Objekt ist. */
async function leseKoerper(req: Request): Promise<Record<string, unknown> | null> {
  const text = await req.text().catch(() => '')
  if (new TextEncoder().encode(text).length > HOECHSTENS_BYTES) return null
  if (!text) return {}
  try {
    const wert: unknown = JSON.parse(text)
    return wert && typeof wert === 'object' && !Array.isArray(wert) ? (wert as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** Gibt nur weiter, was der Browser wissen darf. Das Token der Sitzung gehört nie dazu. */
function ohneToken(daten: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(daten).filter(([name]) => name !== 'token'))
}

/**
 * Beantwortet eine Anfrage an /api/…. Unbekannte Wege, fremde Herkunft und zu grosse Körper werden abgelehnt, bevor
 * die Edge Function etwas davon sieht.
 */
export async function behandleApi(req: Request, env: Umgebung, abruf?: Abruf): Promise<Response> {
  const pfad = new URL(req.url).pathname
  // Der einzige Weg mit einer Datei im Körper; er hat darum eigene Grenzen und Prüfungen.
  if (pfad === '/api/hochladen') return behandleHochladen(req, env, abruf)
  // Die zwei Wege mit GET, beides gewöhnliche Links zum Herunterladen: Kalender-Datei zum eigenen Termin und der
  // Beleg zur eigenen Bestätigung. Beide ändern nichts.
  if (pfad === '/api/termin.ics') return behandleKalender(req, env, abruf)
  if (pfad === '/api/beleg.pdf') return behandleBeleg(req, env, abruf)
  // Werkvertrag aus der Auswahl erstellen (der Server zeichnet das PDF) und der unterschriebene Vertrag als PDF.
  if (pfad === '/api/vertrag-erstellen') return behandleVertragErstellen(req, env, abruf)
  if (pfad === '/api/werkvertrag.pdf') return behandleVertragPdf(req, env, abruf)
  const weg = WEGE[pfad]
  if (!weg) return json(404, { ok: false, fehler: 'weg' })
  if (req.method !== 'POST') return json(405, { ok: false, fehler: 'methode' })
  if (!vonUns(req)) return json(403, { ok: false, fehler: 'herkunft' })
  const koerper = await leseKoerper(req)
  if (!koerper) return json(413, { ok: false, fehler: 'zu_gross' })

  const token = leseSitzung(req)
  // Der erste Aufruf jeder Seite fragt «bin ich angemeldet?». Ohne Cookie ist das kein Fehler,
  // sonst stünde bei jedem Besuch ein roter Eintrag in der Browser-Konsole.
  if (weg.aktion === 'sicht' && !token) return json(200, { ok: true, angemeldet: false })
  if (weg.sitzung && !token) return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())

  // Nur die Felder, die zur Aktion gehören. Ein mitgeschicktes «token» oder «aktion» aus dem Browser zählt nie.
  const anfrage: Record<string, unknown> = { aktion: weg.aktion }
  for (const feld of weg.felder) anfrage[feld] = koerper[feld]
  if (weg.sitzung) anfrage.token = token

  const r = await rufeEdge(env, anfrage, abruf)
  // Mit der letzten Unterschrift entsteht gleich der unterschriebene Werkvertrag als PDF, damit er auch im CRM
  // bereitliegt. Gelingt das nicht, gilt die Unterschrift trotzdem; das PDF entsteht dann beim ersten Abruf.
  const fassung = typeof koerper.fassung === 'string' ? koerper.fassung : ''
  if (weg.aktion === 'unterschreiben' && r.status === 200 && r.daten.stand === 'unterzeichnet' && token && fassung)
    await unterschriebenerVertrag(env, token, fassung, req, abruf).catch(() => null)
  return antworte(weg.aktion, r)
}

/** Macht aus der Antwort der Edge Function die Antwort für den Browser (und setzt oder löscht das Cookie). */
function antworte(aktion: string, r: EdgeAntwort): Response {
  if (aktion === 'anmelden' && r.status === 200 && typeof r.daten.token === 'string') {
    const bis = typeof r.daten.gueltig_bis === 'string' ? r.daten.gueltig_bis : undefined
    return json(200, { ok: true }, setzeSitzung(r.daten.token, bis))
  }
  if (aktion === 'abmelden') return json(200, { ok: true }, loescheSitzung())
  // Überall abmelden: Das eigene Cookie verschwindet nur, wenn die Datenbank es wirklich getan hat.
  if (aktion === 'abmelden_alle' && r.status === 200) return json(200, { ok: true }, loescheSitzung())
  // Kennt die Datenbank die Sitzung nicht mehr (abgelaufen, gesperrt, entzogen), verschwindet auch das Cookie.
  if (r.status === 401 && r.daten.fehler === 'sitzung')
    return json(401, { ok: false, fehler: 'sitzung' }, loescheSitzung())
  // Der Schlüssel zwischen den Servern ist unsere Sache. Die Kundin erfährt nur, dass es gerade nicht geht.
  if (r.status === 401 && r.daten.fehler === 'schluessel') return json(503, { ok: false, fehler: 'nicht_eingerichtet' })
  return json(r.status, ohneToken(r.daten))
}
