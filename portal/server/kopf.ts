// Köpfe und Cookie des Portal-Servers. Alles, was die Sitzung schützt, steht hier an einem Ort.

/**
 * Name des Sitzungs-Cookies. Die Vorsilbe «__Host-» lässt der Browser nur zu, wenn das Cookie Secure ist, für den
 * ganzen Pfad gilt und an genau diesen Host gebunden bleibt. Eine andere Subdomain kann es so nicht überschreiben.
 */
export const COOKIE = '__Host-mh_sitzung'

/** Länger als so lebt keine Sitzung im Browser, auch wenn die Datenbank mehr erlaubt. */
const HOECHSTENS_SEKUNDEN = 60 * 60 * 24 * 30

/** Köpfe für jede Antwort: nur eigene Skripte und Bilder, nie in einem fremden Rahmen, nie in Suchmaschinen. */
export const SICHERHEIT: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; " +
    "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Robots-Tag': 'noindex, nofollow',
}

/** Liest das Sitzungs-Cookie aus dem Kopf «Cookie». Leer, wenn keines da ist oder es nicht wie ein Token aussieht. */
export function leseSitzung(req: Request): string {
  const kopf = req.headers.get('cookie') ?? ''
  for (const teil of kopf.split(';')) {
    const [name, ...rest] = teil.trim().split('=')
    if (name === COOKIE) {
      const wert = rest.join('=')
      // Nur Zeichen, die ein Token haben kann. Alles andere wäre ein Versuch, den Kopf zu verbiegen.
      return /^[A-Za-z0-9._~-]{16,200}$/.test(wert) ? wert : ''
    }
  }
  return ''
}

/**
 * Baut das Cookie für eine neue Sitzung. HttpOnly: kein Skript kann es lesen. SameSite=Lax: fremde Seiten können
 * damit keine Aktion auslösen, der Link aus der Einladung funktioniert trotzdem.
 */
export function setzeSitzung(token: string, gueltigBis: string | undefined, jetzt = Date.now()): string {
  const bis = gueltigBis ? Date.parse(gueltigBis) : NaN
  const rest = Number.isFinite(bis) ? Math.floor((bis - jetzt) / 1000) : 60 * 60 * 24
  const sekunden = Math.max(60, Math.min(rest, HOECHSTENS_SEKUNDEN))
  return `${COOKIE}=${token}; Path=/; Max-Age=${sekunden}; HttpOnly; Secure; SameSite=Lax`
}

/** Löscht das Cookie im Browser (beim Abmelden und wenn die Datenbank die Sitzung nicht mehr kennt). */
export function loescheSitzung(): string {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
}

/**
 * Kommt die Anfrage wirklich von unserer eigenen Seite? Der Browser setzt «Origin» selbst, eine fremde Seite kann
 * ihn nicht fälschen. Dazu ein eigener Kopf, den ein fremdes Formular nicht mitschicken kann.
 */
export function vonUns(req: Request): boolean {
  const herkunft = req.headers.get('origin')
  return herkunft === new URL(req.url).origin && req.headers.get('x-mein-halora') === '1'
}

/** JSON-Antwort der Schnittstelle. Nie im Zwischenspeicher: jede Antwort gehört zu genau einer Person. */
export function json(status: number, koerper: unknown, cookie?: string): Response {
  const kopf = new Headers({
    ...SICHERHEIT,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  if (cookie) kopf.append('Set-Cookie', cookie)
  return new Response(JSON.stringify(koerper), { status, headers: kopf })
}
