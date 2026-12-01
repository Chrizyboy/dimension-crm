// Datensicherung (Phase 16, wie V233 «Backup»): alle Fachtabellen als eine JSON-Datei (gzip) im privaten Speicher
// «sicherungen», Kopie in SharePoint («Direction Interne/CRM Backups», Dateiname wie V233), aufräumen nach 14 bzw.
// 90 Tagen und wiederherstellen. Die Regeln (welche Tabellen, was nie zurückgesetzt wird) stehen in der Datenbank.

import { msEinstellungen } from './abgleich.ts'
import { dienst } from './datenbank.ts'
import { DienstFehler, type Bytes } from './http.ts'
import { hochladen, laufwerkId, sichererName } from './sharepoint.ts'
import { eingerichtet } from './umgebung.ts'

/** Kennung der Datei, damit beim Wiederherstellen nie eine fremde Datei eingespielt wird. */
export const FORMAT = 'dimension-crm-sicherung'

/** Inhalt einer Sicherungsdatei. */
export interface SicherungsInhalt {
  format: typeof FORMAT
  version: 1
  slot: string
  art: string
  erstellt_am: string
  von: string
  tabellen: Record<string, unknown[]>
}

/** Text mit gzip packen (CompressionStream gibt es in Deno und Node). */
export async function packen(text: string): Promise<Bytes> {
  const strom = new Response(text).body!.pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(strom).arrayBuffer())
}

/** gzip wieder auspacken. */
export async function entpacken(bytes: Bytes): Promise<string> {
  const strom = new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip'))
  return new Response(strom).text()
}

/** Termin für manuelle Sicherungen: «manuell-2026-10-26T10-15-03». */
export function zeitSlot(art: string, jetzt = new Date()): string {
  return `${art}-${jetzt.toISOString().slice(0, 19).replace(/:/g, '-')}`
}

/** Dateiname wie in V233 (spFileName): «CRM-Backup_2026-10-26-12.json.gz». */
export function dateiname(slot: string): string {
  return `CRM-Backup_${slot.replace(/[^A-Za-z0-9_-]/g, '-')}.json.gz`
}

/** Zeilen in Stücke teilen, damit keine einzelne Anfrage zu gross wird. */
export function stuecke<T>(zeilen: T[], groesse = 2000): T[][] {
  const teile: T[][] = []
  for (let i = 0; i < zeilen.length; i += groesse) teile.push(zeilen.slice(i, i + groesse))
  return teile.length ? teile : [[]]
}

/** Prüft, ob eine Datei eine Sicherung dieses CRM ist. */
export function istSicherung(x: unknown): x is SicherungsInhalt {
  const s = x as Partial<SicherungsInhalt> | null
  return Boolean(s && s.format === FORMAT && s.version === 1 && s.tabellen && typeof s.tabellen === 'object')
}

/** Zeilen je Teil beim Lesen; wird ein Teil zu langsam, halbiert die Sicherung ihn bis auf eine Zeile. */
export const TEIL_ZEILEN = 500

/** Zeitlimit der Schnittstelle (statement_timeout) erkennen, damit nur dann kleiner gelesen wird. */
export function istZeitlimit(f: unknown): boolean {
  const text = f instanceof DienstFehler ? `${f.code} ${f.message}` : f instanceof Error ? f.message : String(f)
  return /statement timeout|57014|zeitlimit|timeout/i.test(text)
}

/** Ein Teil einer Tabelle aus sicherung_teil: Anzahl Zeilen und die Zeilen als JSON-Text, mit Komma getrennt. */
export interface Teil {
  anzahl: number
  json: string
}

/** Antwort von sicherung_teil («Anzahl\nZeile,Zeile») zerlegen, ohne die Zeilen selbst zu lesen. */
export function teilLesen(text: string): Teil {
  const umbruch = text.indexOf('\n')
  return { anzahl: Number(text.slice(0, umbruch)), json: text.slice(umbruch + 1) }
}

/**
 * Liest eine Tabelle in Teilen (nach Primärschlüssel). Läuft ein Teil ins Zeitlimit, wird er halbiert und erneut
 * gelesen; erst wenn schon eine einzelne Zeile zu lange braucht, gibt die Sicherung auf.
 * @param lese für Tests ersetzbar; Standard ist die Datenbank-Funktion sicherung_teil
 */
export async function* tabelleInTeilen(
  tabelle: string,
  lese: (ab: number, anzahl: number) => Promise<string> = (ab, anzahl) =>
    dienst.rpc<string>('sicherung_teil', { p_tabelle: tabelle, p_ab: ab, p_anzahl: anzahl }, 30_000),
  groesse = TEIL_ZEILEN,
): AsyncGenerator<Teil> {
  let ab = 0
  for (;;) {
    let teil: Teil
    try {
      teil = teilLesen(await lese(ab, groesse))
    } catch (f) {
      if (groesse > 1 && istZeitlimit(f)) {
        groesse = Math.max(1, Math.floor(groesse / 2))
        continue
      }
      throw f
    }
    if (teil.anzahl) yield teil
    if (teil.anzahl < groesse) return
    ab += teil.anzahl
  }
}

/** Schreibt Text laufend in eine gzip-Datei (CompressionStream), ohne alles im Speicher zu sammeln. */
export class GzipSchreiber {
  private strom = new CompressionStream('gzip')
  private schreiber = this.strom.writable.getWriter()
  private ergebnis = new Response(this.strom.readable).arrayBuffer()
  private kodierer = new TextEncoder()
  private puffer = ''

  /** Text anhängen (gesammelt in Stücken von 64 KB, damit gzip gut packt). */
  async schreibe(text: string): Promise<void> {
    this.puffer += text
    if (this.puffer.length >= 65_536) await this.leeren()
  }

  private async leeren(): Promise<void> {
    if (!this.puffer) return
    const stueck = this.kodierer.encode(this.puffer)
    this.puffer = ''
    await this.schreiber.write(stueck)
  }

  /** Letzten Text anhängen, abschliessen und die gepackte Datei zurückgeben. */
  async schliesse(text = ''): Promise<Bytes> {
    this.puffer += text
    await this.leeren()
    await this.schreiber.close()
    return new Uint8Array(await this.ergebnis)
  }
}

interface Einstellung {
  sharepoint_ordner?: string
}

/** Kopie in SharePoint mit der ersten verbundenen Person; Fehler halten die Sicherung nicht auf. */
async function nachSharepoint(id: string, slot: string, bytes: Bytes): Promise<void> {
  if (!eingerichtet().microsoft) return
  try {
    const [p] = await dienst.rpc<{ person_id: string }[]>('ms_verbundene', {})
    if (!p) {
      await dienst.rpc('sicherung_sharepoint', { p_id: id, p_stand: { ok: false, fehler: 'keine_verbindung' } })
      return
    }
    const [e] = await dienst.lies<{ wert: Einstellung }[]>('einstellungen?schluessel=eq.sicherung&select=wert')
    const ordner = (e?.wert.sharepoint_ordner ?? 'Direction Interne/CRM Backups').split('/').map(sichererName).join('/')
    const s = await msEinstellungen()
    const r = await hochladen(p.person_id, await laufwerkId(p.person_id, s), `${ordner}/${dateiname(slot)}`, bytes)
    await dienst.rpc('sicherung_sharepoint', { p_id: id, p_stand: { ok: true, url: r.url } })
  } catch (f) {
    const fehler = f instanceof DienstFehler ? f.code : 'fehler'
    await dienst.rpc('sicherung_sharepoint', { p_id: id, p_stand: { ok: false, fehler } }).catch(() => undefined)
  }
}

/**
 * Sicherung erstellen. Gibt null zurück, wenn derselbe Termin schon läuft (Sperre in der Datenbank).
 * @param slot nur für automatische Sicherungen (aus sicherung_faellig); sonst mit Zeitstempel
 */
export async function sicherungErstellen(
  art: 'automatisch' | 'manuell' | 'vor_wiederherstellung',
  person: { id: string; name: string } | null,
  slot = zeitSlot(art),
): Promise<{ id: string; slot: string; zeilen: number; bytes: number } | null> {
  const id = await dienst.rpc<string | null>('sicherung_beginnen', {
    p_slot: slot,
    p_art: art,
    p_person: person?.id ?? null,
  })
  if (!id) return null
  try {
    const liste = await dienst.rpc<{ tabelle: string }[]>('sicherung_tabellen', {})
    const anzahl: Record<string, number> = {}
    const datei = new GzipSchreiber()
    const kopf = {
      format: FORMAT,
      version: 1,
      slot,
      art,
      erstellt_am: new Date().toISOString(),
      von: person?.name ?? 'Zeitplan',
    }
    // Gleicher Aufbau wie SicherungsInhalt, aber Zeile für Zeile geschrieben: So liegt nie die ganze Datenbank im
    // Speicher der Edge Function, und jede Abfrage bleibt unter dem Zeitlimit der Schnittstelle.
    await datei.schreibe(JSON.stringify(kopf).slice(0, -1) + ',"tabellen":{')
    for (const [i, { tabelle }] of liste.entries()) {
      await datei.schreibe(`${i ? ',' : ''}${JSON.stringify(tabelle)}:[`)
      let n = 0
      for await (const teil of tabelleInTeilen(tabelle)) {
        await datei.schreibe(`${n ? ',' : ''}${teil.json}`)
        n += teil.anzahl
      }
      await datei.schreibe(']')
      anzahl[tabelle] = n
    }
    const bytes = await datei.schliesse('}}')
    const pfad = dateiname(slot)
    await dienst.hochladen('sicherungen', pfad, bytes, 'application/gzip', true)
    await dienst.rpc('sicherung_abschliessen', {
      p_id: id,
      p_ok: true,
      p_anzahl: anzahl,
      p_bytes: bytes.length,
      p_pfad: pfad,
    })
    await nachSharepoint(id, slot, bytes)
    return { id, slot, zeilen: Object.values(anzahl).reduce((a, b) => a + b, 0), bytes: bytes.length }
  } catch (f) {
    const fehler = f instanceof DienstFehler ? f.code : f instanceof Error ? f.message.split(':')[0]! : 'fehler'
    await dienst.rpc('sicherung_abschliessen', { p_id: id, p_ok: false, p_fehler: fehler })
    throw f
  }
}

/** Abgelaufene Sicherungen aus dem Speicher nehmen; gibt die Anzahl zurück. */
export async function sicherungenAufraeumen(): Promise<number> {
  const weg = await dienst.rpc<{ id: string; pfad: string | null }[]>('sicherung_aufraeumen', {})
  await dienst.entfernen(
    'sicherungen',
    weg.flatMap((w) => (w.pfad ? [w.pfad] : [])),
  )
  return weg.length
}

/** Ergebnis je Tabelle: zurückgesetzt und in den Papierkorb gelegt. */
export type Wiederherstellung = Record<string, { zurueck: number; papierkorb: number }>

/**
 * Sicherung wiederherstellen (nur Administration, über die Edge Function «sicherung»). Vorher wird der jetzige
 * Stand gesichert (wie V233), dann spielt die Datenbank alles in einer Transaktion ein.
 */
export async function sicherungEinspielen(
  id: string,
  person: { id: string; name: string },
): Promise<Wiederherstellung> {
  const [s] = await dienst.lies<{ status: string; pfad: string | null }[]>(`sicherungen?id=eq.${id}&select=status,pfad`)
  if (!s || s.status !== 'ok' || !s.pfad) throw new DienstFehler('sicherung_fehlt', 404, 'Sicherung')
  const inhalt: unknown = JSON.parse(await entpacken(await dienst.datei('sicherungen', s.pfad)))
  if (!istSicherung(inhalt)) throw new DienstFehler('sicherung_format', 400, 'Sicherung')

  if (!(await sicherungErstellen('vor_wiederherstellung', person))) {
    throw new DienstFehler('sicherung_laeuft', 409, 'Sicherung')
  }
  const lauf = crypto.randomUUID()
  for (const [tabelle, zeilen] of Object.entries(inhalt.tabellen)) {
    let teil = 0
    for (const stueck of stuecke(zeilen)) {
      await dienst.rpc('sicherung_puffern', { p_lauf: lauf, p_tabelle: tabelle, p_teil: teil++, p_zeilen: stueck })
    }
  }
  const ergebnis = await dienst.rpc<Wiederherstellung>('sicherung_einspielen', { p_lauf: lauf }, 120_000)
  await dienst.rpc('sicherung_wiederhergestellt', { p_id: id, p_person: person.id, p_anzahl: ergebnis })
  return ergebnis
}
