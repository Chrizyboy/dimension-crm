// Edge Function «zeitplan»: pg_cron ruft sie jede Minute auf (intern.zeitplan_anstossen). Ohne Supabase-Login,
// geschützt durch den Schlüssel ZEITPLAN_SCHLUESSEL im Kopf. Jeder Job läuft nur, wenn er fällig ist
// (zeitplan_faellig sperrt ihn gleich, damit er nie doppelt läuft), und meldet sein Ergebnis.
//  * ausgang      jede Minute     freigegebene Mails und SMS senden
//  * ausgang_erinnern alle 15 Min.  wartet seit 4 Arbeitsstunden oder Fehler: Glocke (Stellvertretung nach 1 Tag)
//  * social       jede Minute     freigegebene Social-Media-Posts zur geplanten Zeit (Phase 11)
//  * social_von_hand alle 5 Min.  Posts ohne Verbindung: Glocke «Jetzt posten» (Entscheid 0056)
//  * heizung      stündlich       Heizung der Kunden-Gebäude aus dem Gebäuderegister (Entscheid 0056)
//  * automationen jede Minute     Signale verteilen, Läufe weiterbringen, Outlook/SharePoint/AbaNinja (Phase 12)
//  * ki           jede Minute     KI-Entwürfe für Mails aus Automationen (Phase 13), nur mit ANTHROPIC_API_KEY
//  * sms          ab «uhrzeit»    SMS-Erinnerungen für morgen, nur wenn «automatisch» eingeschaltet ist (V172)
//  * anfragen     alle 5 Minuten  solar-guide, Landingpage, Messe aus den Postfächern (V78)
//  * kalender     alle 15 Min.    Outlook-Kalender aller verbundenen Personen (V231)
//  * mails        alle 15 Min.    Mail-Verlauf mit Kunden (V81/V227)
//  * posteingang  alle 5 Minuten  alle Mails holen, «beantwortet» erkennen, mit KI einordnen (Phase 18)
//  * posteingang_nachholen alle 2 Min.  ältere Mails rückwärts als Archiv (nachholen_monate), bis alles da ist
//  * posteingang_erinnern alle 5 Min.  Antwortfristen: Glocke an Zuständige, bei doppelter Frist an die Leitung
//  * ablage       alle 5 Minuten  Offert-Ordner in SharePoint anlegen/verschieben, Dateien einordnen (Entscheid 0031)
//  * sicherung    alle 30 Min.    Kundendateien in SharePoint sichern (V64)
//  * datensicherung 12:00, 16:00  alle Daten sichern, Kopie in SharePoint, alte aufräumen (V39, Phase 16)
//  * simap        06:52, 12:00, 17:00   neue Ausschreibungen und Zuschläge (Phase 8b, Zeiten in den Einstellungen)
//  * amtsblatt    06:52 Mo–Sa     Baugesuche aus dem Amtsblattportal
//  * ausschreibungen_pruefen 07:00  Auslöser, Nachfassen, Erinnerungen, Quellen-Kontrolle, Nachweise
//  * waechter     stündlich       Microsoft, Jobs, Sicherung, SMS-Guthaben, AbaNinja: Glocke einmal pro Ausfall (28A)
//  * bewertungen  stündlich       fällige Bewertungsanfragen: KI schätzt Zufriedenheit ein, Mensch gibt frei (32A)
//  * fristen      stündlich       MFK, Service, Geräteprüfung, Ausweise: Aufgabe und Glocke (Phase 17)
//  * wetter       stündlich       Tagesprognose von MeteoSwiss Open Data für die PLZ der Baustellen (Entscheid 0050)
//  * website_zahlen stündlich     Rechner-Zahlen von halora.ch (GET /api/zahlen/) für die Werbe-Kontrolle
//  * monatsbericht stündlich      am 1. des Monats Glocke «Monatsbericht» an die Geschäftsleitung (Kennzahlen)
//  * aufgaben     stündlich       Morgen-Glocke «heute fällig/überfällig», einmal pro Person und Arbeitstag (Entscheid 0045)
//  * fuhrpark_km  stündlich       Kilometerstand am Monatsanfang nachfragen (Glocke, einmal pro Fahrzeug und Monat)
//  * personal_fristen stündlich   Probezeit, Befristung, Bewilligung, Gespräch aus der Personal-Akte
//  * grossprojekte stündlich      Gebäudedaten holen, bestehende PV prüfen, Dachsuche (einige Gebiete), Vorrat
//                                 freigeben (max. pro Woche),
//                                 Wiedervorlagen, starke Treffer in die Glocke (Phase 8c)
//  * grossprojekte_recherche      KI sucht Eigentümer, Ansprechperson und nächste Schritte (eins pro halbe Stunde)

import { faelligesFenster, monitorEinstellungen, quelleLesen } from '../_shared/ausschreibungen.ts'
import { dachsuche } from '../_shared/dachsuche.ts'
import { grossprojekteAnreichern } from '../_shared/gebaeude.ts'
import { leadsDachAnreichern } from '../_shared/leads_dach.ts'
import { grossprojekteRecherchieren } from '../_shared/gp_recherche.ts'
import { grossprojektePvNachtragen } from '../_shared/pv_register.ts'
import { ablageAbarbeiten } from '../_shared/ablage.ts'
import { eingangAblegen } from '../_shared/eingang_ablage.ts'
import { anfragenAbholen, kalenderAbgleichen, mailsAbgleichen, msEinstellungen } from '../_shared/abgleich.ts'
import { abgleichDaten, eingerichtet as abaEingerichtet, imMandat, testen as abaTesten } from '../_shared/abaninja.ts'
import { rechnungUebergeben } from '../_shared/abaninja_crm.ts'
import { bewertungenEinschaetzen } from '../_shared/bewertung.ts'
import { guthaben, zugangAbgelehnt } from '../_shared/aspsms.ts'
import { serverSchritteAbarbeiten } from '../_shared/automation_server.ts'
import { antwort } from '../_shared/antwort.ts'
import { posteingangAbholen, posteingangEinordnen } from '../_shared/posteingang.ts'
import { posteingangNachholen } from '../_shared/posteingang_nachholen.ts'
import { kiEntwuerfeAbarbeiten } from '../_shared/ki_automation.ts'
import { kiEingerichtet } from '../_shared/ki_rahmen.ts'
import { dienst } from '../_shared/datenbank.ts'
import { DienstFehler } from '../_shared/http.ts'
import { dokumentSichern, type SicherungsDokument } from '../_shared/sharepoint.ts'
import { sicherungenAufraeumen, sicherungErstellen } from '../_shared/sicherung.ts'
import { eingerichtet, env } from '../_shared/umgebung.ts'
import { ausgangAbarbeiten } from '../_shared/versand.ts'
import { postsAbarbeiten } from '../_shared/posten.ts'
import { socialEingerichtet } from '../_shared/social_konten.ts'
import { heizungenNachtragen } from '../_shared/heizung.ts'
import { utcZuZuerich } from '../_shared/outlook.ts'
import { wetterHolen, type WetterParameter } from '../_shared/wetter.ts'
import { websiteZahlenHolen } from '../_shared/website_zahlen.ts'

declare const Deno: { serve(h: (req: Request) => Promise<Response>): unknown }

/** Vergleicht zwei Texte in gleichbleibender Zeit (Schutz gegen Raten über die Antwortzeit). */
function gleich(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/** Führt einen Job aus, wenn er fällig ist, und hält das Ergebnis fest. */
async function job(name: string, minuten: number, f: () => Promise<string>): Promise<string> {
  if (!(await dienst.rpc<boolean>('zeitplan_faellig', { p_job: name, p_minuten: minuten }))) return 'nicht fällig'
  try {
    const meldung = await f()
    await dienst.rpc('zeitplan_ergebnis', { p_job: name, p_ok: true, p_meldung: meldung })
    return meldung
  } catch (f) {
    const code = f instanceof DienstFehler ? f.code : f instanceof Error ? f.message.split(':')[0]! : 'fehler'
    await dienst.rpc('zeitplan_ergebnis', { p_job: name, p_ok: false, p_meldung: code })
    return `fehler: ${code}`
  }
}

/** Für jede verbundene Person f ausführen; Fehler einer Person halten die anderen nicht auf. */
async function fuerAlle(f: (personId: string) => Promise<number>): Promise<string> {
  const personen = await dienst.rpc<{ person_id: string }[]>('ms_verbundene', {})
  let n = 0
  let fehler = 0
  for (const p of personen) {
    try {
      n += await f(p.person_id)
    } catch {
      fehler++
    }
  }
  const anzahl = (z: number, eins: string, viele: string) => `${z} ${z === 1 ? eins : viele}`
  return `${anzahl(personen.length, 'Person', 'Personen')}, ${anzahl(n, 'Eintrag', 'Einträge')}${fehler ? `, ${fehler} Fehler` : ''}`
}

Deno.serve(async (req) => {
  const schluessel = env('ZEITPLAN_SCHLUESSEL')
  if (!schluessel || !gleich(req.headers.get('x-zeitplan-schluessel') ?? '', schluessel)) {
    return antwort(401, { ok: false, fehler: 'schluessel' })
  }
  const ein = eingerichtet()
  const ergebnis: Record<string, string> = {}

  // Datensicherung zuerst und unabhängig von Microsoft: Die Kopie in SharePoint ist ein Zusatz.
  ergebnis.datensicherung = await job('datensicherung', 5, async () => {
    const slot = await dienst.rpc<string | null>('sicherung_faellig', {})
    const r = slot ? await sicherungErstellen('automatisch', null, slot) : null
    const weg = await sicherungenAufraeumen()
    const text = !slot ? 'nicht fällig' : r ? `${r.slot}: ${r.zeilen} Zeilen` : 'läuft schon'
    return weg ? `${text}, ${weg} abgelaufen` : text
  })

  ergebnis.ausgang = await job('ausgang', 0, async () => {
    const r = await ausgangAbarbeiten(20)
    return `${r.gesendet} gesendet, ${r.fehler} Fehler`
  })
  // Was zu lange auf Freigabe wartet oder mit Fehler hängt: Glocke an Zuständige, nach einem Arbeitstag auch an die
  // Stellvertretung (höchstens einmal am Tag je Eintrag).
  ergebnis.ausgang_erinnern = await job('ausgang_erinnern', 15, async () => {
    const n = await dienst.rpc<number>('ausgang_erinnern', {})
    return `${n} erinnert`
  })

  // Automationen (Phase 12): die Datenbank macht alles ausser den Schritten, die Microsoft oder AbaNinja brauchen.
  ergebnis.automationen = await job('automationen', 0, async () => {
    const r = await dienst.rpc<Record<string, number>>('automationen_abarbeiten', { p_limit: 50 })
    const s = r.server ? await serverSchritteAbarbeiten(10) : { erledigt: 0, fehler: 0 }
    return `${r.neue_laeufe} neu, ${r.schritte} Läufe, ${s.erledigt} Server-Schritte, ${s.fehler} Fehler`
  })

  // Fristen (Phase 17): nur intern (Aufgabe und Glocke), darum ohne Microsoft und ohne Freigabe.
  ergebnis.fristen = await job('fristen', 60, async () => {
    const n = await dienst.rpc<number>('fristen_melden', {})
    return `${n} ${n === 1 ? 'Frist' : 'Fristen'} gemeldet`
  })

  // Monatsbericht der Kennzahlen (Entscheid 0045): am 1. eine Glocke für die Geschäftsleitung, nur intern.
  ergebnis.monatsbericht = await job('monatsbericht', 60, async () => {
    const n = await dienst.rpc<number>('kennzahlen_monatsbericht_melden', {})
    return n ? `${n} gemeldet` : 'nicht fällig'
  })

  // Aufgaben (Entscheid 0045): Morgen-Glocke ab «erinnern_ab», die Datenbank meldet jede Person nur einmal am Tag.
  ergebnis.aufgaben = await job('aufgaben', 60, async () => {
    const n = await dienst.rpc<number>('aufgaben_melden', {})
    return `${n} ${n === 1 ? 'Person' : 'Personen'} erinnert`
  })

  // Adressbuch (Entscheid 0049): Versicherung, SUVA, GAV der Partner laufen ab → Aufgabe und Glocke, einmal je Nachweis.
  ergebnis.partner_fristen = await job('partner_fristen', 60, async () => {
    const n = await dienst.rpc<number>('partner_fristen_melden', {})
    return `${n} ${n === 1 ? 'Nachweis' : 'Nachweise'} gemeldet`
  })

  // Fahrzeuge (02.11.2026): am Monatsanfang den Kilometerstand nachfragen, nur Glocke an die fahrende Person.
  // Wetter für «Mein Tag» (M5 A): nur PLZ von Einsätzen und Standorten, ohne Schlüssel, darum immer aktiv.
  ergebnis.wetter = await job('wetter', 60, async () => {
    const plz = await dienst.rpc<string[]>('wetter_plz', {})
    const [e] = await dienst.lies<{ wert: { parameter?: WetterParameter } }[]>(
      'einstellungen?schluessel=eq.wetter&select=wert',
    )
    const r = await wetterHolen(plz, e?.wert.parameter ?? {})
    const n = await dienst.rpc<number>('wetter_speichern', { p_zeilen: r.zeilen, p_lauf: r.lauf })
    return `${n} Tage für ${plz.length} PLZ${r.fehlend.length ? `, fehlt: ${r.fehlend.join(', ')}` : ''}`
  })

  // Rechner-Zahlen von halora.ch (Chris 29.12.2026): Berechnungen ohne Kontakt nur gezählt, für die Werbe-Kontrolle.
  // Solange die Abfrage auf der Website noch nicht live ist, meldet der Lauf das ohne Fehler.
  ergebnis.website_zahlen = await job('website_zahlen', 60, async () => {
    const r = await websiteZahlenHolen()
    if (r.art === 'nicht_eingerichtet') return 'HALORA_WEBSITE_SCHLUESSEL fehlt'
    if (r.art === 'noch_nicht_live') return `Abfrage auf halora.ch noch nicht live (${r.status})`
    const n = await dienst.rpc<number>('website_zahlen_einlesen', {
      p_mandant: 'halora',
      p_von: r.von,
      p_bis: r.bis,
      p_tage: r.zeilen,
    })
    return `${n} Zeilen ${r.von} bis ${r.bis}`
  })

  ergebnis.fuhrpark_km = await job('fuhrpark_km', 60, async () => {
    const n = await dienst.rpc<number>('fuhrpark_km_erinnern', {})
    return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
  })

  // Personal-Akte: Probezeit, Befristung, Bewilligung, nächstes Gespräch an GL/Buchhaltung und Vorgesetzte.
  ergebnis.personal_fristen = await job('personal_fristen', 60, async () => {
    const n = await dienst.rpc<number>('personal_fristen_melden', {})
    return `${n} ${n === 1 ? 'Frist' : 'Fristen'} gemeldet`
  })

  // Service (Modul-Prüfung 22A): dringende Fälle ohne Reaktion melden, nur intern (Glocke).
  ergebnis.service_eskalation = await job('service_eskalation', 15, async () => {
    const n = await dienst.rpc<number>('service_eskalieren', {})
    return `${n} ${n === 1 ? 'Fall' : 'Fälle'} gemeldet`
  })

  // Baustelle (Modul-Prüfung 23A): Zeiten, die zu lange laufen, der Person melden («Stopp vergessen?»), nur Glocke.
  ergebnis.zeiten_vergessen = await job('zeiten_vergessen', 60, async () => {
    const n = await dienst.rpc<number>('zeiten_vergessen_melden', {})
    return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
  })

  // Foto des Tages (Chris 4.11.2026): ab 18:00 Glocke ans Team, am Morgen an die Projektleitung, nur Glocke.
  ergebnis.tagesfoto = await job('tagesfoto', 60, async () => {
    const n = await dienst.rpc<number>('tagesfoto_erinnern', {})
    return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
  })

  // Abgleich AbaNinja jede Nacht (Modul-Prüfung 25A): einmal in der Stunde ab 02:00 Zürich, Änderungen der letzten
  // drei Tage (deckt einen ausgefallenen Lauf ab). Zahlungen und Lieferantenrechnungen setzt die Datenbank.
  if (ein.abaninja) {
    ergebnis.abaninja_abgleich = await job('abaninja_abgleich', 60, async () => {
      const stunde = Number(
        new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: 'numeric' }).format(new Date()),
      )
      if (stunde !== 2) return 'wartet auf die Nacht'
      const seit = new Date(Date.now() - 3 * 86_400_000).toISOString()
      const daten = await imMandat('dimension', () => abgleichDaten(seit))
      const r = await dienst.rpc<Record<string, number>>('abaninja_abgleich_anwenden', { p: daten })
      return `${r.zahlungen ?? 0} Zahlungen, ${r.belege_neu ?? 0} Lieferantenrechnungen neu`
    })
  }

  // Halora (Chris 1.1.2027): eigenes AbaNinja-Konto. Jede Stunde gehen freigegebene (gestellte) Rechnungen als
  // Entwurf hinüber und der Abgleich holt Nummer, Stand und Zahlungen zurück. Dimension bleibt beim Lauf in der Nacht.
  if (abaEingerichtet('halora')) {
    ergebnis.abaninja_halora = await job('abaninja_halora', 60, async () => {
      const offen = await dienst.rpc<string[]>('abaninja_zu_uebergeben', { p_mandant: 'halora' })
      let uebergeben = 0
      for (const id of offen) {
        try {
          await rechnungUebergeben(id, null)
          uebergeben++
        } catch (f) {
          await dienst.rpc('abaninja_uebergabe_fehler', {
            p_id: id,
            p_code: f instanceof DienstFehler ? f.code : 'fehler',
          })
        }
      }
      const seit = new Date(Date.now() - 3 * 86_400_000).toISOString()
      const daten = await imMandat('halora', () => abgleichDaten(seit))
      const r = await dienst.rpc<Record<string, number>>('abaninja_abgleich_anwenden_mandat', {
        p_mandant: 'halora',
        p: daten,
      })
      return `${uebergeben}/${offen.length} übergeben, ${r.zahlungen ?? 0} Zahlungen, ${r.belege_neu ?? 0} Lieferantenrechnungen neu`
    })
  }

  // Finanzen (Modul-Prüfung 25A): Mahnlauf montags und Spesen am Monatsanfang als Glocke an die Buchhaltung.
  ergebnis.finanzen_erinnern = await job('finanzen_erinnern', 60, async () => {
    const n = await dienst.rpc<number>('finanzen_erinnern', {})
    return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
  })

  // Dienst-Wächter (Modul-Prüfung 28A): SMS und AbaNinja hier messen, den Rest prüft die Datenbank. Ein Fehler
  // beim Messen ist selbst ein Befund (Glocke), kein Fehler des Jobs.
  ergebnis.waechter = await job('waechter', 60, async () => {
    const extern: Record<string, { ok: boolean; credits?: number; meldung?: string }> = {}
    const code = (f: unknown) =>
      f instanceof DienstFehler ? f.code : f instanceof Error ? f.message.slice(0, 80) : 'fehler'
    // Abgelehnte Zugangsdaten: höchstens einmal pro Tag neu versuchen (siehe zugangAbgelehnt)
    if (ein.sms && !(await zugangAbgelehnt())) {
      try {
        extern.sms = { ok: true, credits: await guthaben() }
      } catch (f) {
        extern.sms = { ok: false, meldung: code(f) }
      }
    }
    if (ein.abaninja) {
      try {
        await imMandat('dimension', abaTesten)
        extern.abaninja = { ok: true }
      } catch (f) {
        extern.abaninja = { ok: false, meldung: code(f) }
      }
    }
    const n = await dienst.rpc<number>('dienste_pruefen', { p_extern: extern })
    return `${n} ${n === 1 ? 'Meldung' : 'Meldungen'}`
  })

  // Empfehlung und Bewertung (Modul-Prüfung 32A): KI schätzt fällige Anfragen ein, gesendet wird nur nach Freigabe.
  ergebnis.bewertungen = await job('bewertungen', 60, () => bewertungenEinschaetzen())

  // Mein Tag (Modul-Prüfung 27A): alte Freigaben im Ausgangskorb (werktags) und «Woche in Zahlen» (montags), nur Glocke.
  ergebnis.tag_erinnern = await job('tag_erinnern', 60, async () => {
    const n = await dienst.rpc<number>('tag_erinnern', {})
    return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
  })

  // Wartungsverträge (02.11.2026): Jahresrechnungen 30 Tage vor dem Vertragsjahr als Entwurf, nur intern.
  ergebnis.wartung_ankuendigung = await job('wartung_ankuendigung', 60, async () => {
    const n = await dienst.rpc<number>('wartung_ankuendigungen', {})
    return `${n} ${n === 1 ? 'Ankündigung' : 'Ankündigungen'} im Ausgangskorb`
  })
  ergebnis.wartung = await job('wartung', 720, async () => {
    const n = await dienst.rpc<number>('wartung_jahreslauf', {})
    return `${n} ${n === 1 ? 'Jahresrechnung' : 'Jahresrechnungen'} als Entwurf`
  })

  // Einkauf (Entscheid 0041): fehlende Auftragsbestätigung, gefährdete Montage, «bestellen bis» – nur Glocke.
  ergebnis.einkauf = await job('einkauf', 60, async () => {
    const n = await dienst.rpc<number>('einkauf_melden', {})
    return `${n} ${n === 1 ? 'Meldung' : 'Meldungen'} Einkauf`
  })

  // Posteingang aus (Chris 1.12.2026: «das machen wir im outlook»): einstellungen.posteingang.aus hält Abholen,
  // Nachholen und Erinnern an; die Daten bleiben.
  const [pe] = await dienst.lies<{ wert: { aus?: boolean } }[]>('einstellungen?schluessel=eq.posteingang&select=wert')
  const posteingangAus = pe?.wert.aus === true

  // Posteingang (Phase 18): Erinnerungen nur intern (Glocke), darum ohne Microsoft.
  if (!posteingangAus)
    ergebnis.posteingang_erinnern = await job('posteingang_erinnern', 5, async () => {
      const n = await dienst.rpc<number>('posteingang_erinnern', {})
      return `${n} ${n === 1 ? 'Erinnerung' : 'Erinnerungen'}`
    })

  // Leads (02.11.2026): neue Leads ohne Anruf nach 15 Minuten melden, nach 2 Stunden an die Geschäftsleitung (nur
  // Glocke), dann Dachdaten von sonnendach.ch zu neuen Adressen. Werte in einstellungen.verkauf.
  ergebnis.leads = await job('leads', 5, async () => {
    const n = await dienst.rpc<number>('leads_erstkontakt_melden', {})
    const dach = await leadsDachAnreichern(10)
    return `${n} ${n === 1 ? 'Meldung' : 'Meldungen'}, ${dach}`
  })

  // Grossprojekte (Phase 8c): erst Gebäudedaten holen, dann einige Gebiete nach grossen Dächern durchsuchen, zuletzt
  // starke Treffer melden (nur Glocke), damit auch die neuen aus der Dachsuche gleich in der Glocke stehen.
  ergebnis.grossprojekte = await job('grossprojekte', 60, async () => {
    const angereichert = await grossprojekteAnreichern(20)
    // Bestehende PV (Bundesregister) für Grossprojekte, die noch nie geprüft wurden: ein belegtes Dach fällt heraus.
    const pv = await grossprojektePvNachtragen(20)
    const gesucht = await dachsuche()
    // Pro Woche nur die besten aus dem Vorrat in die Liste (einstellungen.grossprojekte.suche.pro_woche).
    const frei = await dienst.rpc<number>('grossprojekt_vorrat_freigeben', {})
    const r = await dienst.rpc<{ wieder: number; gemeldet: number }>('grossprojekte_melden', {})
    return `${angereichert}, ${pv}, ${gesucht}, ${frei} freigegeben, ${r.wieder} wieder zum Prüfen, ${r.gemeldet} gemeldet`
  })

  // Recherche zu neuen Grossprojekten (Eigentümer, Ansprechperson, nächste Schritte); eine pro halbe Stunde, weil die
  // Websuche bis zu zwei Minuten dauert. Ohne Schlüssel bleibt sie in der Warteschlange.
  if (kiEingerichtet()) {
    ergebnis.grossprojekte_recherche = await job('grossprojekte_recherche', 30, () => grossprojekteRecherchieren(1))
  }

  // KI-Entwürfe (Phase 13): ersetzt den Vorlagentext wartender Mails; ohne Schlüssel bleibt die Vorlage.
  if (kiEingerichtet()) {
    ergebnis.ki = await job('ki', 0, () => kiEntwuerfeAbarbeiten(2))
  }

  // Freigegebene Social-Media-Posts zur geplanten Zeit (Phase 11); ohne Verbindung bleibt der Post «Fehler».
  const so = socialEingerichtet()
  if (so.meta || so.linkedin) {
    ergebnis.social = await job('social', 0, async () => {
      const r = await postsAbarbeiten()
      return `${r.posts} Posts, ${r.fehler} Fehler`
    })
  }

  // Marketing (Entscheid 0056): Posts ohne Verbindung zum Netzwerk «von Hand» melden (Glocke «Jetzt posten»).
  ergebnis.social_von_hand = await job('social_von_hand', 5, async () => {
    const n = await dienst.rpc<number>('social_von_hand_melden', {})
    return `${n} ${n === 1 ? 'Post' : 'Posts'} gemeldet`
  })

  // Marketing: Heizung der Kunden-Gebäude aus dem Gebäuderegister (für «Wärmepumpe-Potenzial»), 20 pro Stunde.
  ergebnis.heizung = await job('heizung', 60, () => heizungenNachtragen(20))

  // SMS-Erinnerung für morgen ab der eingestellten Uhrzeit (Ortszeit Zürich); die Datenbank prüft «automatisch».
  const [sms] = await dienst.lies<{ wert: { uhrzeit?: string } }[]>(
    'einstellungen?schluessel=eq.sms_erinnerung&select=wert',
  )
  const jetzt = utcZuZuerich(new Date().toISOString())
  if (ein.sms && jetzt.slice(11, 16) >= (sms?.wert.uhrzeit ?? '16:00')) {
    ergebnis.sms = await job('sms_erinnerung', 30, async () => {
      const morgen = new Date(Date.parse(`${jetzt.slice(0, 10)}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
      const n = await dienst.rpc<number>('sms_erinnerungen_senden', {
        p_datum: morgen,
        p_leads: null,
        p_automatisch: true,
      })
      if (n) await ausgangAbarbeiten(20)
      return `${n} SMS für ${morgen}`
    })
  }

  // Ausschreibungs-Monitor: jedes Zeitfenster läuft einmal (Job pro Fenster, danach 10 Stunden gesperrt).
  const monitor = await monitorEinstellungen()
  const uhr = jetzt.slice(11, 16)
  const simap = faelligesFenster(monitor.simap_zeiten ?? ['06:52', '12:00', '17:00'], uhr)
  if (simap) {
    ergebnis.simap = await job(`simap ${simap}`, 600, async () => (await quelleLesen('simap')).meldung)
  }
  const wochentag = new Date(`${jetzt.slice(0, 10)}T12:00:00Z`).getUTCDay()
  const amtsblatt = faelligesFenster(monitor.amtsblatt_zeiten ?? ['06:52'], uhr)
  if (amtsblatt && wochentag !== 0) {
    ergebnis.amtsblatt = await job(`amtsblatt ${amtsblatt}`, 600, async () => (await quelleLesen('amtsblatt')).meldung)
  }
  if (faelligesFenster([monitor.pruefen_zeit ?? '07:00'], uhr)) {
    ergebnis.ausschreibungen = await job('ausschreibungen_pruefen', 600, async () => {
      const r = await dienst.rpc<Record<string, number>>('ausschreibungen_pruefen', {})
      // Nachweise (Betreibung, SUVA, AHV …) 30 Tage vor Ablauf als Aufgabe, einmal pro Nachweis.
      const nachweise = await dienst.rpc<number>('nachweise_melden', {})
      return [...Object.entries(r), ['nachweise', nachweise] as const].map(([k, v]) => `${k} ${v}`).join(', ')
    })
  }

  if (ein.microsoft) {
    const s = await msEinstellungen()
    ergebnis.anfragen = await job('anfragen', 5, async () => {
      // Eine Person reicht; wer keinen Zugriff auf info@ hat, wird übersprungen.
      const personen = await dienst.rpc<{ person_id: string }[]>('ms_verbundene', {})
      for (const p of personen) {
        try {
          const r = await anfragenAbholen(p.person_id, s)
          if (r.postfach_anfragen !== 'kein_zugriff' || p === personen.at(-1)) {
            return `${r.neu} neu, ${r.ergaenzt} ergänzt, ${r.geloescht} gelöscht, info@: ${r.postfach_anfragen}`
          }
        } catch {
          /* nächste Person versuchen */
        }
      }
      return 'keine verbundene Person'
    })
    ergebnis.kalender = await job('kalender', 15, () => fuerAlle((id) => kalenderAbgleichen(id, s.kalender_tage ?? 21)))
    ergebnis.mails = await job('mails', 15, async () => {
      let team = s.team_postfaecher ?? []
      return fuerAlle(async (id) => {
        const n = await mailsAbgleichen(id, 1, team)
        team = [] // Team-Postfächer nur einmal pro Lauf lesen
        return n
      })
    })
    // Nach «anfragen», damit Formular-Anfragen schon ihren Lead haben.
    if (!posteingangAus)
      ergebnis.posteingang = await job('posteingang', 5, async () => {
        let mitTeam = true
        let neu = 0
        let beantwortet = 0
        const meldung = await fuerAlle(async (id) => {
          const r = await posteingangAbholen(id, s, mitTeam)
          mitTeam = false // Team-Postfächer nur einmal pro Lauf lesen
          neu += r.neu
          beantwortet += r.beantwortet
          return r.neu
        })
        return `${meldung}; ${neu} neu, ${beantwortet} beantwortet; ${await posteingangEinordnen(15)}`
      })
    // Ältere Mails: höchstens 40 Sekunden pro Lauf, gleich verteilt, damit jede Person vorankommt.
    if (!posteingangAus)
      ergebnis.posteingang_nachholen = await job('posteingang_nachholen', 2, async () => {
        const personen = await dienst.rpc<{ person_id: string }[]>('ms_verbundene', {})
        const proPerson = 40_000 / Math.max(1, personen.length)
        let neu = 0
        let fehler = 0
        for (const p of personen) {
          try {
            neu += await posteingangNachholen(p.person_id, s, true, Date.now() + proPerson)
          } catch {
            fehler++
          }
        }
        return `${neu} ältere Mails${fehler ? `, ${fehler} Fehler` : ''}`
      })

    // Ablage vor der Sicherung: Dateien von Offerten und Projekten gehören in deren Ordner, nicht ins Kunden-Backup.
    ergebnis.ablage = await job('ablage', 5, () => ablageAbarbeiten(s))
    // Eingangsrechnungen in Compta (Administration › Compta › factures <Jahr>).
    ergebnis.eingang_ablage = await job('eingang_ablage', 2, () => eingangAblegen(s))
    ergebnis.sicherung = await job('sicherung', 30, async () => {
      const [p] = await dienst.rpc<{ person_id: string }[]>('ms_verbundene', {})
      if (!p) return 'keine verbundene Person'
      const offen = await dienst.rpc<SicherungsDokument[]>('sicherung_offen', { p_limit: 10, p_ids: null })
      let ok = 0
      for (const d of offen) if (await dokumentSichern(p.person_id, s, d)) ok++
      return `${ok} von ${offen.length} gesichert`
    })
  }
  return antwort(200, { ok: true, ergebnis })
})
