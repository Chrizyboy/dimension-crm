// Nur für Node (lokaler Server, Browser-Tests): Der Portal-Server benutzt für den Werkvertrag denselben Code wie das
// CRM. Dort heissen Importe «@/…» und haben keine Endung; Cloudflare (wrangler) und Vitest lösen das selbst auf,
// Node braucht diesen Haken. Muss geladen sein, bevor server/worker.ts importiert wird.
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, resolve as pfad } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))

registerHooks({
  resolve(spez, ctx, weiter) {
    let ziel = null
    if (spez.startsWith('@/')) ziel = SRC + spez.slice(2)
    else if (spez.startsWith('.') && ctx.parentURL?.startsWith('file:') && !/\.[a-z]+$/.test(spez))
      ziel = pfad(dirname(fileURLToPath(ctx.parentURL)), spez)
    if (ziel)
      for (const endung of ['.ts', '/index.ts'])
        if (existsSync(ziel + endung)) return weiter(pathToFileURL(ziel + endung).href, ctx)
    return weiter(spez, ctx)
  },
})
