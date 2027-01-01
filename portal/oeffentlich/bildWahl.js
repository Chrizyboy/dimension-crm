// Welches Bild zu welcher Variante und zu welcher Option gehört (Chris, 1.1.2027: «die Bilder müssten unterschiedlich
// sein und vergleichbar»). Varianten einer Solar-Offerte zeigen dasselbe Haus im selben Ausschnitt: nur Solar, mit
// Speicher, mit Ladestation, mit mehr Modulen. So sieht man den Unterschied, ohne zu lesen. Optionen bekommen je ein
// eigenes Bild; mehrere Speicher in einer Liste zeigen denselben Speicher in verschiedener Grösse. In einer Liste
// steht kein Bild zweimal.

import { h } from './bausteine.js'
import { bereinigt, bildZu, themenBild } from './bilder.js'

const SPEICHER = /speicher|batter|stockage/i
const LADEN = /ladestation|wallbox|borne|charger|wattpilot/i
const SOLAR = /solar|photovolta|\bpv\b|modul|panneau|dachseite|dachfl(ä|ae)che|\bpans?\b/i
const HAUS = '/bild/haus-900.webp'
const GANZ = /beide dachseiten|ganzes dach|ost.?west|deux pans|toit entier|tout le toit/i

/**
 * Was an einer Solaranlage dran ist, aus ihren Worten. «Ohne Speicher» zählt nicht als Speicher.
 * @param {...(string | null | undefined)} worte
 * @returns {{ solar: boolean, speicher: boolean, laden: boolean, ganz: boolean }}
 */
export function merkmale(...worte) {
  const text = bereinigt(worte.filter(Boolean).join(' '))
  return { solar: SOLAR.test(text), speicher: SPEICHER.test(text), laden: LADEN.test(text), ganz: GANZ.test(text) }
}

/**
 * Das Haus im immer gleichen Ausschnitt, je nach Ausstattung.
 * @param {{ speicher?: boolean, laden?: boolean, gross?: boolean }} m
 * @returns {string} Adresse des Bildes
 */
export const hausBild = (m) =>
  `/bild/haus/${m.gross ? 'gross' : 'solar'}${m.speicher ? '-speicher' : ''}${m.laden ? '-laden' : ''}.webp`

/**
 * Verteilt die Bilder so, dass keines zweimal steht: Zuerst bekommt jeder Eintrag sein liebstes Bild, wenn es noch
 * frei ist; wer leer ausging, nimmt danach das nächste freie seiner Wunschliste.
 */
function verteile(wuensche) {
  const listen = wuensche.map((liste) => liste.filter(Boolean))
  const belegt = new Set()
  const wahl = listen.map((liste) => {
    if (!liste.length || belegt.has(liste[0])) return null
    belegt.add(liste[0])
    return liste[0]
  })
  return wahl.map((datei, i) => {
    if (datei || !listen[i].length) return datei
    const frei = listen[i].find((d) => !belegt.has(d)) ?? listen[i][0]
    belegt.add(frei)
    return frei
  })
}

/**
 * Wie das Haus je Variante ausgestattet ist; `null` für eine Variante ohne Solaranlage (Wärmepumpe, Dach).
 * @param {{ titel?: string, text?: string, kwp?: number, batterie?: string }[]} liste
 * @returns {({ speicher: boolean, laden: boolean, gross: boolean } | null)[]}
 */
export function variantenMerkmale(liste) {
  const kwp = liste.map((x) => Number(x.kwp)).filter((n) => n > 0)
  const [klein, gross] = [Math.min(...kwp), Math.max(...kwp)]
  return liste.map((x) => {
    const m = merkmale(x.titel, x.text)
    const speicher = !!x.batterie || m.speicher
    if (!(Number(x.kwp) > 0) && !m.solar && !speicher && !m.laden) return null
    // Mehr Module als die kleinste Variante, oder der Text sagt es: das voll belegte Dach.
    return { speicher, laden: m.laden, gross: m.ganz || (gross > klein && Number(x.kwp) === gross) }
  })
}

/**
 * Ein Bild je Variante einer Offerte, keines doppelt.
 * @param {{ titel?: string, text?: string, kwp?: number, batterie?: string }[]} liste
 * @returns {(string | null)[]} Adressen in der Reihenfolge der Varianten
 */
export function variantenBilder(liste) {
  const merk = variantenMerkmale(liste)
  return verteile(
    liste.map((x, i) => {
      const m = merk[i]
      // Eine andere Anlage (Wärmepumpe, Klima, Dach): das Bild ihrer Bauart, danach ihr Zubehör und die
      // neutralen Bilder des Gewerks, damit auch hier jede Variante ihr eigenes Bild hat.
      if (!m) {
        const b = bildZu(x.titel, x.text)
        return [b.gross, ...b.wuensche, HAUS]
      }
      return [hausBild(m), hausBild({ ...m, gross: !m.gross }), themenBild('solar', true), themenBild('wartung', true)]
    }),
  )
}

/**
 * Das grosse Hausbild einer Offerte, das der Auswahl folgt: Wer den Speicher oder die Ladestation anhakt, sieht sie
 * im selben Bild auftauchen. Die Bilder blenden weich ineinander.
 * @param {{ speicher: boolean, laden: boolean, gross: boolean }} grund wie offeriert
 * @param {string} hinweis Wort unten rechts im Bild («Beispielbild»)
 * @returns {{ el: HTMLElement, zeige: (namen: string[]) => void }}
 */
export function hausSzene(grund, hinweis) {
  const bild = (src) => h('img', { src, alt: '', width: 960, height: 640, decoding: 'async' })
  let aktuell = hausBild(grund)
  const wort = hinweis ? h('figcaption', null, hinweis) : null
  const el = h('figure', { klasse: 'bild-flaeche szene' }, bild(aktuell), wort)
  let geladen = false
  return {
    el,
    zeige(namen) {
      const m = merkmale(...namen)
      const ziel = hausBild({
        speicher: grund.speicher || m.speicher,
        laden: grund.laden || m.laden,
        gross: grund.gross,
      })
      // Beim ersten Haken die übrigen Fassungen holen, damit der Wechsel nicht auf das Netz wartet.
      if (namen.length && !geladen) {
        geladen = true
        for (const speicher of [false, true])
          for (const laden of [false, true]) new Image().src = hausBild({ speicher, laden, gross: grund.gross })
      }
      if (ziel === aktuell) return
      aktuell = ziel
      const neu = bild(ziel)
      neu.className = 'szene-neu'
      el.insertBefore(neu, wort)
      const zeigen = () => {
        if (aktuell !== ziel) return neu.remove()
        neu.classList.add('da')
        // Was darunter lag, räumt sich nach dem Überblenden weg.
        setTimeout(() => {
          if (aktuell !== ziel) return
          for (const alt of [...el.querySelectorAll('img')]) if (alt !== neu) alt.remove()
          neu.className = ''
        }, 700)
      }
      if (neu.decode) neu.decode().then(zeigen, zeigen)
      else neu.onload = zeigen
    },
  }
}

/** Speicher mit 1, 2 oder 3 Modulen: rund 5 kWh je Modul. */
const stufe = (kwh) => Math.min(3, Math.max(1, Math.round(kwh / 5)))
const kwhAus = (name) => {
  const m = /(\d+(?:[.,]\d+)?)\s*kWh/i.exec(name ?? '')
  return m ? Number(m[1].replace(',', '.')) : null
}

/**
 * Ein Bild je Option einer Offerte, keines doppelt. Ein Produktbild des Herstellers steht nur, wenn es in der Liste
 * das einzige seiner Art ist; zwei Speicher zeigen stattdessen denselben Speicher in zwei Grössen.
 * @param {string[]} namen Namen der Optionen
 * @returns {ReturnType<typeof bildZu>[]}
 */
export function optionenBilder(namen) {
  const erst = namen.map((n) => bildZu(n))
  const speicher = erst.flatMap((b, i) => (b.art === 'speicher' ? [{ i, kwh: kwhAus(namen[i]) }] : []))
  // Mehrere Speicher: nach Grösse gereiht, der grösste bekommt das höchste Bild.
  const rang = [...speicher].sort((a, b) => (a.kwh ?? 0) - (b.kwh ?? 0))
  const wuensche = erst.map((b, i) => {
    const thema = b.art ? themenBild(b.art) : null
    if (b.art !== 'speicher') return [b.datei, thema]
    const platz = rang.findIndex((s) => s.i === i)
    const kwh = speicher.find((s) => s.i === i)?.kwh
    const nachRang = `/bild/thema/speicher-${Math.max(1, 3 - (rang.length - 1 - platz))}-k.webp`
    const nachGroesse = kwh ? `/bild/thema/speicher-${stufe(kwh)}-k.webp` : null
    return speicher.length > 1 ? [nachGroesse, nachRang, thema] : [b.quelle ? b.datei : nachGroesse, b.datei, thema]
  })
  return verteile(wuensche).map((datei, i) =>
    datei === erst[i].datei
      ? erst[i]
      : { ...erst[i], datei, gross: datei ? datei.replace('-k.webp', '.webp') : null, quelle: null },
  )
}
