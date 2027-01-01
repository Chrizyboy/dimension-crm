// Der unterschriebene Werkvertrag als PDF. Die Fassung, die der Kunde gelesen hat, bleibt Zeichen für Zeichen
// dieselbe: Die Unterschriften kommen auf eine Kopie davon, genau in die Unterschriftsfelder des Vertrags. Wo die
// Felder liegen, steht im PDF selbst (src/services/haloraPdf/unterschriftFelder.ts). Ein Dokument ohne diese Angabe
// (z. B. ein von Hand hochgeladenes) bekommt die Unterschriften auf einer eigenen Seite am Schluss.

import { LineCapStyle, PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

import { leseFelder, type UnterschriftFeld } from '../../src/services/haloraPdf/unterschriftFelder.ts'
import { druckbar, strichWeg, umbrechen } from './beleg.ts'
import { leseStriche, schweizerZeit, ZEICHNUNG_FELD, type BelegPerson } from './belegText.ts'

const TINTE = rgb(0.114, 0.114, 0.122)
const LEISE = rgb(0.34, 0.34, 0.37)
/** Höhe über der Linie, die eine Unterschrift einnehmen darf (das Feld lässt knapp 38 Punkte frei). */
const HOEHE = 34

/** Eine Unterschrift der Kundenseite, so wie `portal_vertrag_unterschrieben` sie nennt. */
export interface KundenUnterschrift {
  name: string
  am: string | null
  kanal?: string | null
  zeichnung?: BelegPerson['zeichnung']
}

/** Was es für das unterschriebene PDF braucht. */
export interface UnterschriebenDaten {
  /** Die freigegebene Fassung, unverändert. */
  fassung: Uint8Array
  sprache: 'de' | 'fr'
  /** Ort der Unternehmerin für «Ort, Datum», z. B. «Muri». */
  ort?: string | null
  unterschriften: KundenUnterschrift[]
  /** Wer für die Unternehmerin unterschreibt; `bild` = ihre hinterlegte Unterschrift (PNG), wenn sie es erlaubt. */
  halora?: { name: string; am: string | null; bild: Uint8Array | null } | null
  /** Schrift des Vertrags (Outfit); ohne sie nimmt der Zusatz Helvetica. */
  schrift?: (schnitt: string) => Promise<ArrayBuffer | null>
}

const T = {
  de: {
    portal: 'Kundenportal',
    vermerk: 'Im Kundenportal von Hand unterschrieben und mit Code per {kanal} bestätigt am {tag} um {zeit} Uhr.',
    titel: 'Unterschriften',
    unternehmerin: 'Unternehmerin',
    bauherrschaft: 'Bauherrschaft',
    mail: 'E-Mail',
  },
  fr: {
    portal: 'Portail client',
    vermerk: 'Signé à la main dans le portail client et confirmé par code {kanal} le {tag} à {zeit}.',
    titel: 'Signatures',
    unternehmerin: 'Entrepreneur',
    bauherrschaft: 'Maître de l’ouvrage',
    mail: 'par e-mail',
  },
}

/** Zeichnet die Striche einer Unterschrift so, dass sie unten auf `y` steht und höchstens `breite` × HOEHE füllt. */
function zeichne(seite: PDFPage, striche: number[][], x: number, y: number, breite: number, rechts: boolean): void {
  if (!striche.length) return
  const m = Math.min(breite / ZEICHNUNG_FELD.breite, HOEHE / ZEICHNUNG_FELD.hoehe)
  const links = rechts ? x + breite - ZEICHNUNG_FELD.breite * m : x
  for (const s of striche)
    seite.drawSvgPath(strichWeg(s), {
      x: links,
      y: y + ZEICHNUNG_FELD.hoehe * m,
      scale: m,
      borderColor: TINTE,
      borderWidth: 1 / m,
      borderLineCap: LineCapStyle.Round,
    })
}

/**
 * Setzt die Unterschriften in eine Kopie der Fassung.
 * @returns das unterschriebene PDF
 */
export async function unterschriebenesPdf(d: UnterschriebenDaten): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(d.fassung)
  const t = d.sprache === 'fr' ? T.fr : T.de
  let schrift: PDFFont | null = null
  try {
    const bytes = await d.schrift?.('400')
    if (bytes) {
      pdf.registerFontkit((await import('@pdf-lib/fontkit')).default)
      schrift = await pdf.embedFont(new Uint8Array(bytes), { subset: true })
    }
  } catch {
    schrift = null
  }
  const eigen = !!schrift
  const font = schrift ?? (await pdf.embedFont(StandardFonts.Helvetica))
  // Die eingebaute Schrift kennt nur westeuropäische Zeichen; Outfit kann mehr.
  const zeichen = new Set(eigen ? font.getCharacterSet() : [])
  const sauber = (text: string) =>
    druckbar(text, (z) => {
      if (eigen) return zeichen.has(z.codePointAt(0) ?? 0)
      try {
        font.encodeText(z)
        return true
      } catch {
        return false
      }
    })
  const schreibe = (seite: PDFPage, text: string, x: number, y: number, groesse: number, farbe = TINTE) => {
    seite.drawText(sauber(text), { x, y, size: groesse, font, color: farbe })
  }
  const vermerk = (u: KundenUnterschrift) => {
    const z = schweizerZeit(u.am)
    return t.vermerk
      .replace('{kanal}', u.kanal === 'mail' ? t.mail : 'SMS')
      .replace('{tag}', z.tag)
      .replace('{zeit}', d.sprache === 'fr' ? z.zeit.replace('.', ' h ') : z.zeit)
  }
  const bild = d.halora?.bild ? await pdf.embedPng(d.halora.bild).catch(() => null) : null
  const tagHalora = schweizerZeit(d.halora?.am ?? d.unterschriften.at(-1)?.am).tag
  const ortDatum = [d.ort?.trim(), tagHalora].filter(Boolean).join(', ')
  const kunden = d.unterschriften.filter((u) => u.am)

  const felder = leseFelder(pdf.getKeywords())
  const seiten = pdf.getPages()
  const feld = (n: number): { f: UnterschriftFeld; seite: PDFPage } | null => {
    const f = felder.find((x) => x.feld === n)
    const seite = f ? seiten[f.seite] : undefined
    return f && seite ? { f, seite } : null
  }
  const links = feld(0)
  const rechts = feld(1)

  if (links && rechts) {
    // Unternehmerin: Ort und Datum auf der Linie, die hinterlegte Unterschrift rechts darüber (wie im CRM).
    if (d.halora) {
      const { f, seite } = links
      if (ortDatum) schreibe(seite, ortDatum, f.x, f.linie + 4, 9.5)
      if (bild) {
        const h = Math.min(HOEHE - 4, (bild.height / bild.width) * 150)
        const b = (bild.width / bild.height) * h
        seite.drawImage(bild, { x: f.x + f.breite - b - 10, y: f.linie + 2, width: b, height: h })
      }
    }
    // Bauherrschaft: jede Person bekommt ihren Teil des Felds, ihre Unterschrift steht auf der Linie.
    const { f, seite } = rechts
    const letzte = kunden.at(-1)
    if (letzte) schreibe(seite, `${t.portal}, ${schweizerZeit(letzte.am).tag}`, f.x, f.linie + 4, 9.5)
    const platz = Math.min(110, (f.breite * 0.55) / Math.max(1, kunden.length))
    kunden.forEach((u, i) => {
      zeichne(seite, leseStriche(u.zeichnung), f.x + f.breite - (kunden.length - i) * platz, f.linie + 2, platz, true)
    })
    let y = f.linie - 21
    for (const u of kunden)
      for (const zeile of umbrechen(vermerk(u), f.breite, (x) => font.widthOfTextAtSize(sauber(x), 6.5))) {
        schreibe(seite, zeile, f.x, y, 6.5, LEISE)
        y -= 7.6
      }
  } else {
    // Kein Feld bekannt: eigene Seite am Schluss, im Format der ersten Seite.
    const erste = seiten[0]?.getSize() ?? { width: 595.28, height: 841.89 }
    const seite = pdf.addPage([erste.width, erste.height])
    const rand = 56
    let y = erste.height - 80
    schreibe(seite, t.titel, rand, y, 16)
    y -= 34
    const block = (rolle: string, name: string, zeichneInhalt: (y: number) => void, zeilen: string[]) => {
      schreibe(seite, rolle, rand, y, 9, LEISE)
      schreibe(seite, name, rand, y - 14, 11)
      const linie = y - 14 - HOEHE - 16
      zeichneInhalt(linie)
      seite.drawLine({ start: { x: rand, y: linie }, end: { x: rand + 240, y: linie }, thickness: 0.75, color: TINTE })
      let z = linie - 12
      for (const text of zeilen)
        for (const zeile of umbrechen(text, erste.width - 2 * rand, (x) => font.widthOfTextAtSize(sauber(x), 8))) {
          schreibe(seite, zeile, rand, z, 8, LEISE)
          z -= 10
        }
      y = z - 22
    }
    if (d.halora)
      block(
        t.unternehmerin,
        d.halora.name,
        (linie) => {
          if (!bild) return
          const h = Math.min(HOEHE, (bild.height / bild.width) * 150)
          seite.drawImage(bild, { x: rand, y: linie + 2, width: (bild.width / bild.height) * h, height: h })
        },
        ortDatum ? [ortDatum] : [],
      )
    for (const u of kunden)
      block(
        t.bauherrschaft,
        u.name,
        (linie) => {
          zeichne(seite, leseStriche(u.zeichnung), rand, linie + 2, 110, false)
        },
        [vermerk(u)],
      )
  }
  return pdf.save()
}
