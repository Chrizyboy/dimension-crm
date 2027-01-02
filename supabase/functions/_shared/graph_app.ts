// Mail im Namen der App selbst senden (Microsoft Graph, Anwendungsberechtigung Mail.Send), ohne angemeldete Person.
// Gebraucht für Mails, die sofort hinaus müssen und keinen Inhalt zum Freigeben haben: der Anmeldecode des
// Kundenportals. Die Anmeldemail von Halora Work (Edge Function «anmeldemail») macht dasselbe auf eigenem Weg und
// bleibt unverändert, damit an der Anmeldung des Teams nichts bricht.

import { leseJson, rufe } from './http.ts'
import { graphBasis } from './microsoft.ts'
import { brauche, env } from './umgebung.ts'
import type { InlineBild } from './kundenmail.ts'

/** Zugangs-Token der App (ohne Person). */
async function appToken(): Promise<string> {
  const basis = env('MS_LOGIN_URL') ?? 'https://login.microsoftonline.com'
  const res = await rufe(
    `${basis}/${brauche('MS_TENANT_ID')}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: brauche('MS_CLIENT_ID'),
        client_secret: brauche('MS_CLIENT_SECRET'),
        scope: 'https://graph.microsoft.com/.default',
        grant_type: 'client_credentials',
      }),
    },
    { versuche: 2 },
  )
  const daten = await leseJson<{ access_token?: string }>(res)
  if (!res.ok || !daten?.access_token) throw new Error(`microsoft_token:${res.status}`)
  return daten.access_token
}

/**
 * Sendet eine HTML-Mail aus dem Postfach `absender`. Nie automatisch wiederholt (sonst womöglich zwei Codes).
 * `inline` sind Bilder, die das HTML über `cid:` zeigt.
 * Gibt zurück, ob Microsoft die Mail angenommen hat.
 */
export async function sendeAlsApp(
  absender: string,
  mail: { an: string; betreff: string; html: string },
  inline: InlineBild[] = [],
): Promise<boolean> {
  const res = await rufe(
    `${graphBasis()}/users/${encodeURIComponent(absender)}/sendMail`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${await appToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: mail.betreff,
          body: { contentType: 'HTML', content: mail.html },
          toRecipients: [{ emailAddress: { address: mail.an } }],
          // Bilder des Kundenmail-Rahmens (Logo, Foto der zuständigen Person) als Inline-Anhang (cid).
          ...(inline.length > 0
            ? {
                attachments: inline.map((b) => ({
                  '@odata.type': '#microsoft.graph.fileAttachment',
                  name: b.name,
                  contentType: b.contentType,
                  contentBytes: b.base64,
                  contentId: b.cid,
                  isInline: true,
                })),
              }
            : {}),
        },
        saveToSentItems: false,
      }),
    },
    { versuche: 1, zeitlimitMs: 8000 },
  )
  return res.ok
}
