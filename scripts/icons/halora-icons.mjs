/**
 * App-Symbol Halora (Chris 18.12.2026): dasselbe wie im Browser-Tab der Halora-Website (`public/halora/icon.svg`:
 * schwarzes Quadrat, weisses «h», goldener Punkt) für Windows-App (Taskleiste, Desktop) und Handy-App.
 * Ersetzt die Bilder, die `icons_erzeugen.py` für das Dimension-Signet schreibt.
 *
 * - Handy (apple-touch-icon, Manifest): randlos, iOS und Android runden selbst ab; Zeichen in der sicheren Zone.
 * - Windows: mit runden Ecken auf durchsichtigem Grund, .ico mit eingebetteten PNG je Grösse.
 *
 * Aufruf (aus dem Projektordner): node scripts/icons/halora-icons.mjs   (braucht Playwright mit Chromium, sonst PW_CHROMIUM setzen)
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const WURZEL = resolve(import.meta.dirname, '../..')
const PUBLIC = resolve(WURZEL, 'public')
const TAURI = resolve(WURZEL, 'src-tauri/icons')

const tab = readFileSync(resolve(PUBLIC, 'halora/icon.svg'), 'utf8')
// Handy: ganze Fläche schwarz, Zeichen auf 80 % verkleinert (sichere Zone der maskable-Symbole).
const handySvg = tab
  .replace(
    '<rect width="40" height="40" rx="9" fill="#111"/>',
    '<rect width="40" height="40" fill="#111"/><g transform="translate(4 4) scale(0.8)">',
  )
  .replace('</svg>', '</g></svg>')

// Eigenes Chromium wie bei den Browser-Tests: PW_CHROMIUM=/pfad/zu/chromium
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {})
const seite = await browser.newPage()
async function png(svg, groesse) {
  await seite.setViewportSize({ width: groesse, height: groesse })
  await seite.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${groesse}" height="${groesse}" `)}</body></html>`,
  )
  return seite.screenshot({ omitBackground: true })
}

for (const [name, g] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
]) {
  writeFileSync(resolve(PUBLIC, name), await png(handySvg, g))
}
writeFileSync(resolve(PUBLIC, 'icon.svg'), tab)

const windows = {
  '32x32.png': 32,
  '64x64.png': 64,
  '128x128.png': 128,
  '128x128@2x.png': 256,
  'icon.png': 512,
  'Square30x30Logo.png': 30,
  'Square44x44Logo.png': 44,
  'Square71x71Logo.png': 71,
  'Square89x89Logo.png': 89,
  'Square107x107Logo.png': 107,
  'Square142x142Logo.png': 142,
  'Square150x150Logo.png': 150,
  'Square284x284Logo.png': 284,
  'Square310x310Logo.png': 310,
  'StoreLogo.png': 50,
}
for (const [name, g] of Object.entries(windows)) writeFileSync(resolve(TAURI, name), await png(tab, g))

// .ico: jede Grösse als eingebettetes PNG (Windows Vista und neuer).
const groessen = [16, 20, 24, 32, 40, 48, 64, 128, 256]
const bilder = []
for (const g of groessen) bilder.push(await png(tab, g))
const kopf = Buffer.alloc(6 + 16 * bilder.length)
kopf.writeUInt16LE(0, 0)
kopf.writeUInt16LE(1, 2)
kopf.writeUInt16LE(bilder.length, 4)
let versatz = kopf.length
bilder.forEach((b, i) => {
  const g = groessen[i],
    e = 6 + 16 * i
  kopf.writeUInt8(g >= 256 ? 0 : g, e)
  kopf.writeUInt8(g >= 256 ? 0 : g, e + 1)
  kopf.writeUInt16LE(1, e + 4)
  kopf.writeUInt16LE(32, e + 6)
  kopf.writeUInt32LE(b.length, e + 8)
  kopf.writeUInt32LE(versatz, e + 12)
  versatz += b.length
})
writeFileSync(resolve(TAURI, 'icon.ico'), Buffer.concat([kopf, ...bilder]))

// macOS (Tauri verlangt die Datei): Behälter mit einem 1024-px-PNG (Typ ic10).
const gross = await png(tab, 1024)
const eintrag = Buffer.alloc(8)
eintrag.write('ic10', 0)
eintrag.writeUInt32BE(8 + gross.length, 4)
const icns = Buffer.alloc(8)
icns.write('icns', 0)
icns.writeUInt32BE(16 + gross.length, 4)
writeFileSync(resolve(TAURI, 'icon.icns'), Buffer.concat([icns, eintrag, gross]))

await browser.close()
console.log('Halora-Symbole geschrieben.')
