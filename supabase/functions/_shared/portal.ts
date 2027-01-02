// Kundenportal «Mein Halora» (Entscheid 0074): prüft die Anfragen des Portal-Servers an die Edge Function «portal»,
// bevor etwas die Datenbank erreicht, und baut die Mail mit dem Anmeldecode. Reine Funktionen, darum hier testbar.

import { terminAnfrage, type TerminAnfrage } from './portal_termin.ts'
import { uploadAnfrage, type UploadAnfrage } from './portal_upload.ts'
import { vertragAnfrage, type VertragAnfrage } from './portal_vertrag.ts'
import { zweckAnfrage, type ZweckAnfrage } from './portal_anfrage.ts'
import { ERGAENZUNG_AKTIONEN, ergaenzungAnfrage, type ErgaenzungAnfrage } from './portal_ergaenzung.ts'
import { wahlAnfrage, type WahlAnfrage } from './portal_wahl.ts'
import { leseZeichnung, type Zeichnung } from './portal_zeichnung.ts'
import { kundenRahmen, type InlineBild, type RahmenDaten } from './kundenmail.ts'

/** Was das Portal will. */
export type PortalAnfrage =
  | { art: 'code'; email: string }
  | { art: 'anmelden'; email: string; code: string }
  | { art: 'kontakt'; sprache: 'de' | 'fr' }
  | { art: 'sicht'; token: string }
  | { art: 'abmelden'; token: string }
  | { art: 'abmelden_alle'; token: string }
  | { art: 'sprache'; token: string; sprache: 'de' | 'fr' }
  | { art: 'dokument'; token: string; fassung: string }
  | { art: 'beleg'; token: string; fassung: string }
  | { art: 'rechnung'; token: string; rechnung: string }
  | {
      art: 'unterschrift_code'
      token: string
      fassung: string
      zustimmung: boolean
      berechtigung: boolean
      zeichnung: Zeichnung | null
    }
  | { art: 'unterschreiben'; token: string; fassung: string; code: string }
  | {
      art: 'anliegen'
      token: string
      id: string
      was: AnliegenArt
      text: string
      objekt: string | null
      fassung: string | null
    }
  | UploadAnfrage
  | TerminAnfrage
  | WahlAnfrage
  | ZweckAnfrage
  | ErgaenzungAnfrage
  | VertragAnfrage
  | { art: 'fehler'; fehler: string }

/** Was eine Kundin im Portal melden kann. Die Datenbank kennt dieselben Arten (portal_anliegen). */
export const ANLIEGEN_ARTEN = ['frage', 'nachricht', 'stoerung', 'mangel'] as const
export type AnliegenArt = (typeof ANLIEGEN_ARTEN)[number]
/** Längste Meldung aus dem Portal. Die Datenbank liesse mehr zu; so bleibt die Anfrage klein. */
export const ANLIEGEN_MAX = 2000

const MAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s.]{2,}$/
const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Liest und prüft den Körper. Unbekanntes wird abgewiesen, nie weitergereicht. */
export function portalAnfrage(k: unknown): PortalAnfrage {
  const o = (k && typeof k === 'object' ? k : {}) as Record<string, unknown>
  const text = (w: unknown) => (typeof w === 'string' ? w.trim() : '')
  if (o.aktion === 'code' || o.aktion === 'anmelden') {
    const email = text(o.email).toLowerCase()
    if (email.length > 254 || !MAIL.test(email)) return { art: 'fehler', fehler: 'email' }
    if (o.aktion === 'code') return { art: 'code', email }
    // Leerschläge und Bindestriche beim Abtippen sind erlaubt, es zählen nur die sechs Ziffern.
    const code = text(o.code).replace(/[\s-]/g, '')
    if (!/^\d{6}$/.test(code)) return { art: 'fehler', fehler: 'code' }
    return { art: 'anmelden', email, code }
  }
  // Telefon und E-Mail der Firma für die Anmeldeseite: öffentliche Angaben, darum ohne Sitzung.
  if (o.aktion === 'kontakt') return { art: 'kontakt', sprache: o.sprache === 'fr' ? 'fr' : 'de' }
  if (o.aktion === 'sicht' || o.aktion === 'abmelden' || o.aktion === 'abmelden_alle') {
    const token = text(o.token)
    if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
    return { art: o.aktion, token }
  }
  if (o.aktion === 'sprache') {
    const token = text(o.token)
    if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
    if (o.sprache !== 'de' && o.sprache !== 'fr') return { art: 'fehler', fehler: 'sprache' }
    return { art: 'sprache', token, sprache: o.sprache }
  }
  if (o.aktion === 'rechnung') {
    // Das abgelegte PDF einer Rechnung. Ob die Person sie sehen darf, prüft die Datenbank.
    const token = text(o.token)
    if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
    const rechnung = text(o.rechnung).toLowerCase()
    if (!UUID.test(rechnung)) return { art: 'fehler', fehler: 'dokument' }
    return { art: 'rechnung', token, rechnung }
  }
  if (
    o.aktion === 'dokument' ||
    o.aktion === 'beleg' ||
    o.aktion === 'unterschrift_code' ||
    o.aktion === 'unterschreiben'
  ) {
    const token = text(o.token)
    if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
    const fassung = text(o.fassung).toLowerCase()
    if (!UUID.test(fassung)) return { art: 'fehler', fehler: 'dokument' }
    if (o.aktion === 'dokument') return { art: 'dokument', token, fassung }
    if (o.aktion === 'beleg') return { art: 'beleg', token, fassung }
    if (o.aktion === 'unterschrift_code') {
      // Nur ein echtes «true» zählt als Häkchen, kein Text und keine Zahl.
      return {
        art: 'unterschrift_code',
        token,
        fassung,
        zustimmung: o.zustimmung === true,
        berechtigung: o.berechtigung === true,
        // Die Unterschrift von Hand: nur Striche. Ob sie verlangt ist, entscheidet die Datenbank.
        zeichnung: leseZeichnung(o.zeichnung),
      }
    }
    const code = text(o.code).replace(/[\s-]/g, '')
    if (!/^\d{6}$/.test(code)) return { art: 'fehler', fehler: 'code' }
    return { art: 'unterschreiben', token, fassung, code }
  }
  if (o.aktion === 'anliegen') {
    const token = text(o.token)
    if (!TOKEN.test(token)) return { art: 'fehler', fehler: 'sitzung' }
    // Die ID kommt vom Gerät: dieselbe Meldung zweimal gesendet bleibt ein Vorgang.
    const id = text(o.id).toLowerCase()
    if (!UUID.test(id)) return { art: 'fehler', fehler: 'anliegen' }
    const was = ANLIEGEN_ARTEN.find((a) => a === o.was)
    if (!was) return { art: 'fehler', fehler: 'art' }
    const inhalt = text(o.text)
    if (inhalt.length < 2 || inhalt.length > ANLIEGEN_MAX) return { art: 'fehler', fehler: 'text' }
    const wahl = (w: unknown): string | null | false => {
      if (w === undefined || w === null || w === '') return null
      const s = text(w).toLowerCase()
      return UUID.test(s) ? s : false
    }
    const objekt = wahl(o.objekt)
    const fassung = wahl(o.fassung)
    if (objekt === false) return { art: 'fehler', fehler: 'objekt' }
    if (fassung === false) return { art: 'fehler', fehler: 'dokument' }
    return { art: 'anliegen', token, id, was, text: inhalt, objekt, fassung }
  }
  if (o.aktion === 'upload_beginnen' || o.aktion === 'upload_abschliessen') return uploadAnfrage(o)
  if (o.aktion === 'termin_bestaetigen' || o.aktion === 'termin_verschieben') return terminAnfrage(o)
  if (o.aktion === 'offerte_wunsch' || o.aktion === 'vertrag_vorbereiten') return wahlAnfrage(o)
  if (o.aktion === 'anfrage') return zweckAnfrage(o)
  if (ERGAENZUNG_AKTIONEN.some((x) => x === o.aktion)) return ergaenzungAnfrage(o)
  if (o.aktion === 'vertrag_freigeben' || o.aktion === 'vertrag_unterschrieben') return vertragAnfrage(o)
  return { art: 'fehler', fehler: 'aktion' }
}

/** Eine Mail des Portals: `html` ist die schlichte Fassung, `inhalt` nur der Text für den Kundenmail-Rahmen. */
export interface PortalMail {
  an: string
  betreff: string
  html: string
  inhalt: string
}

/** Absatz im Kundenmail-Rahmen. Nebentext in #4b4b52 (Kontrast über 6:1), nie kleiner als 13 px. */
const absatz = (text: string, neben = false) =>
  `<p style="margin:0 0 14px 0${neben ? ';font-size:13px;color:#4b4b52' : ''}">${text}</p>`

/** Telefonnummer, die am Handy nicht mitten in der Zahl umbricht. */
const amStueck = (nr: string) => (nr ? `<span style="white-space:nowrap">${nr}</span>` : '')

/**
 * Setzt eine Mail des Portals in den Kundenmail-Rahmen (Logo, zuständige Person, Firmenangaben; Entscheid 0089).
 * Ohne Angaben aus der Datenbank bleibt die schlichte Fassung: der Rahmen darf einen Code nie aufhalten. Bewusst
 * ohne Knopf zum Portal und ohne Impressum-Link: in diesen Mails steht kein Link ins Web, damit niemand lernt,
 * sich über einen Link aus einer Mail anzumelden.
 */
export function imRahmen(
  mail: PortalMail,
  daten: RahmenDaten | null | undefined,
): { mail: { an: string; betreff: string; html: string }; inline: InlineBild[] } {
  const schlicht = { an: mail.an, betreff: mail.betreff, html: mail.html }
  if (!daten || typeof daten !== 'object' || !daten.mandant) return { mail: schlicht, inline: [] }
  const firma = daten.firma ? { ...daten.firma, impressum: null, datenschutz: null } : null
  const r = kundenRahmen(mail.inhalt, { ...daten, firma, portal: null })
  return { mail: { ...schlicht, html: r.html }, inline: r.inline }
}

/** Antwort der Datenbank auf «Code anfordern» (portal_code_anfordern). */
export interface CodeAuftrag {
  senden: boolean
  an?: string
  code?: string
  sprache?: string
  name?: string
  absender?: string
  gueltig_min?: number
}

const TEXTE = {
  de: {
    betreff: (a: string) => `Ihr Code für «Mein ${a}»`,
    hallo: (n: string) => `Guten Tag ${n}`,
    text: 'Mit diesem Code melden Sie sich an:',
    gueltig: (m: number) => `Der Code gilt ${m} Minuten und nur einmal.`,
    fuss: 'Haben Sie keinen Code angefordert? Dann müssen Sie nichts tun. Ohne den Code kann sich niemand anmelden. Wir fragen Sie nie am Telefon nach diesem Code.',
  },
  fr: {
    betreff: (a: string) => `Votre code pour « Mein ${a} »`,
    hallo: (n: string) => `Bonjour ${n}`,
    text: 'Connectez-vous avec ce code :',
    gueltig: (m: number) => `Le code est valable ${m} minutes et une seule fois.`,
    fuss: 'Vous n’avez pas demandé de code ? Vous n’avez rien à faire. Sans ce code, personne ne peut se connecter. Nous ne vous demandons jamais ce code par téléphone.',
  },
}

/** Fremde Texte (Name aus dem CRM) für HTML entschärfen. */
function sicher(s: string): string {
  return s.replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z] ?? z)
}

/**
 * Baut die Mail mit dem Anmeldecode. Bewusst ohne Link: wer den Code will, tippt ihn im offenen Portal ein. So
 * lernt niemand, in einer Mail von «Halora» auf einen Link zu klicken und sich dort anzumelden.
 */
export function baueCodeMail(a: CodeAuftrag): PortalMail | null {
  if (!a.senden || !a.an || !a.code || !/^\d{6}$/.test(a.code)) return null
  return codeMail(a, TEXTE[a.sprache === 'fr' ? 'fr' : 'de'])
}

/** Antwort der Datenbank auf «Bestätigungscode anfordern» (portal_unterschrift_code). */
export interface UnterschriftAuftrag extends CodeAuftrag {
  grund?: string
  kanal?: 'sms' | 'mail'
  an_kurz?: string
  nummer?: string
  text?: string
  sms_absender?: string
}

const TEXTE_UNTERSCHRIFT = {
  de: {
    betreff: (a: string) => `Ihr Bestätigungscode für den Werkvertrag bei ${a}`,
    hallo: (n: string) => `Guten Tag ${n}`,
    text: 'Mit diesem Code schliessen Sie Ihren Werkvertrag verbindlich ab:',
    gueltig: (m: number) => `Der Code gilt ${m} Minuten, nur einmal und nur für diese Fassung des Vertrags.`,
    fuss: 'Haben Sie keinen Code angefordert? Dann müssen Sie nichts tun, ohne den Code wird nichts abgeschlossen. Wir fragen Sie nie am Telefon nach diesem Code.',
  },
  fr: {
    betreff: (a: string) => `Votre code de confirmation pour le contrat chez ${a}`,
    hallo: (n: string) => `Bonjour ${n}`,
    text: 'Avec ce code, vous concluez votre contrat d’entreprise de manière ferme :',
    gueltig: (m: number) =>
      `Le code est valable ${m} minutes, une seule fois et uniquement pour cette version du contrat.`,
    fuss: 'Vous n’avez pas demandé de code ? Vous n’avez rien à faire, rien n’est conclu sans ce code. Nous ne vous demandons jamais ce code par téléphone.',
  },
}

/** Mail mit dem Bestätigungscode für die Unterschrift (wenn der Kanal «mail» eingestellt ist). Ohne Link. */
export function baueUnterschriftMail(a: UnterschriftAuftrag): PortalMail | null {
  if (!a.senden || a.kanal !== 'mail' || !a.an || !a.code || !/^\d{6}$/.test(a.code)) return null
  return codeMail(a, TEXTE_UNTERSCHRIFT[a.sprache === 'fr' ? 'fr' : 'de'])
}

/** SMS mit dem Bestätigungscode: Nummer, Text und Absender kommen fertig aus der Datenbank. */
export function baueUnterschriftSms(a: UnterschriftAuftrag): { an: string; text: string; absender: string } | null {
  if (!a.senden || a.kanal !== 'sms' || !a.an || !a.code || !a.text) return null
  if (!/^\+417[5-9]\d{7}$/.test(a.an) || !a.text.includes(a.code)) return null
  return { an: a.an, text: a.text.slice(0, 300), absender: a.sms_absender || 'Halora' }
}

/** Antwort der Datenbank auf «Empfangsbeleg nach der Unterschrift» (portal_unterschrift_empfang). */
export interface EmpfangAuftrag {
  senden: boolean
  an?: string
  sprache?: string
  name?: string
  absender?: string
  nummer?: string | null
  am?: string | null
  stand?: string
  fuer_halora?: string | null
  telefon?: string | null
}

const TEXTE_EMPFANG = {
  de: {
    betreff: (n: string) => `Ihre Unterschrift ist eingegangen${n ? `: Werkvertrag ${n}` : ''}`,
    hallo: (n: string) => `Guten Tag ${n}`,
    text: (n: string, tag: string, zeit: string) =>
      `Sie haben den Werkvertrag${n ? ` ${n}` : ''} am ${tag} um ${zeit} Uhr im Kundenportal unterschrieben. Vielen Dank.`,
    beide: (p: string, a: string) => `Für ${a} hat ${p} unterschrieben. Der Vertrag ist damit abgeschlossen.`,
    alle: 'Auf Ihrer Seite haben damit alle unterschrieben.',
    teil: 'Der Vertrag ist abgeschlossen, sobald alle eingetragenen Personen unterschrieben haben.',
    wo: 'Den unterschriebenen Vertrag und den Nachweis Ihrer Unterschrift finden Sie im Kundenportal unter «Unterlagen».',
    fuss: (t: string) =>
      `Haben Sie nicht unterschrieben? Dann melden Sie sich bitte sofort bei uns${t ? `: ${t}` : ''}.`,
  },
  fr: {
    betreff: (n: string) => `Votre signature nous est parvenue${n ? ` : contrat ${n}` : ''}`,
    hallo: (n: string) => `Bonjour ${n}`,
    text: (n: string, tag: string, zeit: string) =>
      `Vous avez signé le contrat d’entreprise${n ? ` ${n}` : ''} le ${tag} à ${zeit.replace('.', ' h ')} dans le portail client. Merci.`,
    beide: (p: string, a: string) => `${p} a signé pour ${a}. Le contrat est ainsi conclu.`,
    alle: 'De votre côté, toutes les personnes ont ainsi signé.',
    teil: 'Le contrat est conclu dès que toutes les personnes inscrites ont signé.',
    wo: 'Vous trouvez le contrat signé et la preuve de votre signature dans le portail client, sous « Documents ».',
    fuss: (t: string) => `Vous n’avez pas signé ? Contactez-nous immédiatement${t ? ` : ${t}` : ''}.`,
  },
}

/** Tag und Uhrzeit in der Schweiz, wie sie in der Mail stehen. */
function schweiz(iso: string): { tag: string; zeit: string } | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const teile = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const t = (art: string) => teile.find((x) => x.type === art)?.value ?? ''
  // Uhrzeit wie im Portal und auf dem Nachweis: «14.32 Uhr».
  return { tag: `${t('day')}.${t('month')}.${t('year')}`, zeit: `${Number(t('hour'))}.${t('minute')}` }
}

/**
 * Empfangsbeleg nach der Unterschrift: was, wann, und wo Vertrag und Nachweis liegen. Ohne Link und ohne Preis, wie
 * die Code-Mails. Geht von selbst hinaus (Chris 29.12.2026: «Nur Anmelde-Codes und Empfangsbelege»).
 */
export function baueEmpfangMail(a: EmpfangAuftrag): PortalMail | null {
  const wann = a.am ? schweiz(a.am) : null
  if (!a.senden || !a.an || !wann) return null
  const t = TEXTE_EMPFANG[a.sprache === 'fr' ? 'fr' : 'de']
  const absender = sicher(a.absender || 'Halora Energie')
  const nummer = sicher(a.nummer ?? '')
  const telefon = /^\+?[0-9][0-9 ]{6,20}$/.test(a.telefon ?? '') ? (a.telefon ?? '') : ''
  const stand = a.stand !== 'unterzeichnet' ? t.teil : a.fuer_halora ? t.beide(sicher(a.fuer_halora), absender) : t.alle
  const zeile = (text: string, stil = 'font-size:16px;margin:0 0 12px 0') => `<p style="${stil}">${text}</p>`
  return {
    an: a.an,
    betreff: t.betreff(a.nummer ?? ''),
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;padding:24px 0"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:16px;border-top:4px solid #e8a317">
<tr><td style="padding:28px 28px 0 28px;font-family:Segoe UI,Arial,sans-serif;color:#1d1d1f">
<p style="font-size:13px;font-weight:600;letter-spacing:.04em;margin:0 0 16px 0">${absender}</p>
${zeile(t.hallo(sicher(a.name || '')), 'font-size:16px;margin:0 0 8px 0')}
${zeile(t.text(nummer, wann.tag, wann.zeit))}
${zeile(stand)}
${zeile(t.wo)}
${zeile(t.fuss(telefon), 'font-size:13px;color:#4b4b52;margin:24px 0 28px 0')}
</td></tr></table></td></tr></table>`,
    inhalt: [
      absatz(t.hallo(sicher(a.name || ''))),
      absatz(t.text(nummer, wann.tag, wann.zeit)),
      absatz(stand),
      absatz(t.wo),
      absatz(t.fuss(amStueck(telefon)), true),
    ].join(''),
  }
}

/** Auftrag der Datenbank für den Empfangsbeleg einer Meldung aus dem Portal (`portal_anliegen_empfang`). */
export interface MeldungEmpfang {
  senden: boolean
  an?: string
  sprache?: string
  name?: string
  absender?: string
  art?: string
  am?: string | null
  bis?: string | null
  nummer?: string | null
  telefon?: string | null
}

const TEXTE_MELDUNG = {
  de: {
    was: { frage: 'Ihre Frage', nachricht: 'Ihre Nachricht', stoerung: 'Ihre Störungsmeldung', mangel: 'Ihre Meldung' },
    betreff: (w: string, n: string) => `${w} ist bei uns eingegangen${n ? ` (${n})` : ''}`,
    hallo: (n: string) => `Guten Tag ${n}`,
    text: (w: string, tag: string, zeit: string) =>
      `${w} vom ${tag}, ${zeit} Uhr, ist bei uns eingegangen. Vielen Dank.`,
    nummer: (n: string) => `Sie läuft bei uns unter der Nummer ${n}.`,
    bis: (tag: string) => `Wir melden uns bis spätestens ${tag} bei Ihnen.`,
    wo: 'Ihre Meldung und unsere Antwort finden Sie im Kundenportal unter «Hilfe».',
    fuss: (t: string) => `Ist es dringend? Dann rufen Sie uns bitte an${t ? `: ${t}` : ''}.`,
  },
  fr: {
    was: {
      frage: 'Votre question',
      nachricht: 'Votre message',
      stoerung: 'Votre annonce de panne',
      mangel: 'Votre annonce',
    },
    betreff: (w: string, n: string) => `${w} nous est bien parvenue${n ? ` (${n})` : ''}`,
    hallo: (n: string) => `Bonjour ${n}`,
    text: (w: string, tag: string, zeit: string) =>
      `${w} du ${tag} à ${zeit.replace('.', ' h ')} nous est bien parvenue. Merci.`,
    nummer: (n: string) => `Elle porte chez nous le numéro ${n}.`,
    bis: (tag: string) => `Nous vous répondons au plus tard le ${tag}.`,
    wo: 'Vous trouvez votre annonce et notre réponse dans le portail client, sous « Aide ».',
    fuss: (t: string) => `C’est urgent ? Appelez-nous${t ? ` : ${t}` : ''}.`,
  },
}

/**
 * Empfangsbeleg für eine Frage, Nachricht, Störung oder einen Mangel aus dem Portal: was eingegangen ist, bis wann
 * wir uns melden, und die Telefonnummer für Dringendes. Ohne Link und ohne den Text des Kunden.
 */
export function baueMeldungMail(a: MeldungEmpfang): PortalMail | null {
  const wann = a.am ? schweiz(a.am) : null
  if (!a.senden || !a.an || !wann) return null
  const fr = a.sprache === 'fr'
  const t = TEXTE_MELDUNG[fr ? 'fr' : 'de']
  // «Votre message» ist männlich, die anderen drei sind weiblich: die Endung folgt dem Wort.
  const was = t.was[(a.art ?? '') as keyof typeof t.was] ?? t.was.nachricht
  const maennlich = fr && a.art === 'nachricht'
  const m = (satz: string) => (maennlich ? satz.replace('parvenue', 'parvenu').replace('Elle porte', 'Il porte') : satz)
  const absender = sicher(a.absender || 'Halora Energie')
  const nummer = /^[A-Za-z0-9-]{1,20}$/.test(a.nummer ?? '') ? (a.nummer ?? '') : ''
  const telefon = /^\+?[0-9][0-9 ]{6,20}$/.test(a.telefon ?? '') ? (a.telefon ?? '') : ''
  const bis = /^\d{4}-\d{2}-\d{2}$/.test(a.bis ?? '') ? (a.bis ?? '').split('-').reverse().join('.') : ''
  const zeile = (text: string, stil = 'font-size:16px;margin:0 0 12px 0') => `<p style="${stil}">${text}</p>`
  return {
    an: a.an,
    betreff: m(t.betreff(was, nummer)),
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;padding:24px 0"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:16px;border-top:4px solid #e8a317">
<tr><td style="padding:28px 28px 0 28px;font-family:Segoe UI,Arial,sans-serif;color:#1d1d1f">
<p style="font-size:13px;font-weight:600;letter-spacing:.04em;margin:0 0 16px 0">${absender}</p>
${zeile(t.hallo(sicher(a.name || '')), 'font-size:16px;margin:0 0 8px 0')}
${zeile(m(t.text(was, wann.tag, wann.zeit)))}
${nummer ? zeile(m(t.nummer(nummer))) : ''}
${bis ? zeile(t.bis(bis)) : ''}
${zeile(t.wo)}
${zeile(t.fuss(telefon), 'font-size:13px;color:#4b4b52;margin:24px 0 28px 0')}
</td></tr></table></td></tr></table>`,
    inhalt: [
      absatz(t.hallo(sicher(a.name || ''))),
      absatz(m(t.text(was, wann.tag, wann.zeit))),
      nummer ? absatz(m(t.nummer(nummer))) : '',
      bis ? absatz(t.bis(bis)) : '',
      absatz(t.wo),
      absatz(t.fuss(amStueck(telefon)), true),
    ].join(''),
  }
}

type CodeTexte = (typeof TEXTE)['de']

/** Gemeinsames Gerüst der Mails mit einem Code. */
function codeMail(a: CodeAuftrag, t: CodeTexte): PortalMail {
  const absender = sicher(a.absender || 'Halora Energie')
  const marke = absender.split(' ')[0] ?? absender
  const zahl = a.code ?? ''
  const code = `${zahl.slice(0, 3)} ${zahl.slice(3)}`
  return {
    an: a.an ?? '',
    betreff: t.betreff(marke),
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;padding:24px 0"><tr><td align="center">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:16px;border-top:4px solid #e8a317">
<tr><td style="padding:28px 28px 0 28px;font-family:Segoe UI,Arial,sans-serif;color:#1d1d1f">
<p style="font-size:13px;font-weight:600;letter-spacing:.04em;margin:0 0 16px 0">${absender}</p>
<p style="font-size:16px;margin:0 0 8px 0">${t.hallo(sicher(a.name || ''))}</p>
<p style="font-size:16px;margin:0 0 8px 0">${t.text}</p>
<p style="font-size:34px;font-weight:700;letter-spacing:6px;margin:14px 0;padding:14px 0;text-align:center;background:#fdf3dc;border-radius:12px">${code}</p>
<p style="font-size:14px;color:#4b4b52;margin:8px 0 0 0">${t.gueltig(a.gueltig_min ?? 10)}</p>
<p style="font-size:13px;color:#4b4b52;margin:24px 0 28px 0">${t.fuss}</p>
</td></tr></table></td></tr></table>`,
    inhalt: [
      absatz(t.hallo(sicher(a.name || ''))),
      absatz(t.text),
      `<p style="font-size:34px;font-weight:700;letter-spacing:6px;margin:6px 0 16px 0;padding:14px 0;text-align:center;background:#fdf3dc;border-radius:8px">${code}</p>`,
      absatz(t.gueltig(a.gueltig_min ?? 10), true),
      absatz(t.fuss, true),
    ].join(''),
  }
}
