import { Blatt } from '@/services/haloraPdf/blatt'
import { spalten } from '@/services/haloraPdf/spalten'
import {
  abschnitt,
  kaesten,
  klein,
  liste,
  tabelle,
  titel,
  unterschriften,
  unterzeile,
} from '@/services/haloraPdf/teile'
import type { VertragBlatt } from '../lib/vertragBlatt'
import type { VertragInhalt } from '../lib/vertragInhalt'

/** «2. Termine» → «Termine», «Zahlungsplan:» → «Zahlungsplan»: Das Briefblatt zählt die Abschnitte selbst. */
const blank = (s: string) =>
  s
    .replace(/^\d+\.\s*/, '')
    .replace(/\s*:\s*$/, '')
    .trim()
const betrag = (s: string) => s.replace(/^CHF\s*/, '')

/**
 * Werkvertrag (oder Auftragsbestätigung) auf dem Halora-Briefblatt, im Aufbau des Vertrags Hünenberg vom
 * 29.12.2026: Titel, zwei Kästen für die Parteien, Abschnitte mit goldenem Balken, Werklohn und Zahlungsplan als
 * Tabellen, Unterschriften nebeneinander, danach die AGB zweispaltig. Der Inhalt kommt unverändert aus `vertragInhalt`.
 */
export async function werkvertragPdfHalora(v: VertragInhalt, bl: VertragBlatt): Promise<Uint8Array> {
  const b = await Blatt.neu(`${bl.dokument} ${bl.nummer} ${v.firma}`, {
    firma: v.firma,
    zeilen: bl.kopfZeilen,
    fuss: `${bl.dokument} ${bl.nummer} · ${v.firma}`,
    seite: (nr, von) => `${bl.seite[0]} ${String(nr)} ${bl.seite[1]} ${String(von)}`,
  })
  let nr = 0
  const kapitel = (s: string) => {
    nr += 1
    abschnitt(b, `${String(nr)}. ${blank(s)}`)
  }

  titel(b, bl.dokument)
  unterzeile(b, bl.unterzeile)
  kaesten(b, [
    {
      titel: bl.unternehmerTitel,
      zeilen: [v.firma, ...bl.unternehmerZeilen, `${bl.vertretenDurch} ${v.unterzeichner}`],
    },
    { titel: bl.kundeTitel, zeilen: bl.kundeZeilen },
  ])

  kapitel(v.abschnitt1)
  b.absatz(v.einleitung, { nach: 4 })
  b.absatz(v.leistungenTitel, { nach: 2 })
  liste(b, v.leistungen)
  if (v.optionen.length) {
    b.absatz(v.optionenTitel, { nach: 2 })
    liste(
      b,
      v.optionen.map((o) => o.text),
    )
  }

  if (v.ziele) {
    kapitel(v.ziele.titel)
    if (v.ziele.intro.length) b.absatz(v.ziele.intro, { nach: 2 })
    if (v.ziele.punkte.length) liste(b, v.ziele.punkte)
    if (v.ziele.hinweis?.length) klein(b, v.ziele.hinweis)
  }

  kapitel(v.abschnitt2)
  for (const [name, wert] of v.termine) b.absatz([{ text: `${name} `, fett: true }, { text: wert }])
  b.y -= 3
  klein(b, v.terminHinweis)

  kapitel(v.abschnitt3)
  tabelle(
    b,
    [{ titel: bl.position }, { titel: 'CHF', breite: 90, rechts: true }],
    [{ zellen: [bl.anlage, betrag(v.total[1])] }, { zellen: [bl.werklohn, betrag(v.total[1])], art: 'summe' }],
  )

  if (v.raten.length) {
    kapitel(v.planTitel)
    tabelle(
      b,
      [{ titel: bl.rate }, { titel: 'CHF', breite: 90, rechts: true }],
      [
        ...v.raten.map(([name, chf], i) => ({
          zellen: [blank(name), betrag(chf)],
          ...(i === 0 ? { art: 'gold' as const } : {}),
        })),
        { zellen: [bl.total, betrag(v.total[1])], art: 'summe' as const },
      ],
    )
    klein(b, bl.zahlHinweis)
  }

  kapitel(bl.bestimmungenTitel)
  b.absatz(bl.bestimmungen)

  const kunde = bl.kundeZeilen[0] ?? ''
  await unterschriften(b, [
    {
      rolle: bl.unternehmerTitel,
      name: v.firma,
      unter: `${bl.ortDatumLabel} · ${v.unterzeichner}`,
      ...(v.unterschriftBild ? { bild: v.unterschriftBild, ortDatum: bl.ortDatum } : {}),
    },
    v.kundeUnterschreibt ? { rolle: bl.kundeTitel, name: kunde, unter: `${bl.ortDatumLabel} · ${kunde}` } : null,
  ])

  b.neueSeite()
  titel(b, bl.agbTitel, 14)
  b.y -= 4
  spalten(b, v.agb)
  return b.fertig()
}
