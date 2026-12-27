import type { TFunction } from 'i18next'
import { formatChf, formatDatum } from '@/lib/format'
import { blockSumme, type RoErgebnis, type Text } from '../lib/richtofferte'
import type { RichtofferteAbsender, RichtofferteGrundlage } from './richtofferte'
import {
  A4,
  BREITE,
  RAND,
  absatz,
  haloraLogo,
  kasten,
  linie,
  palette,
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
 * Richtofferte als PDF, 2 Seiten A4 wie die Referenz Fässler (Übergabe Kap. 7): Seite 1 Kennzahlen und
 * Kostenschätzung mit «Ihre Investition», Seite 2 alle Positionen, Optionen, Annahmen und nächster Schritt.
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

  const kopf = async (z: Zeichner, klein: boolean) => {
    if (d.absender.mandant === 'halora') haloraLogo(z, RAND, 806, klein ? 18 : 26)
    else {
      const bild = await fetch(`./logo/logo-hell-${d.kunde.sprache}.png`).then((x) => (x.ok ? x.arrayBuffer() : null))
      if (bild) {
        const png = await doc.embedPng(bild)
        const h = klein ? 20 : 28
        z.seite.drawImage(png, { x: RAND, y: 806 - h, width: (png.width / png.height) * h, height: h })
      } else schreibe(z, d.absender.firma, RAND, 790, { groesse: 14, fett: true })
    }
  }
  const fuss = (z: Zeichner, seite: number) => {
    linie(z, RAND, rechts, 46)
    schreibe(z, [d.absender.firma, firmaZeile, d.absender.email].filter(Boolean).join(' · '), RAND, 32, {
      groesse: 7.5,
      farbe: pal.grau,
    })
    schreibe(z, p('seite', { n: seite }), rechts, 32, { groesse: 7.5, farbe: pal.grau, rechts: true })
  }

  // ---------- Seite 1 ----------
  const s1 = neueSeite()
  await kopf(s1, false)
  if (d.absender.mandant === 'halora') schreibe(s1, p('uebernimmt'), RAND, 768, { groesse: 7.5, farbe: pal.grau })
  schreibe(s1, p('titel'), rechts, 800, { fett: true, groesse: 10, rechts: true })
  schreibe(s1, `${d.absender.ort ?? ''}, ${formatDatum(d.datum)}`, rechts, 787, {
    groesse: 8.5,
    rechts: true,
    farbe: pal.grau,
  })
  schreibe(s1, p('nummer', { nummer: d.nummer }), rechts, 775, { groesse: 8.5, rechts: true, farbe: pal.grau })

  let y = 735
  schreibe(s1, p('fuer'), RAND, y, { groesse: 7.5, farbe: pal.grau })
  schreibe(s1, p('ansprechpartner'), RAND + 260, y, { groesse: 7.5, farbe: pal.grau })
  const links = [d.kunde.name, d.kunde.strasse ?? '', ortZeile].filter(Boolean)
  const kontakt = [d.absender.personTelefon ?? d.absender.telefon, d.absender.email].filter(Boolean).join(' · ')
  const rechtsBlock = [`${d.absender.person}, ${d.absender.firma}`, firmaZeile, kontakt].filter(Boolean)
  for (let i = 0; i < 3; i++) {
    y -= 13
    if (links[i]) schreibe(s1, links[i] ?? '', RAND, y, { fett: i === 0 })
    if (rechtsBlock[i]) schreibe(s1, rechtsBlock[i] ?? '', RAND + 260, y, { fett: i === 0 })
  }

  y -= 34
  s1.seite.drawCircle({ x: RAND + 4, y: y + 3, size: 3.5, color: s1.farbe(pal.akzent) })
  schreibe(s1, d.kicker.join(' · '), RAND + 14, y, { groesse: 8.5, farbe: pal.grau })
  y -= 30
  const headline =
    r.kwp > 0
      ? d.kunde.strasse
        ? p('headline', { strasse: d.kunde.strasse })
        : p('headlineOhne')
      : p('headlineAndere')
  y = absatz(s1, headline, RAND, y, BREITE - 60, { groesse: 21, fett: true }) - 4
  y = absatz(s1, p('einleitung', { name: d.kunde.name }), RAND, y, BREITE - 40, { groesse: 9.5 }) - 14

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
    linie(s1, RAND, rechts, y + 6)
    const w = BREITE / 4
    kz.slice(0, 4).forEach(([titel, wert, unter], i) => {
      const x = RAND + i * w
      schreibe(s1, titel, x, y - 8, { groesse: 7.5, farbe: pal.grau })
      schreibe(s1, wert, x, y - 26, { groesse: 15, fett: true })
      if (unter) schreibe(s1, unter, x, y - 39, { groesse: 7.5, farbe: pal.grau })
    })
    y -= 52
    linie(s1, RAND, rechts, y)
    y -= 18
  }

  // Kostenschätzung im grauen Kasten.
  const zeilen = r.bloecke.length + 4
  const hKasten = 40 + zeilen * 17 + 54
  kasten(s1, RAND, y, BREITE, hKasten, pal.flaeche, 16)
  let ky = y - 24
  schreibe(s1, p('kostenschaetzung'), RAND + 16, ky, { groesse: 11, fett: true })
  ky -= 22
  const kzeile = (l: string, w: string, a: { fett?: boolean; gruen?: boolean } = {}) => {
    const farbe = a.gruen ? pal.gruen : pal.text
    schreibe(s1, l, RAND + 16, ky, { fett: !!a.fett, farbe })
    schreibe(s1, w, rechts - 16, ky, { fett: !!a.fett, farbe, rechts: true })
    linie(s1, RAND + 16, rechts - 16, ky - 6)
    ky -= 17
  }
  for (const b of r.bloecke) kzeile(tx(b.titel), chf(blockSumme(b)))
  kzeile(p('mwst', { satz: d.mwstProzent }), chf(r.mwstRappen))
  kzeile(p('totalInkl'), chf(r.inklRappen), { fett: true })
  if (r.eivRappen > 0) kzeile(p('eiv'), `– ${chf(r.eivRappen)}`, { gruen: true })
  ky -= 12
  schreibe(s1, p('investition'), RAND + 16, ky, { fett: true, groesse: 10.5 })
  schreibe(s1, chf(r.investitionRappen, true), rechts - 16, ky - 6, { fett: true, groesse: 22, rechts: true })
  schreibe(
    s1,
    p('bandbreite', { von: chf(r.bandbreite[0], true), bis: chf(r.bandbreite[1], true).replace('CHF ', '') }),
    RAND + 16,
    ky - 14,
    {
      groesse: 7.5,
      farbe: pal.grau,
    },
  )
  y -= hKasten + 14

  // Gewünschte Extras (Klima) als goldene Box, mit eigenem Preis, nie im Total.
  const klima = r.optionen.filter((o) => o.text.k.includes('klima'))
  if (klima.length > 0) {
    kasten(s1, RAND, y, BREITE, 62, pal.akzentFlaeche, 16)
    schreibe(s1, p('klimaTitel'), RAND + 18, y - 22, { fett: true, groesse: 11 })
    absatz(s1, p('klimaText'), RAND + 18, y - 36, 200, { groesse: 8, farbe: pal.grau })
    klima.forEach((o, i) => {
      const yy = y - 24 - i * 16
      schreibe(s1, tx(o.text), RAND + 270, yy, { groesse: 8.5 })
      const betrag = o.bisRappen
        ? `${chf(o.vonRappen, true)}–${chf(o.bisRappen, true).replace('CHF ', '')}`
        : chf(o.vonRappen, true)
      schreibe(s1, o.ab ? p('ab', { betrag }) : betrag, rechts - 18, yy, { fett: true, groesse: 9, rechts: true })
    })
    y -= 76
  }
  absatz(s1, p('fussnote'), RAND, Math.max(y, 70), BREITE, { groesse: 7, farbe: pal.grau })
  fuss(s1, 1)

  // ---------- Seite 2 ----------
  const s2 = neueSeite()
  await kopf(s2, true)
  schreibe(s2, `${p('titel')} · ${d.kunde.name}${d.kunde.ort ? `, ${d.kunde.ort}` : ''}`, rechts, 795, {
    groesse: 8,
    farbe: pal.grau,
    rechts: true,
  })
  y = 755
  schreibe(s2, p('detail'), RAND, y, { groesse: 15, fett: true })
  y -= 22
  schreibe(s2, p('position'), RAND, y, { groesse: 7.5, farbe: pal.grau })
  schreibe(s2, p('chfExkl'), rechts, y, { groesse: 7.5, farbe: pal.grau, rechts: true })
  y -= 8
  linie(s2, RAND, rechts, y, 1.6, pal.text)
  y -= 14
  const tzeile = (l: string, w: string, a: { fett?: boolean } = {}) => {
    schreibe(s2, l.length > 95 ? `${l.slice(0, 94)}…` : l, RAND + 4, y, { groesse: 8.5, fett: !!a.fett })
    schreibe(s2, w, rechts - 4, y, { groesse: 8.5, fett: !!a.fett, rechts: true })
    linie(s2, RAND, rechts, y - 5)
    y -= 15
  }
  const betrag = (rappen: number) => formatChf(rappen)
  for (const b of r.bloecke) {
    tzeile(tx(b.titel), betrag(blockSumme(b)), { fett: true })
    for (const x of b.positionen) tzeile(tx(x.text), betrag(x.rappen))
  }
  y -= 4
  tzeile(p('totalExkl'), betrag(r.exklRappen), { fett: true })
  tzeile(p('mwst', { satz: d.mwstProzent }), betrag(r.mwstRappen))
  tzeile(p('totalInkl'), betrag(r.inklRappen), { fett: true })

  // Optionen links, Annahmen rechts.
  y -= 20
  const spalte = BREITE / 2 - 12
  let yl = y
  let yr = y
  schreibe(s2, p('optionen'), RAND, yl, { fett: true, groesse: 10.5 })
  schreibe(s2, p('annahmen'), RAND + spalte + 24, yr, { fett: true, groesse: 10.5 })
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
  const kastenY = Math.min(Math.min(yl, yr) - 16, 150)
  kasten(s2, RAND, kastenY, BREITE, 74, pal.dunkel, 18)
  const weiss = [1, 1, 1] as const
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
