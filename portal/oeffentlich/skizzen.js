// Gezeichnete Bilder für leere Zustände und Bestätigungen: wenige Striche, ein goldener Akzent. Sie entstehen als
// SVG-Knoten (nie als zusammengesetztes HTML) und zeichnen sich beim Erscheinen einmal. Fürs Vorlesen sind sie
// stumm, der Satz daneben sagt alles.

const SVG = 'http://www.w3.org/2000/svg'

/** Jede Skizze: Liste von [Form, Angaben, Klasse]. Fläche 132 × 96. */
const SKIZZEN = {
  haus: [
    ['circle', { cx: 104, cy: 24, r: 8 }, 'gold zieh'],
    [
      'path',
      { d: 'M104 8v4M104 36v4M88 24h4M116 24h4M93 13l3 3M112 32l3 3M115 13l-3 3M96 32l-3 3' },
      'gold zieh spaet',
    ],
    ['path', { d: 'M14 84h104' }, 'zieh'],
    ['path', { d: 'M34 84V50l28-22 28 22v34' }, 'zieh'],
    ['path', { d: 'M56 84V66h12v18M74 58h10v10H74z' }, 'zieh spaet'],
    ['path', { d: 'M44 46l16-13 7 6-16 13z' }, 'gold zieh spaet'],
  ],
  post: [
    ['rect', { x: 24, y: 26, width: 72, height: 48, rx: 6 }, 'zieh'],
    ['path', { d: 'M24 33l36 24 36-24' }, 'zieh'],
    ['circle', { cx: 98, cy: 72, r: 13 }, 'fuell'],
    ['circle', { cx: 98, cy: 72, r: 13 }, 'gold zieh spaet'],
    ['path', { d: 'M92 72l4.5 4.5 8-9' }, 'gold zieh spaet'],
  ],
  ordner: [
    ['path', { d: 'M22 34a6 6 0 0 1 6-6h22l8 8h46a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z' }, 'zieh'],
    ['path', { d: 'M40 56h52M40 66h34' }, 'gold zieh spaet'],
  ],
  kalender: [
    ['rect', { x: 28, y: 24, width: 76, height: 58, rx: 6 }, 'zieh'],
    ['path', { d: 'M28 40h76M46 18v12M86 18v12' }, 'zieh'],
    ['path', { d: 'M52 60l9 9 18-20' }, 'gold zieh spaet'],
  ],
  gespraech: [
    ['path', { d: 'M22 30a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H48L34 72V60h-6a6 6 0 0 1-6-6z' }, 'zieh'],
    ['path', { d: 'M92 42h12a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6h-4v10L88 74H70a6 6 0 0 1-6-6' }, 'gold zieh spaet'],
    ['path', { d: 'M38 42h28M38 50h18' }, 'zieh spaet'],
  ],
}

/**
 * Eine Skizze als SVG-Knoten.
 * @param {keyof typeof SKIZZEN} name
 * @returns {SVGElement}
 */
export function skizze(name) {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('class', 'skizze')
  svg.setAttribute('viewBox', '0 0 132 96')
  svg.setAttribute('aria-hidden', 'true')
  for (const [form, angaben, klasse] of SKIZZEN[name] ?? []) {
    const e = document.createElementNS(SVG, form)
    for (const [k, v] of Object.entries(angaben)) e.setAttribute(k, String(v))
    // Länge 1, damit sich jede Linie mit derselben Regel zeichnen lässt.
    e.setAttribute('pathLength', '1')
    e.setAttribute('class', klasse)
    svg.append(e)
  }
  return svg
}
