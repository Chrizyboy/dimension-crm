// Edge Function «portal»: Kundenportal «Mein Halora» (Entscheid 0074). Der Server des Portals (mein.halora.ch,
// Cloudflare-Worker) ruft hier von Server zu Server auf, ohne Supabase-Login, geschützt durch PORTAL_SCHLUESSEL im
// Kopf «Authorization: Bearer …». Der Browser der Kundin spricht nie direkt mit Supabase; ihre Sitzung hält der
// Portal-Server in einem Cookie, das Skripte nicht lesen können.
// Das Mandat folgt aus dem Schlüssel (Start: nur Halora), nie aus dem Inhalt (Entscheid 0068).
// Alle Regeln (Code, Versuche, Bremse, Sperre, was jemand sieht) stehen in der Datenbank (portal_*).
// Der Anmeldecode geht sofort per Mail hinaus, ohne Ausgangskorb: er hat keinen Inhalt zum Freigeben und ist nach
// zehn Minuten wertlos. Dasselbe gilt für den Bestätigungscode der Unterschrift (SMS als zweiter Weg). Die Einladung dagegen wartet wie alles andere auf die Freigabe.

import { antwort, CORS, fehlerAntwort } from '../_shared/antwort.ts'
import { dienst } from '../_shared/datenbank.ts'
import { sendeAlsApp } from '../_shared/graph_app.ts'
import { smsSenden } from '../_shared/aspsms.ts'
import {
  baueCodeMail,
  baueEmpfangMail,
  baueMeldungMail,
  baueUnterschriftMail,
  baueUnterschriftSms,
  imRahmen,
  portalAnfrage,
  type CodeAuftrag,
  type EmpfangAuftrag,
  type MeldungEmpfang,
  type PortalMail,
  type UnterschriftAuftrag,
} from '../_shared/portal.ts'
import { koerperLesen } from '../_shared/stoerung.ts'
import { env, gleich } from '../_shared/umgebung.ts'
import type { RahmenDaten } from '../_shared/kundenmail.ts'

declare const Deno: { serve(h: (req: Request) => Promise<Response>): unknown }

const MANDANT = 'halora'

/**
 * Sendet eine Mail des Portals im Kundenmail-Rahmen (Logo, zuständige Person, Firmenangaben). Kennt die Datenbank
 * den Rahmen noch nicht oder scheitert die Abfrage, geht die schlichte Fassung hinaus: ein Code wartet nie.
 */
async function sende(absender: string, mail: PortalMail, rahmen: Promise<RahmenDaten | null>): Promise<boolean> {
  const r = imRahmen(mail, await rahmen.catch(() => null))
  return sendeAlsApp(absender, r.mail, r.inline)
}

/** Rahmen für eine angemeldete Person. */
const rahmenFuer = (token: string) => dienst.rpc<RahmenDaten | null>('portal_mail_rahmen', { p_token: token })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return antwort(405, { ok: false, fehler: 'methode' })
  const schluessel = env('PORTAL_SCHLUESSEL')
  const absender = env('PORTAL_ABSENDER')
  if (!schluessel || !absender) return antwort(503, { ok: false, fehler: 'nicht_eingerichtet' })
  const gesendet = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!gleich(gesendet, schluessel)) return antwort(401, { ok: false, fehler: 'schluessel' })
  if (Number(req.headers.get('content-length') ?? 0) > 12_000) return antwort(413, { ok: false, fehler: 'zu_gross' })
  try {
    const a = portalAnfrage(await koerperLesen(req).catch(() => ({})))
    if (a.art === 'fehler') return antwort(400, { ok: false, fehler: a.fehler })

    if (a.art === 'code') {
      const auftrag = await dienst.rpc<CodeAuftrag>('portal_code_anfordern', { p_mandant: MANDANT, p_email: a.email })
      const mail = baueCodeMail(auftrag)
      const rahmen = () =>
        dienst.rpc<RahmenDaten | null>('portal_code_rahmen', { p_mandant: MANDANT, p_email: a.email })
      if (mail && !(await sende(absender, mail, rahmen()))) {
        // Nur die Art des Fehlers protokollieren, nie Adresse oder Code.
        console.error('portal: Versand des Codes abgelehnt')
        return antwort(502, { ok: false, fehler: 'versand' })
      }
      // Immer dieselbe Antwort, ob es die Adresse gibt oder nicht.
      return antwort(200, { ok: true })
    }
    if (a.art === 'anmelden') {
      const r = await dienst.rpc<{ ok: boolean; token?: string; gueltig_bis?: string }>('portal_anmelden', {
        p_mandant: MANDANT,
        p_email: a.email,
        p_code: a.code,
      })
      return r.ok ? antwort(200, r) : antwort(401, { ok: false, fehler: 'code' })
    }
    if (a.art === 'kontakt') {
      // Dazu die Sprachen, die das Mandat anbietet: Mit nur einer zeigt die Anmeldeseite keinen Umschalter.
      const [kontakt, sprachen] = await Promise.all([
        dienst.rpc<Record<string, string>>('portal_kontakt', { p_mandant: MANDANT, p_sprache: a.sprache }),
        // Kennt die Datenbank die Funktion noch nicht (Function vor der Migration eingespielt), gilt: beide.
        dienst.rpc<string[]>('portal_sprachen', { p_mandant: MANDANT }).catch(() => null),
      ])
      return antwort(200, { ok: true, kontakt: kontakt ?? {}, sprachen: sprachen ?? ['de', 'fr'] })
    }
    if (a.art === 'abmelden_alle') {
      await dienst.rpc('portal_abmelden_alle', { p_token: a.token })
      return antwort(200, { ok: true })
    }
    if (a.art === 'sprache') {
      await dienst.rpc('portal_sprache_setzen', { p_token: a.token, p_sprache: a.sprache })
      return antwort(200, { ok: true, sprache: a.sprache })
    }
    if (a.art === 'abmelden') {
      await dienst.rpc('portal_abmelden', { p_token: a.token })
      return antwort(200, { ok: true })
    }
    if (a.art === 'dokument') {
      // Die Datei selbst geht nie durch diese Funktion: der Portal-Server bekommt einen Link, der nach einer Minute
      // erlischt, und leitet die Kundin dorthin. Das Öffnen hat die Datenbank schon protokolliert.
      const d = await dienst.rpc<{ pfad: string; titel: string | null }>('portal_dokument', {
        p_token: a.token,
        p_fassung: a.fassung,
      })
      return antwort(200, { ok: true, titel: d.titel, url: await dienst.signiert('portal', d.pfad, 60) })
    }
    if (a.art === 'rechnung') {
      // Wie beim Dokument: nur ein Link, der nach einer Minute erlischt. Rechnungen liegen im Speicher «dokumente».
      const d = await dienst.rpc<{ pfad: string; titel: string | null }>('portal_rechnung_datei', {
        p_token: a.token,
        p_rechnung: a.rechnung,
      })
      return antwort(200, { ok: true, titel: d.titel, url: await dienst.signiert('dokumente', d.pfad, 60) })
    }
    if (a.art === 'beleg') {
      // Nur die Tatsachen der Bestätigung. Das PDF zeichnet der Portal-Server daraus, jedes Mal gleich.
      return antwort(
        200,
        await dienst.rpc<Record<string, unknown>>('portal_beleg', { p_token: a.token, p_fassung: a.fassung }),
      )
    }
    if (a.art === 'unterschrift_code') {
      // Schritt 2: beide Erklärungen sind angehakt, die Unterschrift von Hand ist gezeichnet, der Bestätigungscode
      // geht über den zweiten Weg (SMS) hinaus.
      const auftrag = await dienst.rpc<UnterschriftAuftrag>('portal_unterschrift_code', {
        p_token: a.token,
        p_fassung: a.fassung,
        p_erklaerungen: { zustimmung: a.zustimmung, berechtigung: a.berechtigung },
        p_zeichnung: a.zeichnung,
      })
      if (!auftrag.senden) return antwort(409, { ok: false, fehler: auftrag.grund ?? 'nicht_moeglich' })
      const sms = baueUnterschriftSms(auftrag)
      const mail = baueUnterschriftMail(auftrag)
      try {
        if (sms) await smsSenden(sms.an, sms.text, sms.absender)
        else if (!mail || !(await sende(absender, mail, rahmenFuer(a.token)))) throw new Error('versand')
      } catch {
        // Nur die Art des Fehlers protokollieren, nie Nummer, Adresse oder Code. Nie von selbst nochmals senden.
        console.error('portal: Versand des Bestätigungscodes gescheitert')
        return antwort(502, { ok: false, fehler: 'versand' })
      }
      return antwort(200, { ok: true, kanal: auftrag.kanal, an: auftrag.an_kurz, gueltig_min: auftrag.gueltig_min })
    }
    if (a.art === 'unterschreiben') {
      // Schritt 3: Die Datenbank prüft den Code und schliesst ab, genau einmal.
      const r = await dienst.rpc<{ ok: boolean; stand?: string; unterzeichner?: unknown; grund?: string }>(
        'portal_unterschreiben',
        { p_token: a.token, p_fassung: a.fassung, p_code: a.code },
      )
      // «code_weg»: abgelaufen oder nach zu vielen falschen Eingaben gesperrt. Die Seite bietet dann einen neuen an.
      if (!r.ok) return antwort(401, { ok: false, fehler: r.grund === 'code_weg' ? 'code_weg' : 'code' })
      // Empfangsbeleg per E-Mail. Die Unterschrift gilt auch, wenn die Mail nicht hinausgeht: Sie steht im Portal.
      try {
        const beleg = baueEmpfangMail(
          await dienst.rpc<EmpfangAuftrag>('portal_unterschrift_empfang', { p_token: a.token, p_fassung: a.fassung }),
        )
        if (beleg && !(await sende(absender, beleg, rahmenFuer(a.token)))) throw new Error('versand')
      } catch {
        console.error('portal: Empfangsbeleg nach der Unterschrift nicht gesendet')
      }
      return antwort(200, r)
    }
    if (a.art === 'anliegen') {
      // Frage, Nachricht, Störung oder Mangel. Die Datenbank macht daraus genau einen Vorgang, auch bei Wiederholung.
      const r = await dienst.rpc<{ ok: boolean; grund?: string; rueckmeldung_bis?: string; nummer?: string | null }>(
        'portal_anliegen_erfassen',
        { p_token: a.token, p_id: a.id, p_art: a.was, p_text: a.text, p_objekt: a.objekt, p_fassung: a.fassung },
      )
      if (!r.ok) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      // Empfangsbeleg per E-Mail, einmal je Meldung. Die Meldung gilt auch, wenn die Mail nicht hinausgeht.
      try {
        const beleg = baueMeldungMail(
          await dienst.rpc<MeldungEmpfang>('portal_anliegen_empfang', { p_token: a.token, p_anliegen: a.id }),
        )
        if (beleg) await sende(absender, beleg, rahmenFuer(a.token))
      } catch {
        console.error('portal: Empfangsbeleg zur Meldung nicht gesendet')
      }
      return antwort(200, { ok: true, rueckmeldung_bis: r.rueckmeldung_bis ?? null, nummer: r.nummer ?? null })
    }
    if (a.art === 'anfrage') {
      // Termin vor Ort zur Richtofferte oder eine weitere Leistung: eine Nachricht mit genau einer Aufgabe.
      const r = await dienst.rpc<{ ok: boolean; grund?: string; rueckmeldung_bis?: string; doppelt?: boolean }>(
        'portal_anfrage_erfassen',
        {
          p_token: a.token,
          p_id: a.id,
          p_zweck: a.zweck,
          p_text: a.text,
          p_fassung: a.fassung,
          p_objekt: a.objekt,
          p_leistungen: a.leistungen,
        },
      )
      if (!r.ok) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      // Empfangsbeleg wie bei jeder Meldung, einmal je Anfrage (nicht, wenn es die Anfrage schon gab).
      if (!r.doppelt) {
        try {
          const beleg = baueMeldungMail(
            await dienst.rpc<MeldungEmpfang>('portal_anliegen_empfang', { p_token: a.token, p_anliegen: a.id }),
          )
          if (beleg) await sende(absender, beleg, rahmenFuer(a.token))
        } catch {
          console.error('portal: Empfangsbeleg zur Anfrage nicht gesendet')
        }
      }
      return antwort(200, { ok: true, rueckmeldung_bis: r.rueckmeldung_bis ?? null })
    }
    if (a.art === 'termin_bestaetigen') {
      // Gilt für genau den Zeitpunkt, den die Kundin gesehen hat. Wurde der Termin verschoben: 409, Portal lädt neu.
      await dienst.rpc('portal_termin_bestaetigen', { p_token: a.token, p_termin: a.termin, p_am: a.am })
      return antwort(200, { ok: true })
    }
    if (a.art === 'termin_verschieben') {
      // «Passt nicht» ist ein Wunsch an Halora (eine Nachricht mit Aufgabe), kein Umbuchen.
      const r = await dienst.rpc<{ ok: boolean; grund?: string; rueckmeldung_bis?: string }>(
        'portal_termin_verschieben',
        {
          p_token: a.token,
          p_id: a.id,
          p_termin: a.termin,
          p_am: a.am,
          p_text: a.text,
        },
      )
      if (!r.ok) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      return antwort(200, { ok: true, rueckmeldung_bis: r.rueckmeldung_bis ?? null })
    }
    if (a.art === 'offerte_wunsch') {
      // «Bitte mit diesen Optionen»: ein Wunsch an Halora. Ob die Auswahl zusammengeht, prüft die Datenbank nochmals.
      const r = await dienst.rpc<{
        ok: boolean
        grund?: string
        rueckmeldung_bis?: string
        summe_inkl_rappen?: number
      }>('portal_offerte_wunsch', {
        p_token: a.token,
        p_id: a.id,
        p_fassung: a.fassung,
        p_auswahl: a.auswahl,
        p_bemerkung: a.bemerkung,
      })
      if (!r.ok) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      return antwort(200, {
        ok: true,
        rueckmeldung_bis: r.rueckmeldung_bis ?? null,
        summe_inkl_rappen: r.summe_inkl_rappen ?? null,
      })
    }
    if (a.art === 'vertrag_vorbereiten') {
      // «Werkvertrag unterschreiben»: Die Datenbank legt den Vertrag aus der Auswahl an und nennt, was das PDF braucht.
      // Das PDF zeichnet der Portal-Server (derselbe Code wie im CRM) und legt es über den Link direkt in den Speicher.
      const r = await dienst.rpc<{
        fertig?: boolean
        fassung_id?: string
        werkvertrag_id: string
        pfad?: string
        zeile?: unknown
        einstellung?: unknown
        stueckliste?: unknown
        mandant?: string
        unterzeichner?: string | null
      }>('portal_vertrag_vorbereiten', {
        p_token: a.token,
        p_id: a.id,
        p_fassung: a.fassung,
        p_auswahl: a.auswahl,
        p_bemerkung: a.bemerkung,
      })
      if (r.fertig || !r.pfad) {
        return antwort(200, { ok: true, fertig: true, fassung_id: r.fassung_id, werkvertrag_id: r.werkvertrag_id })
      }
      return antwort(200, {
        ok: true,
        fertig: false,
        werkvertrag_id: r.werkvertrag_id,
        upload: await dienst.uploadLink('portal', r.pfad),
        daten: {
          zeile: r.zeile,
          einstellung: r.einstellung,
          stueckliste: r.stueckliste,
          mandant: r.mandant,
          unterzeichner: r.unterzeichner ?? null,
        },
      })
    }
    if (a.art === 'vertrag_freigeben') {
      // Das PDF liegt im Speicher: jetzt wird daraus die feste Fassung, die die Kundin unterschreibt.
      const r = await dienst.rpc<{ fassung_id: string }>('portal_vertrag_freigeben', {
        p_token: a.token,
        p_werkvertrag: a.werkvertrag,
        p_sha256: a.sha256,
        p_bytes: a.bytes,
      })
      return antwort(200, { ok: true, fassung_id: r.fassung_id })
    }
    if (a.art === 'vertrag_unterschrieben') {
      // Der unterschriebene Werkvertrag: liegt er schon im Speicher, gibt es den Link darauf. Sonst bekommt der
      // Portal-Server die gelesene Fassung, die Unterschriften und, wenn die Person es erlaubt, ihre hinterlegte
      // Unterschrift für die Seite von Halora, dazu einen Link zum einmaligen Ablegen des fertigen PDF.
      const r = await dienst.rpc<{
        nummer: string
        sprache: string
        ort: string | null
        pfad_fassung: string
        pfad_fertig: string
        vorhanden: boolean
        unterschriften: unknown
        halora: { name: string; am: string | null; pfad_bild: string | null } | null
      }>('portal_vertrag_unterschrieben', { p_token: a.token, p_fassung: a.fassung })
      const bild = r.halora?.pfad_bild
      return antwort(200, {
        ok: true,
        nummer: r.nummer,
        sprache: r.sprache,
        ort: r.ort,
        unterschriften: r.unterschriften,
        halora: r.halora
          ? {
              name: r.halora.name,
              am: r.halora.am,
              bild_url:
                bild && !r.vorhanden ? await dienst.signiert('unterschriften', bild, 60).catch(() => null) : null,
            }
          : null,
        fertig_url: r.vorhanden ? await dienst.signiert('portal', r.pfad_fertig, 60) : null,
        fassung_url: r.vorhanden ? null : await dienst.signiert('portal', r.pfad_fassung, 60),
        // Gibt es die Datei inzwischen (zwei Abrufe gleichzeitig), lehnt der Speicher den Link ab: dann ohne Ablegen.
        upload: r.vorhanden ? null : await dienst.uploadLink('portal', r.pfad_fertig).catch(() => null),
      })
    }
    if (a.art === 'upload_beginnen') {
      // Stromrechnung oder Foto: Die Datenbank merkt sich die Datei und nennt den Ablageort. Die Datei selbst legt
      // der Portal-Server über den Link direkt in den Speicher, sie geht nie durch diese Funktion.
      const r = await dienst.rpc<{ ok: boolean; grund?: string; pfad?: string; fertig?: boolean; vorhanden?: boolean }>(
        'portal_upload_beginnen',
        {
          p_token: a.token,
          p_id: a.id,
          p_art: a.was,
          p_name: a.name,
          p_typ: a.typ,
          p_bytes: a.bytes,
          p_objekt: a.objekt,
        },
      )
      if (!r.ok || !r.pfad) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      const da = !!r.fertig || !!r.vorhanden
      return antwort(200, {
        ok: true,
        fertig: !!r.fertig,
        vorhanden: da,
        url: da ? null : await dienst.uploadLink('dokumente', r.pfad),
      })
    }
    if (a.art === 'upload_datei') {
      // Eigenen Upload wieder ansehen: wie beim Dokument nur ein Link, der nach einer Minute erlischt.
      const d = await dienst.rpc<{ pfad: string; titel: string | null }>('portal_upload_datei', {
        p_token: a.token,
        p_id: a.id,
      })
      return antwort(200, { ok: true, titel: d.titel, url: await dienst.signiert('dokumente', d.pfad, 60) })
    }
    if (a.art === 'protokoll_datei') {
      // Inbetriebnahme-Protokoll: das freigegebene PDF des IBN-Rapports, als Link für eine Minute.
      const d = await dienst.rpc<{ pfad: string; titel: string | null }>('portal_protokoll_datei', {
        p_token: a.token,
        p_id: a.id,
      })
      return antwort(200, { ok: true, titel: d.titel, url: await dienst.signiert('dokumente', d.pfad, 60) })
    }
    if (a.art === 'variante_datei') {
      // PDF einer Variante der Offerte: liegt in der Ablage der Offerte, als Link für eine Minute.
      const d = await dienst.rpc<{ pfad: string; titel: string | null }>('portal_variante_datei', {
        p_token: a.token,
        p_fassung: a.fassung,
        p_k: a.variante,
      })
      return antwort(200, { ok: true, titel: d.titel, url: await dienst.signiert('dokumente', d.pfad, 60) })
    }
    if (a.art === 'variante_waehlen') {
      // Die Wahl tut dasselbe wie in Halora Work; Verlauf und Glocke setzt die Datenbank.
      await dienst.rpc('portal_variante_waehlen', { p_token: a.token, p_fassung: a.fassung, p_k: a.variante })
      return antwort(200, { ok: true })
    }
    if (a.art === 'upload_zurueck') {
      // Zurückziehen heisst Papierkorb in Halora Work: Die Datei bleibt wiederherstellbar.
      await dienst.rpc('portal_upload_zurueckziehen', { p_token: a.token, p_id: a.id })
      return antwort(200, { ok: true })
    }
    if (a.art === 'anliegen_anhang') {
      // Foto zur Störungs- oder Mangelmeldung: Das Dokument wandert an den Service-Fall.
      await dienst.rpc('portal_anliegen_anhang', { p_token: a.token, p_anliegen: a.anliegen, p_upload: a.upload })
      return antwort(200, { ok: true })
    }
    if (a.art === 'rueckfrage') {
      const r = await dienst.rpc<{ ok: boolean; grund?: string; rueckmeldung_bis?: string; doppelt?: boolean }>(
        'portal_anliegen_rueckfrage',
        { p_token: a.token, p_id: a.id, p_zu: a.zu, p_text: a.text },
      )
      if (!r.ok) return antwort(429, { ok: false, fehler: r.grund ?? 'gebremst' })
      // Empfangsbeleg wie bei jeder Meldung, einmal je Rückfrage.
      if (!r.doppelt) {
        try {
          const beleg = baueMeldungMail(
            await dienst.rpc<MeldungEmpfang>('portal_anliegen_empfang', { p_token: a.token, p_anliegen: a.id }),
          )
          if (beleg) await sende(absender, beleg, rahmenFuer(a.token))
        } catch {
          console.error('portal: Empfangsbeleg zur Rückfrage nicht gesendet')
        }
      }
      return antwort(200, { ok: true, rueckmeldung_bis: r.rueckmeldung_bis ?? null })
    }
    if (a.art === 'upload_abschliessen') {
      // Erst jetzt, wenn die Datei wirklich im Speicher liegt, entsteht das Dokument in der Kundenakte.
      await dienst.rpc('portal_upload_abschliessen', { p_token: a.token, p_id: a.id })
      return antwort(200, { ok: true })
    }
    return antwort(200, { ok: true, sicht: await dienst.rpc('portal_sicht', { p_token: a.token }) })
  } catch (f) {
    const code = (f as { code?: unknown } | null)?.code
    if (code === 'portal.sitzung') return antwort(401, { ok: false, fehler: 'sitzung' })
    if (code === 'portal.sprache') return antwort(400, { ok: false, fehler: 'sprache' })
    if (code === 'portal.dokument_unbekannt') return antwort(404, { ok: false, fehler: 'dokument' })
    if (code === 'portal.beleg_fehlt') return antwort(404, { ok: false, fehler: 'beleg' })
    if (code === 'portal.frist_vorbei') return antwort(409, { ok: false, fehler: 'frist' })
    if (code === 'portal.erklaerung_fehlt') return antwort(400, { ok: false, fehler: 'erklaerung' })
    if (code === 'portal.zeichnung_fehlt') return antwort(400, { ok: false, fehler: 'zeichnung' })
    if (code === 'portal.unterschrift_aus') return antwort(403, { ok: false, fehler: 'unterschrift_aus' })
    if (code === 'portal.nicht_berechtigt') return antwort(403, { ok: false, fehler: 'berechtigung' })
    if (code === 'portal.anliegen_unbekannt') return antwort(404, { ok: false, fehler: 'anliegen' })
    if (code === 'portal.anliegen_text') return antwort(400, { ok: false, fehler: 'text' })
    if (code === 'portal.anliegen_art' || code === 'portal.anfrage_zweck')
      return antwort(400, { ok: false, fehler: 'art' })
    if (code === 'portal.anfrage_leistung') return antwort(400, { ok: false, fehler: 'leistung' })
    if (code === 'portal.wahl_ungueltig' || code === 'portal.wahl_leer')
      return antwort(400, { ok: false, fehler: 'auswahl' })
    if (
      code === 'portal.wahl_aus' ||
      code === 'portal.offerte_abgelaufen' ||
      code === 'portal.offerte_zu' ||
      code === 'portal.vertrag_aus' ||
      code === 'auftrag.kondition_unbekannt' ||
      code === 'auftrag.anzahlung_fehlt'
    )
      return antwort(409, { ok: false, fehler: 'geaendert' })
    if (code === 'portal.variante_unbekannt') return antwort(404, { ok: false, fehler: 'variante' })
    // Inzwischen bestellt, Wunsch offen, Vertrag da oder Frist vorbei: Die Seite lädt den Stand neu.
    if (code === 'portal.variante_fest') return antwort(409, { ok: false, fehler: 'geaendert' })
    if (code === 'portal.vertrag_besteht') return antwort(409, { ok: false, fehler: 'vertrag_besteht' })
    if (code === 'portal.termin_unbekannt') return antwort(404, { ok: false, fehler: 'termin' })
    if (code === 'portal.termin_geaendert') return antwort(409, { ok: false, fehler: 'geaendert' })
    if (code === 'portal.upload_typ') return antwort(415, { ok: false, fehler: 'typ' })
    if (code === 'portal.upload_gross') return antwort(413, { ok: false, fehler: 'zu_gross' })
    if (code === 'portal.upload_art') return antwort(400, { ok: false, fehler: 'art' })
    if (code === 'portal.upload_unbekannt') return antwort(404, { ok: false, fehler: 'upload' })
    if (code === 'portal.upload_fehlt') return antwort(409, { ok: false, fehler: 'datei_fehlt' })
    if (code === 'portal.anhang_viele') return antwort(409, { ok: false, fehler: 'anhang_viele' })
    if (code === 'portal.rueckfrage_offen') return antwort(409, { ok: false, fehler: 'rueckfrage_offen' })
    return fehlerAntwort(f)
  }
})
