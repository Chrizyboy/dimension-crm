// Gemeinsamer Rahmen für alle Mails an Kunden (Chris 1.1.2027: «in allen mails die wir an die kunden schicken»,
// «bilder des zuständigen beraters», «schönes design»). Aussehen wie die freigegebene Richtofferte: weiss, Logo,
// goldener Akzent, ruhige Schrift. Der Text der Mail bleibt, wie die Person ihn geschrieben hat; der Rahmen setzt
// Kopf, Hinweis aufs Kundenportal, Karte der zuständigen Person und Fuss darum. Bilder gehen als Inline-Anhang
// (cid) mit, weil Outlook fremde Bilder oft sperrt. Ohne Importe, damit die Tests in Node laufen.

import { HALORA_LOGO_PNG } from './kundenmail_logo.ts'

/** Zuständige Person, wie das Kundenportal sie zeigt. portrait = Data-URL (jpeg/png/webp) oder leer. */
export interface RahmenPerson {
  name: string
  position?: string | null
  email?: string | null
  telefon?: string | null
  portrait?: string | null
}

/** Firmenangaben aus intern.portal_kontakt (alles freiwillig). */
export interface RahmenFirma {
  firma?: string | null
  adresse?: string | null
  telefon?: string | null
  email?: string | null
  impressum?: string | null
  datenschutz?: string | null
}

/** Was der Rahmen braucht. portal nur, wenn das Portal an ist und die Person Zugang hat. */
export interface RahmenDaten {
  mandant: string
  sprache: string
  person: RahmenPerson | null
  firma?: RahmenFirma | null
  portal?: { url: string } | null
}

/** Bild, das als Inline-Anhang an die Mail gehört (Graph fileAttachment mit isInline und contentId). */
export interface InlineBild {
  cid: string
  name: string
  contentType: string
  base64: string
}

const FARBE = {
  text: '#1d1d1f',
  grau: '#6e6e73',
  linie: '#e3e3e6',
  flaeche: '#f5f5f7',
  akzent: '#e8a317',
  akzentText: '#946600',
  akzentFlaeche: '#fdf3dc',
}
const SCHRIFT = "-apple-system,'Segoe UI',Aptos,Helvetica,Arial,sans-serif"

const TEXTE = {
  de: {
    ansprechperson: 'Ihre Ansprechperson',
    portalTitel: 'Alles an einem Ort: Ihr Kundenportal',
    portalText:
      'Offerte, Unterlagen und den Stand Ihres Projekts finden Sie jederzeit im Kundenportal. Dort können Sie uns auch direkt eine Frage stellen.',
    portalKnopf: 'Zum Kundenportal',
    portalAnmelden:
      'Anmelden mit dieser Mail-Adresse. Den Code bekommen Sie jedes Mal per Mail, ein Passwort brauchen Sie nicht.',
    impressum: 'Impressum',
    datenschutz: 'Datenschutz',
  },
  fr: {
    ansprechperson: 'Votre interlocuteur',
    portalTitel: 'Tout au même endroit : votre portail client',
    portalText:
      'Vous trouvez à tout moment l’offre, les documents et l’avancement de votre projet dans le portail client. Vous pouvez aussi nous y poser directement une question.',
    portalKnopf: 'Ouvrir le portail client',
    portalAnmelden:
      'Connexion avec cette adresse e-mail. Vous recevez chaque fois un code par e-mail, sans mot de passe.',
    impressum: 'Mentions légales',
    datenschutz: 'Protection des données',
  },
}

const schuetzen = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Nur https-Links werden zu Links (kein javascript: o. Ä.). */
const sichererLink = (url: string | null | undefined) => (url && /^https:\/\/[^\s<>"]+$/.test(url) ? url : null)

/** Telefon → tel:-Link ohne Leerzeichen. */
const telLink = (nr: string) => `tel:${nr.replace(/[^\d+]/g, '')}`

/**
 * Text einer Mail → HTML-Absätze: Leerzeile trennt Absätze, einfache Zeilenumbrüche bleiben, https-Links werden
 * anklickbar. So sieht der Text aus wie im Mail-Fenster geschrieben.
 */
export function textZuInhalt(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/)
    .map((absatz) => {
      const html = schuetzen(absatz).replace(
        /https:\/\/[^\s<>"]+?(?=[.,;:!?)]*(?:\s|$))/g,
        (url) => `<a href="${url}" style="color:${FARBE.akzentText}">${url}</a>`,
      )
      return `<p style="margin:0 0 14px 0">${html.replace(/\n/g, '<br>')}</p>`
    })
    .join('')
}

/** Data-URL eines Porträts → Inline-Bild, sonst null (nur jpeg, png, webp; höchstens ~300 KB). */
export function portraitBild(dataUrl: string | null | undefined): InlineBild | null {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl?.trim() ?? '')
  const typ = m?.[1]
  const daten = m?.[2]
  if (!typ || !daten || daten.length > 400_000) return null
  return {
    cid: 'portrait',
    name: `portrait.${typ === 'jpeg' ? 'jpg' : typ}`,
    contentType: `image/${typ}`,
    base64: daten,
  }
}

function personKarte(p: RahmenPerson, t: (typeof TEXTE)['de'], foto: boolean, firma: string): string {
  const bild = foto
    ? `<img src="cid:portrait" width="64" height="64" alt="${schuetzen(p.name)}" style="display:block;width:64px;height:64px;border-radius:32px;object-fit:cover;border:0">`
    : `<div style="width:64px;height:64px;border-radius:32px;background:${FARBE.akzentFlaeche};color:${FARBE.akzentText};font-size:26px;line-height:64px;text-align:center;font-weight:600">${schuetzen(p.name.trim().charAt(0).toUpperCase())}</div>`
  const zeilen = [
    `<div style="font-size:16px;font-weight:600;color:${FARBE.text}">${schuetzen(p.name)}</div>`,
    `<div style="font-size:13px;color:${FARBE.grau};margin-top:2px">${schuetzen([p.position, firma].filter(Boolean).join(', '))}</div>`,
    p.telefon
      ? `<div style="font-size:14px;margin-top:8px"><a href="${telLink(p.telefon)}" style="color:${FARBE.text};text-decoration:none">${schuetzen(p.telefon)}</a></div>`
      : '',
    p.email
      ? `<div style="font-size:14px;margin-top:2px"><a href="mailto:${schuetzen(p.email)}" style="color:${FARBE.akzentText};text-decoration:none">${schuetzen(p.email)}</a></div>`
      : '',
  ].join('')
  return `<tr><td style="padding:8px 40px 28px 40px">
  <div style="font-size:12px;color:${FARBE.grau};margin-bottom:10px">${t.ansprechperson}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td valign="top" style="padding-right:16px">${bild}</td>
    <td valign="top">${zeilen}</td>
  </tr></table>
</td></tr>`
}

function portalBlock(url: string, t: (typeof TEXTE)['de']): string {
  return `<tr><td style="padding:4px 40px 24px 40px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${FARBE.akzentFlaeche};border-radius:8px">
    <tr><td style="padding:20px 22px">
      <div style="font-size:16px;font-weight:600;color:${FARBE.text}">${t.portalTitel}</div>
      <div style="font-size:14px;color:${FARBE.text};margin:6px 0 16px 0;line-height:1.5">${t.portalText}</div>
      <a href="${schuetzen(url)}" style="display:inline-block;background:${FARBE.akzent};color:${FARBE.text};font-size:14px;font-weight:600;text-decoration:none;padding:11px 20px;border-radius:6px">${t.portalKnopf}</a>
      <div style="font-size:12px;color:${FARBE.grau};margin-top:12px;line-height:1.45">${t.portalAnmelden}</div>
    </td></tr>
  </table>
</td></tr>`
}

function fuss(f: RahmenFirma, t: (typeof TEXTE)['de']): string {
  const kontakt = [f.firma, f.adresse].filter(Boolean).map((x) => schuetzen(String(x)))
  const wege = [
    f.telefon
      ? `<a href="${telLink(f.telefon)}" style="color:${FARBE.grau};text-decoration:none">${schuetzen(f.telefon)}</a>`
      : null,
    f.email
      ? `<a href="mailto:${schuetzen(f.email)}" style="color:${FARBE.grau};text-decoration:none">${schuetzen(f.email)}</a>`
      : null,
  ].filter(Boolean)
  const links = [
    sichererLink(f.impressum)
      ? `<a href="${schuetzen(f.impressum!)}" style="color:${FARBE.grau}">${t.impressum}</a>`
      : null,
    sichererLink(f.datenschutz)
      ? `<a href="${schuetzen(f.datenschutz!)}" style="color:${FARBE.grau}">${t.datenschutz}</a>`
      : null,
  ].filter(Boolean)
  const zeilen = [kontakt.join(' · '), wege.join(' · '), links.join(' · ')].filter(Boolean)
  return `<tr><td style="padding:18px 40px 26px 40px;border-top:1px solid ${FARBE.linie};font-size:12px;line-height:1.6;color:${FARBE.grau}">${zeilen.join('<br>')}</td></tr>`
}

/**
 * Setzt den Rahmen um den Inhalt einer Kundenmail (HTML, z. B. aus textZuInhalt). Gibt das fertige HTML und die
 * Inline-Bilder (Logo, Porträt) zurück, die an die Mail gehängt werden müssen. Ohne Porträt zeigt die Karte den
 * Anfangsbuchstaben, nie ein fremdes Bild.
 */
export function kundenRahmen(inhaltHtml: string, d: RahmenDaten): { html: string; inline: InlineBild[] } {
  const t = d.sprache === 'fr' ? TEXTE.fr : TEXTE.de
  const halora = d.mandant === 'halora'
  const foto = d.person ? portraitBild(d.person.portrait) : null
  const inline: InlineBild[] = [{ cid: 'logo', name: 'halora.png', contentType: 'image/png', base64: HALORA_LOGO_PNG }]
  if (foto) inline.push(foto)
  const f = d.firma ?? {}
  const portal = sichererLink(d.portal?.url)
  const html = `<!DOCTYPE html><html lang="${d.sprache === 'fr' ? 'fr' : 'de'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:${FARBE.flaeche}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${FARBE.flaeche}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden;font-family:${SCHRIFT};color:${FARBE.text}">
  <tr><td style="height:4px;background:${FARBE.akzent};font-size:0;line-height:0">&nbsp;</td></tr>
  <tr><td style="padding:28px 40px 8px 40px"><img src="cid:logo" width="120" height="30" alt="Halora" style="display:block;border:0;width:120px;height:30px"></td></tr>
  <tr><td style="padding:18px 40px 10px 40px;font-size:15px;line-height:1.6;color:${FARBE.text}">${inhaltHtml}</td></tr>
  ${portal ? portalBlock(portal, t) : ''}
  ${d.person ? personKarte(d.person, t, Boolean(foto), f.firma ?? (halora ? 'Halora Energie AG' : '')) : ''}
  ${fuss(f, t)}
</table>
</td></tr></table>
</body></html>`
  return { html, inline }
}
