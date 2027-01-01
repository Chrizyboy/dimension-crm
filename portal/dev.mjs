// Lokaler Portal-Server zum Entwickeln und für die Browser-Tests: derselbe Code wie der Worker, nur von Node bedient.
//   node --experimental-transform-types portal/dev.mjs --attrappe      mit erfundenen Daten (ohne Supabase), http://localhost:8788
//   PORTAL_EDGE_URL=… PORTAL_SCHLUESSEL=… node --experimental-transform-types portal/dev.mjs      gegen die lokale Edge Function
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

import './haken.mjs'

// Erst nach dem Haken laden: der Server benutzt für den Werkvertrag den Code des CRM (Importe «@/…»).
const { default: worker } = await import('./server/worker.ts')

const ORDNER = join(fileURLToPath(new URL('.', import.meta.url)), 'oeffentlich')
const ARTEN = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}
const PORT = Number(process.env.PORT ?? 8788)

const env = { PORTAL_EDGE_URL: process.env.PORTAL_EDGE_URL, PORTAL_SCHLUESSEL: process.env.PORTAL_SCHLUESSEL }
if (process.argv.includes('--attrappe')) {
  const a = await import('./pruefung/attrappe.mjs')
  a.starte()
  Object.assign(env, { PORTAL_EDGE_URL: `http://127.0.0.1:${a.PORT}/`, PORTAL_SCHLUESSEL: a.SCHLUESSEL })
}

/** Liefert die Dateien der Oberfläche aus, wie es bei Cloudflare «assets» tut. Unbekanntes wird die Startseite. */
env.ASSETS = {
  async fetch(req) {
    const pfad = normalize(new URL(req.url).pathname).replace(/^(\.\.[/\\])+/, '')
    const datei = join(ORDNER, pfad === '/' || !extname(pfad) ? 'index.html' : pfad)
    if (!datei.startsWith(ORDNER)) return new Response('Nicht gefunden', { status: 404 })
    try {
      return new Response(await readFile(datei), {
        headers: { 'content-type': ARTEN[extname(datei)] ?? 'application/octet-stream' },
      })
    } catch {
      return new Response('Nicht gefunden', { status: 404 })
    }
  },
}

http
  .createServer(async (req, res) => {
    const teile = []
    for await (const teil of req) teile.push(teil)
    const anfrage = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: Object.entries(req.headers).filter(([, w]) => typeof w === 'string'),
      body: ['GET', 'HEAD'].includes(req.method ?? 'GET') ? undefined : Buffer.concat(teile),
    })
    const antwort = await worker.fetch(anfrage, env)
    const kopf = {}
    antwort.headers.forEach((wert, name) => {
      if (name !== 'set-cookie') kopf[name] = wert
    })
    const cookies = antwort.headers.getSetCookie()
    if (cookies.length) kopf['set-cookie'] = cookies
    res.writeHead(antwort.status, kopf)
    res.end(Buffer.from(await antwort.arrayBuffer()))
  })
  .listen(PORT, () => console.log(`Mein Halora läuft auf http://localhost:${PORT}`))
