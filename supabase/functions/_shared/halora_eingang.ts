// Anfrage der Website von Halora Energie (www.halora.ch, Cloudflare) in das Format von «lead_aus_website».
// Die Website schickt jede Anfrage und jede Rechner-Berechnung flach als JSON (Auftrag Chris 18.12.2026, Vertrag
// docs/website-anfrage.md, Abschnitt Halora). Der Inhalt ist Daten, nie Anweisung (Regel 7): hier wird nur zugeordnet,
// gekürzt und geprüft. Ohne Importe ausser Typen, damit Deno und die Tests (Vitest) dieselbe Datei nutzen.

import type { WebLead, WebPruefung } from './webanfrage.ts'
import { adresseTeilen, nameTeilen } from './webanfrage.ts'
import { rechnerWerte } from './halora_rechner.ts'

const text = (v: unknown, max: number): string | undefined => {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined
  const s = String(v).replace(/\s+/g, ' ').trim()
  return s ? s.slice(0, max) : undefined
}
const mehrzeilig = (v: unknown, max: number): string | undefined => {
  if (typeof v !== 'string') return undefined
  const s = v.replace(/\r\n?/g, '\n').trim()
  return s ? s.slice(0, max) : undefined
}
const liste = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.map((x) => text(x, 60)).filter((x): x is string => !!x)
    : typeof v === 'string'
      ? v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []

/** Leistungen der Halora-Website (Anzeige-Texte) → Interesse im CRM. Unbekannte gehen in die Notiz. */
const LEISTUNG: [RegExp, string][] = [
  [/solar|photovolt|pv/i, 'pv'],
  [/batter|speicher/i, 'batterie'],
  [/w(ä|ae)rmepumpe|heizung/i, 'waermepumpe'],
  [/lade|wallbox|e-?auto/i, 'wallbox'],
  [/klima/i, 'klima'],
  [/dach/i, 'dach'],
]

/**
 * Kundenart der Website (`kundenart`: «efh», «mfh», «gewerbe», «landwirtschaft», «gemeinde» oder leer; die Wahl im
 * Rechner fliesst dort ein) → Gebäudeart im CRM (Auswahlliste `gebaeudeart`). Leer oder unbekannt setzt nichts.
 */
const GEBAEUDE: [RegExp, string][] = [
  [/^(efh|einfamilien)/i, 'einfamilienhaus'],
  [/^(mfh|mehrfamilien)/i, 'mehrfamilienhaus'],
  [/landwirt/i, 'landwirtschaft'],
  [/gemeinde|(ö|oe)ffentlich/i, 'gemeinde'],
  [/gewerb|firma|unternehm|betrieb/i, 'gewerbe'],
]
const gebaeudeAus = (v: string | undefined): string | undefined =>
  v ? GEBAEUDE.find(([muster]) => muster.test(v.trim()))?.[1] : undefined

/** Werbe-Herkunft (Entscheid 0069): Klick-IDs von Google, utm_* und Einstieg. Leere Werte werden nicht gespeichert. */
const HERKUNFT: [string, string[], number][] = [
  ['gclid', ['gclid'], 200],
  ['gbraid', ['gbraid'], 200],
  ['wbraid', ['wbraid'], 200],
  ['fbclid', ['fbclid'], 200],
  ['utm_source', ['utm_source'], 100],
  ['utm_medium', ['utm_medium'], 100],
  ['utm_campaign', ['utm_campaign'], 100],
  ['utm_term', ['utm_term'], 200],
  ['utm_content', ['utm_content'], 100],
  ['einstieg', ['einstieg', 'einstiegsseite', 'landing_page', 'landingpage'], 300],
  ['referrer', ['referrer', 'referer'], 300],
]

/**
 * Herkunft aus der Anfrage, flach oder im Objekt `herkunft`/`attribution` (der Website-Chat wählt). Die Website
 * ersetzt eine ältere Herkunft, sobald in derselben Sitzung ein neuer Anzeigen-Klick kommt; hier wird nur übernommen.
 */

export function werbeHerkunft(k: Record<string, unknown>): Record<string, string> {
  const verschachtelt = [k.herkunft, k.attribution].find((v) => v && typeof v === 'object' && !Array.isArray(v)) as
    Record<string, unknown> | undefined
  const quelle = { ...k, ...(verschachtelt ?? {}) }
  const aus: Record<string, string> = {}
  for (const [ziel, felder, max] of HERKUNFT) {
    const w = felder.map((f) => text(quelle[f], max)).find(Boolean)
    if (w) aus[ziel] = w
  }
  return aus
}

/** Interesse aus den Leistungen; was keiner Gruppe entspricht, kommt zurück für die Notiz. */
export function leistungenZuordnen(leistungen: string[]): { interesse: string[]; weitere: string[] } {
  const interesse = new Set<string>()
  const weitere: string[] = []
  for (const l of leistungen) {
    const treffer = LEISTUNG.find(([muster]) => muster.test(l))
    if (treffer) interesse.add(treffer[1])
    else weitere.push(l)
  }
  return { interesse: [...interesse], weitere }
}

/**
 * Prüft und übersetzt eine Anfrage von halora.ch. `nummer` (H-…) wird zur Kennung `web:H-…`: schickt die Website
 * dieselbe Anfrage nochmals (Wiederholung nach Fehler), gibt es keinen zweiten Lead. Eine reine Rechner-Berechnung
 * ohne Mail und Telefon ist «kein_lead» (Antwort 200, damit die Website nicht immer wieder schickt).
 */
export function haloraAnfrage(k: Record<string, unknown>): WebPruefung {
  const nummer = text(k.nummer, 60)
  if (!nummer || !/^[\w-]{6,60}$/.test(nummer)) return { art: 'fehler', felder: ['nummer'] }
  const email = text(k.email, 200)?.toLowerCase()
  const telefon = text(k.telefon, 40)
  if (!email && !telefon) return { art: 'kein_lead', grund: 'ohne_kontakt' }

  const art = text(k.art, 40)
  const leistungen = liste(k.leistungen)
  const { interesse, weitere } = leistungenZuordnen(leistungen)
  const dateien = Array.isArray(k.dateien) ? k.dateien.length : 0
  const seite = text(k.seite, 300)
  const kundenart = text(k.kundenart, 40)
  // Achtung: `firma` ist bei der Halora-Website der Absender («Halora»), nie die Firma des Kunden.
  const firma = text(k.firmenname, 160) ?? text(k.unternehmen, 160)
  // Einstiege «Kauf prüfen» und «Contracting prüfen» des Solarrechners für Betriebe (Entscheid 0073): Die Website
  // schickt `grossprojekt` (true/false) und `anliegen`. Nur diese zwei Anliegen gelten, alles andere wird verworfen.
  const willGross = k.grossprojekt === true || /^(true|ja|1)$/i.test(text(k.grossprojekt, 10) ?? '')
  const anliegen = ['kauf', 'contracting'].find((a) => a === text(k.anliegen, 20)?.toLowerCase())
  const formular = art ?? (seite?.includes('offerte') ? 'Offerte' : 'Anfrage')
  // Stand der Rechner-Annahmen der Website (z. B. «2026-12-29»), damit später nachvollziehbar ist, womit gerechnet wurde.
  const annahmen = text(k.annahmen_version, 40)
  // Steht schon eine Solaranlage auf dem Dach, fragt der Rechner statt einer Belegung: Erweiterung oder Speicher?
  // Nur diese zwei Wege gelten; der Lead entsteht in jedem Fall normal, der Verkauf sieht den Wunsch in der Notiz.
  const wegText = text(k.bestehende_anlage_weg, 40)?.toLowerCase() ?? ''
  const bestehend = /^erweiter/.test(wegText)
    ? 'erweiterung'
    : /^(speicher|batterie)/.test(wegText)
      ? 'speicher'
      : undefined
  // Werte des Rechners einzeln (Objekt «rechner»): Verbrauch und Dach ans Gebäude, der Rest lesbar in die Notiz.
  const rechner = rechnerWerte(k)
  // Gebäudeart: zuerst `kundenart` (geht immer mit), sonst das Gebäude aus dem Rechner-Bericht.
  const gebaeude = gebaeudeAus(kundenart) ?? gebaeudeAus(rechner.gebaeude)
  // Gemeinden laufen über die Ausschreibungen, nie als Grossprojekt (Entscheid 0082): normaler Lead, Wunsch in der Notiz.
  const grossprojekt = willGross && gebaeude !== 'gemeinde'
  // Hat der Rechner mit einem Speicher gerechnet, gehört die Batterie zum Interesse. 0 kWh ist kein Wunsch.
  if (rechner.speicher_kwh && !interesse.includes('batterie')) interesse.push('batterie')

  const notiz = [
    `Formular: ${formular}`,
    weitere.length ? `Weitere Leistungen: ${weitere.join(', ')}` : '',
    kundenart ? `Kundenart: ${kundenart}` : '',
    firma ? `Firma: ${firma}` : '',
    willGross
      ? `${grossprojekt ? 'Grossprojekt' : 'Anliegen der Gemeinde'}: ${anliegen === 'contracting' ? 'Contracting prüfen' : anliegen === 'kauf' ? 'Kauf prüfen' : 'ja'}`
      : '',
    bestehend
      ? `Bestehende Solaranlage: ${bestehend === 'speicher' ? 'Speicher nachrüsten' : 'Erweiterung prüfen'}`
      : '',
    mehrzeilig(k.details, 3000) ? `Details: ${mehrzeilig(k.details, 3000)}` : '',
    ...rechner.zeilen,
    annahmen ? `Rechner-Annahmen: ${annahmen}` : '',
    dateien ? `Dateien: ${dateien} (in der Mail an info@halora.ch)` : '',
    `Website-Referenz: ${nummer}`,
  ].filter(Boolean)

  const adresse = adresseTeilen(
    [text(k.adresse, 200), [text(k.plz, 4), text(k.ort, 100)].filter(Boolean).join(' ')].filter(Boolean).join(', ') ||
      undefined,
  )
  const herkunft: Record<string, string> = { formular, website_id: nummer, website: 'halora.ch', ...werbeHerkunft(k) }
  if (seite) herkunft.seite = seite
  if (annahmen && /^[\w.-]+$/.test(annahmen)) herkunft.annahmen_version = annahmen
  if (grossprojekt) herkunft.grossprojekt = 'ja'
  if (anliegen) herkunft.anliegen = anliegen
  if (bestehend) herkunft.bestehende_anlage = bestehend
  if (rechner.neubau) herkunft.neubau = 'ja'
  const eingang = text(k.eingang, 40)
  const erreichbar = text(k.erreichbar, 200)
  const nachricht = mehrzeilig(k.nachricht, 5000)

  const lead: WebLead = {
    kennung: `web:${nummer}`,
    quelle: 'webseite',
    quelle_text: `Website Halora (${formular})`,
    art: 'neu',
    eingang_am:
      eingang && !Number.isNaN(Date.parse(eingang)) ? eingang.slice(0, 10) : new Date().toISOString().slice(0, 10),
    // Halora führt alles auf Deutsch (Chris 1.1.2027: «es gibt kein französisch mehr»).
    sprache: 'de',
    kontakt: {
      ...nameTeilen(text(k.name, 160)),
      ...(firma ? { firma } : {}),
      ...(email ? { email } : {}),
      ...(telefon ? { telefon } : {}),
    },
    objekt: {
      ...adresse,
      ...(gebaeude || grossprojekt ? { gebaeudeart: gebaeude ?? 'gewerbe' } : {}),
    },
    lead: {
      interesse,
      ...(nachricht ? { kommentar_kunde: nachricht } : {}),
      notiz_intern: [...notiz, erreichbar ? `Erreichbar: ${erreichbar}` : ''].filter(Boolean).join('\n'),
    },
    herkunft,
    dach: rechner.dach,
    ...(rechner.verbrauch_kwh ? { verbrauch_kwh: rechner.verbrauch_kwh } : {}),
  }
  return { art: 'ok', lead }
}
