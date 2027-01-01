import { supabase } from '@/services/supabase'

function db() {
  if (!supabase) throw new Error('Keine Datenbank verbunden')
  return supabase
}

/** Dokumente, die als feste Fassung ins Kundenportal gehen (Entscheid 0074). */
export type FassungArt = 'offerte' | 'werkvertrag'

/** Eine fürs Kundenportal freigegebene Fassung. Sie ist unveränderlich und lässt sich nur zurückziehen. */
export interface PortalFassung {
  id: string
  fassung: number
  titel: string | null
  bytes: number | null
  speicher_pfad: string | null
  freigegeben_am: string | null
  annahme_bis: string | null
  zurueckgezogen_am: string | null
  zurueckgezogen_grund: string | null
  /** Wer diese Fassung bestätigen muss oder bestätigt hat (nur bei Dokumenten, die unterschrieben werden). */
  portal_unterschriften?: FassungUnterschrift[]
}

/** Eine Person, die eine Fassung unterzeichnen muss: offen, unterzeichnet (im Portal oder auf Papier) oder entfallen. */
export interface FassungUnterschrift {
  id: string
  zugang_id: string | null
  name: string
  status: string
  weg: string | null
  unterzeichnet_am: string | null
  /** Unterschrift von Hand aus dem Portal: Striche im Feld 1000 × 400 (je Strich x, y, x, y …). */
  zeichnung?: unknown
}

/** Grösste Datei fürs Portal. Offerten aus Eturnity liegen weit darunter. */
export const FASSUNG_MAX_BYTES = 20 * 1024 * 1024

/** Ist das Kundenportal im aktiven Mandat eingeschaltet? Ohne Datenbank: nein. */
export async function ladePortalAktiv(): Promise<boolean> {
  if (!supabase) return false
  const { data, error } = await supabase.rpc('portal_aktiv')
  if (error) throw error
  return data
}

/** Alle Fassungen einer Offerte oder eines Werkvertrags, die neueste zuerst. */
export async function ladeFassungen(art: FassungArt, bezugId: string): Promise<PortalFassung[]> {
  const { data, error } = await db()
    .from('dokument_fassungen')
    .select(
      'id, fassung, titel, bytes, speicher_pfad, freigegeben_am, annahme_bis, zurueckgezogen_am, zurueckgezogen_grund, portal_unterschriften(id, zugang_id, name, status, weg, unterzeichnet_am, zeichnung)',
    )
    .eq('art', art)
    .eq('bezug_id', bezugId)
    .is('geloescht_am', null)
    .order('fassung', { ascending: false })
  if (error) throw error
  return data
}

/** Die Fassung, die der Kunde gerade sieht: freigegeben und nicht zurückgezogen (es gibt höchstens eine). */
export function gueltigeFassung(liste: PortalFassung[]): PortalFassung | null {
  return liste.find((f) => f.freigegeben_am && !f.zurueckgezogen_am) ?? null
}

/** Das Feld, in dem das Portal die Unterschrift zeichnet. */
export const ZEICHNUNG_FELD = { breite: 1000, hoehe: 400 }

/**
 * Die Unterschrift von Hand als SVG-Wege, je Strich einer. Leer, wenn es keine gibt oder etwas anderes als Zahlen
 * im Feld darin steht (die Datenbank lässt nur solche hinein, die Anzeige verlässt sich trotzdem nicht darauf).
 */
export function zeichnungWege(zeichnung: unknown): string[] {
  const roh = (zeichnung as { striche?: unknown } | null | undefined)?.striche
  if (!Array.isArray(roh)) return []
  const wege: string[] = []
  for (const s of roh as unknown[]) {
    if (!Array.isArray(s) || s.length < 4 || s.length % 2 !== 0) return []
    const z = s as unknown[]
    if (!z.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= ZEICHNUNG_FELD.breite)) return []
    const p = z as number[]
    let d = `M${p[0] ?? 0} ${p[1] ?? 0}`
    for (let i = 2; i < p.length - 2; i += 2)
      d += ` Q${p[i] ?? 0} ${p[i + 1] ?? 0} ${((p[i] ?? 0) + (p[i + 2] ?? 0)) / 2} ${((p[i + 1] ?? 0) + (p[i + 3] ?? 0)) / 2}`
    wege.push(`${d} L${p[p.length - 2] ?? 0} ${p[p.length - 1] ?? 0}`)
  }
  return wege
}

/** Personen, die für diese Fassung zählen (ohne entfallene). */
export function unterzeichner(f: PortalFassung): FassungUnterschrift[] {
  return (f.portal_unterschriften ?? []).filter((u) => u.status !== 'entfallen')
}

/** Abgeschlossen: Alle, die müssen, haben unterzeichnet. Eine solche Fassung bleibt und lässt sich nicht zurückziehen. */
export function istAbgeschlossen(f: PortalFassung): boolean {
  const alle = unterzeichner(f)
  return alle.length > 0 && alle.every((u) => u.status === 'unterzeichnet')
}

/**
 * Abgeschlossen und mindestens eine Unterschrift kam aus dem Portal: dann gibt es den Vertrag mit den Unterschriften
 * im Unterschriftsfeld als eigenes PDF (auf Papier unterschriebene Verträge liegen als Papier vor).
 */
export function imPortalUnterschrieben(f: PortalFassung): boolean {
  return istAbgeschlossen(f) && unterzeichner(f).some((u) => u.weg !== 'papier')
}

/** Wo der Portal-Server den unterschriebenen Vertrag zu einer Fassung ablegt (Speicher «portal»). */
export const unterschriebenPfad = (mandant: string, fassungId: string) => `${mandant}/unterschrieben/${fassungId}.pdf`

/** Prüfsumme der Datei (SHA-256, hexadezimal): Sie belegt später, welche Fassung der Kunde gesehen hat. */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Ein PDF beginnt mit «%PDF»; alles andere weist die Freigabe ab, bevor etwas hochgeladen wird. */
export function istPdf(bytes: ArrayBuffer): boolean {
  const kopf = new Uint8Array(bytes.slice(0, 4))
  return kopf[0] === 0x25 && kopf[1] === 0x50 && kopf[2] === 0x44 && kopf[3] === 0x46
}

/**
 * Legt die Datei unveränderlich im Speicher «portal» ab (Ordner = Mandat) und gibt sie als neue Fassung frei.
 * Die bisher gültige Fassung zieht die Datenbank zurück. Fehler der Datenbank kommen als Code (`fassung.*`).
 */
export async function fassungFreigeben(
  art: FassungArt,
  bezugId: string,
  datei: Blob,
  mandant: string,
  unterzeichnerId?: string | null,
): Promise<{ id: string; fassung: number }> {
  const bytes = await datei.arrayBuffer()
  if (!istPdf(bytes)) throw new Error('fassung.kein_pdf')
  if (bytes.byteLength > FASSUNG_MAX_BYTES) throw new Error('fassung.zu_gross')
  const pfad = `${mandant}/${art}/${bezugId}/${crypto.randomUUID()}.pdf`
  const ablage = await db()
    .storage.from('portal')
    .upload(pfad, datei, { contentType: 'application/pdf', upsert: false })
  if (ablage.error) throw ablage.error
  const { data, error } = await db().rpc('portal_fassung_freigeben', {
    p_art: art,
    p_bezug: bezugId,
    p_pfad: pfad,
    p_sha256: await sha256Hex(bytes),
    p_bytes: bytes.byteLength,
    ...(unterzeichnerId ? { p_unterzeichner: unterzeichnerId } : {}),
  })
  if (error) throw error
  return data as { id: string; fassung: number }
}

/**
 * Schickt dem Kunden die kurze Hinweis-Mail «In Mein Halora liegt etwas für Sie bereit» (ohne Preis, mit dem Link
 * zur Anmeldung). Der Klick der Person ist die Freigabe dieser Mail; je Person und Fassung geht sie nur einmal raus.
 * `gesendet` = neu in den Ausgang gelegt, `schon` = diese Person hat den Hinweis zu dieser Fassung bereits.
 */
export async function fassungHinweis(fassungId: string): Promise<{ gesendet: number; schon: number }> {
  const { data, error } = await db().rpc('portal_fassung_hinweis', { p_fassung: fassungId })
  if (error) throw error
  return data as { gesendet: number; schon: number }
}

/** Person, die für uns einen Werkvertrag im Portal unterschreiben kann. `bereit` = hinterlegt und fürs Portal erlaubt. */
export interface FassungZeichner {
  id: string
  name: string
  ich: boolean
  hinterlegt: boolean
  bereit: boolean
}

/** Was der Dialog «Fürs Portal freigeben» über unsere Unterschrift wissen muss. */
export interface ZeichnerStand {
  /** Der Kunde kann im Portal unterschreiben: ohne unterschreibende Person lässt sich nicht freigeben. */
  noetig: boolean
  personen: FassungZeichner[]
  /** Darf die angemeldete Person Werkverträge fürs Portal freigeben? Fehlt bei einem älteren Stand der Datenbank. */
  darf?: boolean
  /** Wer freigeben darf (Namen), damit der Dialog sagen kann, an wen man sich wendet. */
  freigeber?: string[]
  /** Im Mandat geben nur die Zeichnenden frei: Alle anderen fragen die Freigabe am Vertrag an. */
  anfragen?: boolean
}

/** Braucht die Freigabe jemanden, der für uns unterschreibt, und wer kommt in Frage? (Nur beim Werkvertrag.) */
export async function ladeFassungZeichner(art: FassungArt, bezugId: string): Promise<ZeichnerStand> {
  const { data, error } = await db().rpc('portal_fassung_zeichner', { p_art: art, p_bezug: bezugId })
  if (error) throw error
  const d = data as unknown as Partial<ZeichnerStand> | null
  return {
    noetig: d?.noetig === true,
    personen: d?.personen ?? [],
    darf: d?.darf !== false,
    freigeber: d?.freigeber ?? [],
    anfragen: d?.anfragen === true,
  }
}

/**
 * Warum sich mit dieser Wahl noch nicht freigeben lässt (Schlüssel unter `portalWahl.vertrag.gruende`), sonst `null`.
 */
export function zeichnerGrund(
  stand: ZeichnerStand,
  id: string | null,
): { art: 'waehlen' | 'fehlt' | 'fehltIch' | 'nichtErlaubt' | 'nichtErlaubtIch'; name: string } | null {
  if (!stand.noetig) return null
  const u = stand.personen.find((x) => x.id === id)
  if (!u) return { art: 'waehlen', name: '' }
  if (!u.hinterlegt) return { art: u.ich ? 'fehltIch' : 'fehlt', name: u.name }
  if (!u.bereit) return { art: u.ich ? 'nichtErlaubtIch' : 'nichtErlaubt', name: u.name }
  return null
}

/** Kurzlebiger Link (eine Minute) auf die abgelegte Datei, zum Ansehen im CRM. */
export async function fassungAdresse(pfad: string): Promise<string> {
  const { data, error } = await db().storage.from('portal').createSignedUrl(pfad, 60)
  if (error) throw error
  return data.signedUrl
}

/** Zieht eine Fassung zurück; der Grund ist Pflicht und steht im Verlauf des Kunden. */
export async function fassungZurueckziehen(id: string, grund: string): Promise<void> {
  const { error } = await db().rpc('portal_fassung_zurueckziehen', { p_id: id, p_grund: grund })
  if (error) throw error
}

/** Person mit Portal-Zugang zu einem Gebäude des Kunden; sie kann einen Vertrag mitunterzeichnen. */
export interface UnterzeichnerKandidat {
  zugang_id: string
  name: string
  /** Der Code zum Unterschreiben kommt per SMS, und bei dieser Person ist keine Handynummer erfasst. */
  sms_fehlt: boolean
}

/**
 * Wer ausser den schon Eingetragenen mitunterzeichnen kann: alle mit Zugang zu einem Gebäude dieses Kunden, ohne
 * Gesperrte. Jede Person einmal, auch wenn sie an mehreren Gebäuden hängt.
 */
export async function ladeUnterzeichnerKandidaten(kontaktId: string): Promise<UnterzeichnerKandidat[]> {
  const { data, error } = await db().rpc('portal_personen', { p_kontakt: kontaktId })
  if (error) throw error
  const personen =
    (data as unknown as { zugang_id: string; name: string; status: string; sms_fehlt?: boolean }[] | null) ?? []
  const gesehen = new Set<string>()
  return personen
    .filter((p) => p.status !== 'gesperrt' && !gesehen.has(p.zugang_id) && gesehen.add(p.zugang_id))
    .map((p) => ({ zugang_id: p.zugang_id, name: p.name, sms_fehlt: p.sms_fehlt === true }))
}

/** Trägt eine weitere Person ein, die diese Fassung unterzeichnen muss (z. B. Ehepartner mit eigenem Zugang). */
export async function unterzeichnerSetzen(fassungId: string, zugangId: string): Promise<void> {
  const { error } = await db().rpc('portal_unterzeichner_setzen', { p_fassung: fassungId, p_zugang: zugangId })
  if (error) throw error
}

/** Nimmt eine Person wieder heraus, solange sie nicht unterzeichnet hat. */
export async function unterzeichnerEntfernen(id: string): Promise<void> {
  const { error } = await db().rpc('portal_unterzeichner_entfernen', { p_id: id })
  if (error) throw error
}
