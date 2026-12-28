import type { TFunction } from 'i18next'
import { formatChf, formatDatum } from '@/lib/format'
import { blockSumme, type RoErgebnis, type Text } from '../lib/richtofferte'
import type { RichtofferteAbsender, RichtofferteGrundlage } from './richtofferte'
import {
  A4,
  BREITE,
  RAND,
  absatz,
  flaeche,
  haloraLogo,
  haloraLogoBreite,
  kasten,
  linie,
  palette,
  rahmen,
  schreibe,
  sicher,
  type Zeichner,
} from './richtoffertePdfBausteine'

/** Was ins PDF kommt, so wie Andy es im Fenster geprüft hat. */
export interface RichtoffertePdfDaten {
  nummer: string
  datum: Date
  kunde: RichtofferteGrundlage
  absender: RichtofferteAbsender
  ergebnis: RoErgebnis
  mwstProzent: number
  /** Unabhängigkeit aus einer Eturnity-Simulation, z. B. «~30–35 %»; leer = Verbrauch statt Unabhängigkeit. */
  unabhaengigkeit: string
  annahmen: string[]
  kicker: string[]
  terminAb: string | null
}

/** Betrag mit «CHF»; ganz = auf Franken gerundet und ohne Rappen («CHF 42'412»). */
const chf = (rappen: number, ganz = false) =>
  ganz
    ? formatChf(Math.round(rappen / 100) * 100, { mitWaehrung: true }).replace(/\.00$/, '')
    : formatChf(rappen, { mitWaehrung: true })
const zahl = (n: number) =>
  Math.round(n)
    .toLocaleString('de-CH')
    .replace(/[\u2019\u202f]/g, "'")

/**
 * Richtofferte als PDF, 2 Seiten A4 wie die Referenz Fässler (Übergabe Kap. 7) im Design der Halora-Offerten
 * (Chris 28.12.2026): Seite 1 Kennzahlen und Kostenübersicht mit «Ihre Investition», Seite 2 alle Positionen,
 * Optionen, Annahmen und nächster Schritt.
 * pdf-lib wird erst beim Erstellen geladen.
 */
export async function richtoffertePdf(d: RichtoffertePdfDaten, t: TFunction): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  const tx = (x: Text) => t(x.k, x.w ?? {})
  const p = (k: string, w?: Record<string, unknown>) => t(`offerten.ro.pdf.${k}`, w ?? {})
  doc.setTitle(sicher(`${p('titel')} ${d.nummer} ${d.kunde.name}`))
  doc.setAuthor(sicher(d.absender.firma))
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const fett = await doc.embedFont(StandardFonts.HelveticaBold)
  const pal = palette(d.absender.mandant)
  const neueSeite = (): Zeichner => ({
    seite: doc.addPage(A4),
    normal,
    fett,
    farbe: (f) => rgb(f[0], f[1], f[2]),
    p: pal,
  })
  const r = d.ergebnis
  const rechts = RAND + BREITE
  const ortZeile = [d.kunde.plz, d.kunde.ort].filter(Boolean).join(' ')
  const firmaZeile = [d.absender.strasse, [d.absender.plz, d.absender.ort].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')

  const kicker = d.kicker.join(' · ') || p('titel')
  // Kopf wie die Halora-Offerten: kleine Zeile und Titel links, Logo rechts.
  const kopf = async (z: Zeichner, titel: string) => {
    schreibe(z, kicker, RAND, 800, { groesse: 8.5, farbe: pal.grau })
    schreibe(z, titel, RAND, 779, { groesse: 19 })
    if (d.absender.mandant === 'halora') {
      const h = 22
      haloraLogo(z, rechts - haloraLogoBreite(h), 803, h)
      return
    }
    const bild = await fetch(`./logo/logo-hell-${d.kunde.sprache}.png`).then((x) => (x.ok ? x.arrayBuffer() : null))
    if (bild) {
      const png = await doc.embedPng(bild)
      const h = 26
      const b = (png.width / png.height) * h
      z.seite.drawImage(png, { x: rechts - b, y: 803 - h, width: b, height: h })
    } else schreibe(z, d.absender.firma, rechts, 785, { groesse: 13, fett: true, rechts: true })
  }
  // Fuss wie die Halora-Offerten: Datum, Nummer, Seite.
  const fuss = (z: Zeichner, seite: number) => {
    const g = { groesse: 7.5, farbe: pal.grau }
    schreibe(z, formatDatum(d.datum), RAND, 30, g)
    const nr = sicher(d.nummer)
    schreibe(z, nr, RAND + BREITE / 2 - z.normal.widthOfTextAtSize(nr, 7.5) / 2, 30, g)
    schreibe(z, p('seite', { n: seite }), rechts, 30, { ...g, rechts: true })
  }

  // ---------- Seite 1 ----------
  const s1 = neueSeite()
  await kopf(s1, p('titel'))
  if (d.absender.mandant === 'halora') schreibe(s1, p('uebernimmt'), RAND, 764, { groesse: 7.5, farbe: pal.grau })

  let y = 730
  const links = [d.kunde.name, d.kunde.strasse ?? '', ortZeile].filter(Boolean)
  const kontakt = [d.absender.personTelefon ?? d.absender.telefon, d.absender.email].filter(Boolean)
  const rechtsBlock = [d.absender.firma, d.absender.person, firmaZeile, ...kontakt].filter(Boolean)
  schreibe(s1, p('fuer'), RAND, y, { groesse: 7.5, farbe: pal.grau })
  schreibe(s1, p('ansprechpartner'), RAND + 260, y, { groesse: 7.5, farbe: pal.grau })
  for (let i = 0; i < Math.max(links.length, rechtsBlock.length); i++) {
    y -= 13
    if (links[i]) schreibe(s1, links[i] ?? '', RAND, y, { fett: i === 0, groesse: 9 })
    if (rechtsBlock[i]) schreibe(s1, rechtsBlock[i] ?? '', RAND + 260, y, { fett: i === 0, groesse: 9 })
  }

  y -= 32
  const headline =
    r.kwp > 0
      ? d.kunde.strasse
        ? p('headline', { strasse: d.kunde.strasse })
        : p('headlineOhne')
      : p('headlineAndere')
  y = absatz(s1, headline, RAND, y, BREITE - 60, { groesse: 16, fett: true }) - 2
  y = absatz(s1, p('einleitung', { name: d.kunde.name }), RAND, y, BREITE - 40, { groesse: 9 }) - 12

  // Kennzahlen: nur, was es gibt.
  const kz: [string, string, string][] = []
  if (r.kwp > 0) kz.push([p('kzLeistung'), `${r.kwp.toFixed(1)} kWp`, p('kzModule', { anzahl: r.module })])
  if (r.ertragKwh)
    kz.push([
      p('kzErtrag'),
      `~${zahl(r.ertragKwh)} kWh`,
      d.kunde.verbrauchKwh ? p('kzVerbrauch', { kwh: zahl(d.kunde.verbrauchKwh) }) : '',
    ])
  if (r.speicherKwh > 0) kz.push([p('kzSpeicher'), `${r.speicherKwh.toFixed(1)} kWh`, p('kzErweiterbar')])
  if (d.unabhaengigkeit.trim()) kz.push([p('kzUnabhaengigkeit'), d.unabhaengigkeit.trim(), p('kzSchaetzung')])
  else if (d.kunde.verbrauchKwh && !r.ertragKwh)
    kz.push([p('kzVerbrauchTitel'), `${zahl(d.kunde.verbrauchKwh)} kWh`, ''])
  if (kz.length > 0) {
    const n = Math.min(kz.length, 4)
    const w = (BREITE - (n - 1) * 8) / n
    kz.slice(0, 4).forEach(([titel, wert, unter], i) => {
      const x = RAND + i * (w + 8)
      rahmen(s1, x, y, w, 52)
      schreibe(s1, titel, x + 10, y - 14, { groesse: 7.5, farbe: pal.grau })
      schreibe(s1, wert, x + 10, y - 31, { groesse: 13, fett: true })
      if (unter) schreibe(s1, unter, x + 10, y - 44, { groesse: 7, farbe: pal.grau })
    })
    y -= 66
  }

  // Kostenübersicht als Tabelle mit Rahmen und Spalte links, wie «Angebotsübersicht» der Offerten.
  const ZH = 19
  const LABEL = 118
  const abschnitt = (
    label: string | null,
    zeilen: { l: string; w: string; fett?: boolean; hell?: boolean; gruen?: boolean }[],
  ) => {
    const h = zeilen.length * ZH
    const x0 = label ? RAND + LABEL : RAND
    zeilen.forEach((z, i) => {
      const yo = y - i * ZH
      if (z.hell) flaeche(s1, x0, yo, rechts - x0, ZH, pal.flaeche)
      if (i > 0) linie(s1, x0, rechts, yo)
      const farbe = z.gruen ? pal.gruen : pal.text
      schreibe(s1, z.l, x0 + 10, yo - 13, { groesse: 9, fett: !!z.fett, farbe })
      schreibe(s1, z.w, rechts - 10, yo - 13, { groesse: 9, fett: !!z.fett, farbe, rechts: true })
    })
    if (label) {
      schreibe(s1, label, RAND + 10, y - 13, { groesse: 9 })
      s1.seite.drawLine({
        start: { x: x0, y },
        end: { x: x0, y: y - h },
        thickness: 0.8,
        color: s1.farbe(pal.linie),
      })
    }
    rahmen(s1, RAND, y, BREITE, h)
    y -= h + 8
  }
  abschnitt(p('kosten'), [
    ...r.bloecke.map((b) => ({ l: tx(b.titel), w: chf(blockSumme(b)) })),
    { l: p('totalExkl'), w: chf(r.exklRappen) },
    { l: p('mwst', { satz: d.mwstProzent }), w: chf(r.mwstRappen) },
    { l: p('totalInkl'), w: chf(r.inklRappen), fett: true, hell: true },
  ])
  if (r.eivRappen > 0) abschnitt(p('foerderung'), [{ l: p('eiv'), w: `– ${chf(r.eivRappen)}`, gruen: true }])
  // Investition gross, Bandbreite darunter.
  flaeche(s1, RAND, y, BREITE, 30, pal.flaeche)
  rahmen(s1, RAND, y, BREITE, 30)
  schreibe(s1, p('investition'), RAND + 10, y - 19, { groesse: 10.5, fett: true })
  schreibe(s1, chf(r.investitionRappen, true), rechts - 10, y - 21, { groesse: 16, fett: true, rechts: true })
  y -= 42
  schreibe(
    s1,
    p('bandbreite', { von: chf(r.bandbreite[0], true), bis: chf(r.bandbreite[1], true).replace('CHF ', '') }),
    RAND,
    y,
    { groesse: 7.5, farbe: pal.grau },
  )
  y -= 18

  // Gewünschte Extras (Klima) mit eigenem Preis, nie im Total.
  const klima = r.optionen.filter((o) => o.text.k.includes('klima'))
  if (klima.length > 0) {
    flaeche(s1, RAND, y, BREITE, 56, pal.akzentFlaeche)
    schreibe(s1, p('klimaTitel'), RAND + 12, y - 19, { fett: true, groesse: 10 })
    absatz(s1, p('klimaText'), RAND + 12, y - 33, 210, { groesse: 7.5, farbe: pal.grau })
    klima.forEach((o, i) => {
      const yy = y - 20 - i * 16
      schreibe(s1, tx(o.text), RAND + 270, yy, { groesse: 8.5 })
      const betrag = o.bisRappen
        ? `${chf(o.vonRappen, true)}–${chf(o.bisRappen, true).replace('CHF ', '')}`
        : chf(o.vonRappen, true)
      schreibe(s1, o.ab ? p('ab', { betrag }) : betrag, rechts - 12, yy, { fett: true, groesse: 9, rechts: true })
    })
    y -= 68
  }
  absatz(s1, p('fussnote'), RAND, Math.max(y, 60), BREITE, { groesse: 7, farbe: pal.grau })
  fuss(s1, 1)

  // ---------- Seite 2 ----------
  const s2 = neueSeite()
  await kopf(s2, p('detail'))
  y = 750
  // Schwarzer Tabellenkopf wie «Detaillierte Kosten».
  const weiss = [1, 1, 1] as const
  flaeche(s2, RAND, y, BREITE, 20, pal.dunkel)
  schreibe(s2, p('position'), RAND + 10, y - 13.5, { groesse: 8.5, farbe: weiss })
  schreibe(s2, p('chfExkl'), rechts - 10, y - 13.5, { groesse: 8.5, farbe: weiss, rechts: true })
  y -= 20
  const TH = 17
  const tabelleOben = y
  const tzeile = (l: string, w: string, a: { gruppe?: boolean; fett?: boolean; summe?: boolean } = {}) => {
    if (a.gruppe) flaeche(s2, RAND, y, BREITE, TH, pal.flaeche)
    else linie(s2, RAND, rechts, y)
    const x = a.gruppe || a.fett || a.summe ? RAND + 10 : RAND + 20
    schreibe(s2, l.length > 92 ? `${l.slice(0, 91)}…` : l, x, y - 12, { groesse: 8.5, fett: !!a.gruppe || !!a.fett })
    schreibe(s2, w, rechts - 10, y - 12, { groesse: 8.5, fett: !!a.gruppe || !!a.fett, rechts: true })
    y -= TH
  }
  const betrag = (rappen: number) => formatChf(rappen)
  for (const b of r.bloecke) {
    tzeile(tx(b.titel), betrag(blockSumme(b)), { gruppe: true })
    for (const x of b.positionen) tzeile(tx(x.text), betrag(x.rappen))
  }
  rahmen(s2, RAND, tabelleOben, BREITE, tabelleOben - y)
  // Summen wie die letzte Seite der Detailkosten: Total inkl. in Schwarz.
  y -= 10
  const summenOben = y
  tzeile(p('totalExkl'), chf(r.exklRappen), { fett: true })
  tzeile(p('mwst', { satz: d.mwstProzent }), chf(r.mwstRappen), { summe: true })
  flaeche(s2, RAND, y, BREITE, 20, pal.dunkel)
  schreibe(s2, p('totalInkl'), RAND + 10, y - 13.5, { groesse: 9, fett: true, farbe: weiss })
  schreibe(s2, chf(r.inklRappen), rechts - 10, y - 13.5, { groesse: 9, fett: true, farbe: weiss, rechts: true })
  y -= 20
  rahmen(s2, RAND, summenOben, BREITE, summenOben - y)

  // Optionen links, Annahmen rechts.
  y -= 26
  const spalte = BREITE / 2 - 12
  let yl = y
  let yr = y
  schreibe(s2, p('optionen'), RAND, yl, { fett: true, groesse: 10 })
  schreibe(s2, p('annahmen'), RAND + spalte + 24, yr, { fett: true, groesse: 10 })
  yl -= 18
  yr -= 18
  const andere = r.optionen.filter((o) => !o.text.k.includes('klima'))
  for (const o of andere) {
    schreibe(s2, tx(o.text), RAND, yl, { groesse: 8.5 })
    schreibe(s2, `+ ${chf(o.vonRappen, true)}`, RAND + spalte, yl, { groesse: 8.5, fett: true, rechts: true })
    linie(s2, RAND, RAND + spalte, yl - 6)
    yl -= 17
  }
  yl = absatz(s2, p(andere.length > 0 ? 'optionenHinweis' : 'keineOptionen'), RAND, yl - 2, spalte, {
    groesse: 7.5,
    farbe: pal.grau,
  })
  for (const a of d.annahmen.filter((x) => x.trim())) {
    yr = absatz(s2, a, RAND + spalte + 24, yr, spalte, { groesse: 8.5 })
    linie(s2, RAND + spalte + 24, rechts, yr + 6)
    yr -= 6
  }

  // Nächster Schritt im dunklen Kasten, über dem Fuss.
  const kastenY = Math.min(Math.min(yl, yr) - 16, 140)
  kasten(s2, RAND, kastenY, BREITE, 74, pal.dunkel, 8)
  schreibe(s2, d.terminAb ? p('naechster', { datum: d.terminAb }) : p('naechsterOhne'), RAND + 20, kastenY - 26, {
    fett: true,
    groesse: 12,
    farbe: weiss,
  })
  absatz(s2, p('naechsterText'), RAND + 20, kastenY - 42, 330, { groesse: 8.5, farbe: [0.85, 0.85, 0.87] })
  schreibe(s2, d.absender.person, rechts - 20, kastenY - 30, { fett: true, groesse: 9.5, farbe: weiss, rechts: true })
  const tel = d.absender.personTelefon ?? d.absender.telefon
  if (tel) schreibe(s2, tel, rechts - 20, kastenY - 45, { fett: true, groesse: 9.5, farbe: pal.akzent, rechts: true })
  fuss(s2, 2)

  return doc.save()
}
