import { formatKundennummer } from '@/lib/kontakt'
import type { TFunction } from 'i18next'
import { formatChf, formatDatum } from '@/lib/format'
import { HALORA_WEB } from '@/lib/haloraMarke'
import { ibanAnzeige, ibanPruefen, zeilenBetrag } from '@/lib/rechnung'
import type { RechnungVoll } from '@/types/rechnung'
import { Blatt, BREITE, MM, RAND } from './haloraPdf/blatt'
import { kaesten, klein, type Reihe, type Spalte, tabelle, titel, unterzeile } from './haloraPdf/teile'
import { zahlteilZeichnen } from './zahlteil'
import { mwstNummerOhneZusatz } from '@/lib/mwstNummer'

const chf = (rappen: number) => formatChf(rappen, { mitWaehrung: false })

/**
 * Rechnung oder Mahnung der Halora Energie AG auf dem Halora-Briefblatt, im Aufbau der Akontorechnung Hünenberg
 * vom 29.12.2026 (Chris 30.12.2026: «auch Rechnungen genau in dem Style»): Empfänger im Kasten rechts, Titel nach
 * Art der Rechnung, Angaben als Liste, Positionen als Tabelle, unten der QR-Zahlteil. Gleiche Zahlen und gleiche
 * Regeln wie `rechnungPdf` (QR nur für gestellte Rechnungen mit gültiger IBAN).
 */
export async function rechnungPdfHalora(r: RechnungVoll, t: TFunction, mahnstufe = 0): Promise<Uint8Array> {
  const f = r.firma_daten
  const e = r.empfaenger
  const kopfTitel = mahnstufe
    ? t('rechnungen.pdf.mahnung', { stufe: mahnstufe, nummer: r.nummer ?? '' })
    : t(`rechnungen.pdf.art.${r.art}`, { defaultValue: t('rechnungen.pdf.art.frei') })
  const ort = [f.plz, f.ort].filter(Boolean).join(' ')
  const firmaZeile = [
    f.name,
    [f.strasse, ort].filter(Boolean).join(', '),
    f.mwst_nr ? `UID ${mwstNummerOhneZusatz(f.mwst_nr)}` : '',
    f.email,
  ]
    .filter(Boolean)
    .join(' · ')
  const b = await Blatt.neu(`${kopfTitel} ${r.nummer ?? ''}`.trim(), {
    firma: f.name,
    zeilen: [
      [f.strasse, ort].filter(Boolean).join(', '),
      f.mwst_nr ? t('rechnungen.pdf.uidMwst', { nummer: mwstNummerOhneZusatz(f.mwst_nr) }) : '',
      [f.email, HALORA_WEB].filter(Boolean).join(' · '),
    ].filter(Boolean),
    fuss: firmaZeile,
    seite: (nr, von) => t('rechnungen.pdf.seite', { nr, von }),
  })
  const iban = f.iban && ibanPruefen(f.iban) === 'ok' && r.status !== 'entwurf' ? f.iban : null

  b.y -= 14
  kaesten(b, [
    null,
    {
      titel: t('rechnungen.pdf.an'),
      zeilen: [e.name, e.zusatz, e.strasse, [e.plz, e.ort].filter(Boolean).join(' ')],
    },
  ])
  b.y += 8
  titel(b, kopfTitel)
  // Keine Unterzeile, die nur den Kopftitel wiederholt («Teilrechnung / Teilrechnung 200005»).
  const unter = r.titel.trim()
  const doppelt = unter === kopfTitel || unter === `${kopfTitel} ${r.projekt_nummer ?? ''}`.trim()
  if (unter && unter !== r.positionen[0]?.text.trim() && !doppelt) unterzeile(b, r.titel)
  else b.y -= 10

  const angaben: [string, string][] = [
    [t('rechnungen.pdf.nummer'), r.nummer ?? t('rechnungen.entwurf')],
    [t('rechnungen.pdf.datum'), r.datum ? formatDatum(mahnstufe && r.gemahnt_am ? r.gemahnt_am : r.datum) : '–'],
    ...(r.projekt_nummer
      ? [
          [t('rechnungen.pdf.projekt'), [r.projekt_nummer, r.projekt_titel].filter(Boolean).join(', ')] as [
            string,
            string,
          ],
        ]
      : []),
    ...(r.kundennummer
      ? [[t('rechnungen.pdf.kundennummer'), formatKundennummer(r.kundennummer)] as [string, string]]
      : []),
    ...(r.kunden_referenz ? [[t('rechnungen.pdf.referenz'), r.kunden_referenz] as [string, string]] : []),
    [
      t('rechnungen.pdf.faellig'),
      mahnstufe && r.mahnfrist ? formatDatum(r.mahnfrist) : r.faellig_am ? formatDatum(r.faellig_am) : '–',
    ],
  ]
  for (const [name, wert] of angaben) {
    b.text(name, b.links + 4.5, b.y, { groesse: 8, farbe: 'leise' })
    b.absatz(wert, { x: 82, nach: 3 })
  }
  b.y -= 8

  if (mahnstufe) {
    b.absatz(
      t(`rechnungen.pdf.mahntext${String(Math.min(mahnstufe, 3))}`, {
        nummer: r.nummer,
        datum: r.datum ? formatDatum(r.datum) : '',
      }),
      { nach: 10 },
    )
  }

  // Einheiten aus der Datenbank sind deutsch; bekannte erscheinen in der Sprache der Rechnung.
  const einheit = (x: string | undefined) => (x ? t(`rechnungen.einheit.${x}`, { defaultValue: x }) : '')
  // Menge und Einzelpreis nur zeigen, wenn sie etwas sagen (nicht bei «1 pauschal»).
  const mitMenge = r.positionen.some((p) => p.menge !== 1)
  const spalten: Spalte[] = [
    { titel: t('rechnungen.pdf.bezeichnung') },
    ...(mitMenge
      ? [
          { titel: t('rechnungen.pdf.menge'), breite: 70, rechts: true },
          { titel: t('rechnungen.pdf.preis'), breite: 70, rechts: true },
        ]
      : []),
    { titel: 'CHF', breite: 80, rechts: true },
  ]
  const leer = mitMenge ? ['', ''] : []
  const satz = r.mwst_satz.toLocaleString('de-CH')
  const reihen: Reihe[] = [
    ...r.positionen.map((p) => ({
      zellen: [
        p.text,
        ...(mitMenge ? [`${p.menge.toLocaleString('de-CH')} ${einheit(p.einheit)}`.trim(), chf(p.preis_rappen)] : []),
        chf(zeilenBetrag(p)),
      ],
    })),
    { zellen: [t('rechnungen.pdf.netto'), ...leer, chf(r.netto_rappen)] },
    {
      zellen: [t('rechnungen.pdf.mwst', { satz }), ...leer, chf(r.mwst_rappen)],
    },
    { zellen: [t('rechnungen.pdf.totalInkl'), ...leer, chf(r.total_rappen)], art: 'summe' },
    ...(r.bezahlt_rappen > 0
      ? [
          { zellen: [t('rechnungen.pdf.bezahlt'), ...leer, chf(-r.bezahlt_rappen)] },
          {
            zellen: [t('rechnungen.pdf.offen'), ...leer, chf(r.total_rappen - r.bezahlt_rappen)],
            art: 'summe' as const,
          },
        ]
      : []),
  ]
  tabelle(b, spalten, reihen)

  if (f.iban) {
    klein(
      b,
      // Ohne Bankname nicht «auf , IBAN …» (Prüfung 1.1.2027).
      t(`rechnungen.pdf.${iban ? 'bankQr' : 'bank'}${f.bank?.trim() ? '' : 'OhneName'}`, {
        bank: f.bank ?? '',
        iban: ibanAnzeige(f.iban),
        firma: f.name,
        nummer: r.nummer ?? '',
      }),
    )
  }

  if (iban) {
    // Der Zahlteil braucht die untersten 105 mm; reicht der Platz nicht, kommt er auf eine eigene Seite.
    if (b.y < 105 * MM + 34) b.neueSeite()
    const { StandardFonts } = await import('pdf-lib')
    const y = 105 * MM + 12
    b.seite.drawLine({
      start: { x: RAND, y: y + 12 },
      end: { x: BREITE - RAND, y: y + 12 },
      thickness: 0.75,
      color: b.farbe('linie'),
    })
    b.text(firmaZeile, RAND, y, { groesse: 7.6, farbe: 'fuss' })
    b.fussAus()
    await zahlteilZeichnen(
      b.seite,
      {
        normal: await b.doc.embedFont(StandardFonts.Helvetica),
        fett: await b.doc.embedFont(StandardFonts.HelveticaBold),
      },
      t,
      {
        iban,
        glaeubiger: { name: f.name, strasse: f.strasse, plz: f.plz, ort: f.ort },
        schuldner: e.plz || e.ort ? { name: e.name, strasse: e.strasse, plz: e.plz, ort: e.ort } : null,
        betragRappen: r.total_rappen - r.bezahlt_rappen,
        mitteilung: t('rechnungen.pdf.titel', { nummer: r.nummer ?? '' }),
      },
    )
  }
  return b.fertig()
}
