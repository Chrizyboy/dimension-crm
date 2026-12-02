// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  GzipSchreiber,
  dateiname,
  entpacken,
  istSicherung,
  istZeitlimit,
  packen,
  stuecke,
  tabelleInTeilen,
  teilLesen,
  zeitSlot,
} from './sicherung.ts'

describe('Datensicherung', () => {
  it('packt und entpackt verlustfrei (auch Umlaute)', async () => {
    const text = JSON.stringify({ name: 'Zürich – Müller', zahl: 12_500_00 })
    const gz = await packen(text)
    expect(gz[0]).toBe(0x1f) // gzip-Kennung
    expect(await entpacken(gz)).toBe(text)
  })
  it('benennt Dateien wie V233', () => {
    expect(dateiname('2026-10-26-12')).toBe('CRM-Backup_2026-10-26-12.json.gz')
    expect(dateiname('manuell-2026-10-26T10:15')).toBe('CRM-Backup_manuell-2026-10-26T10-15.json.gz')
  })
  it('macht aus der Zeit einen eindeutigen Termin', () => {
    expect(zeitSlot('manuell', new Date('2026-10-26T10:15:03.120Z'))).toBe('manuell-2026-10-26T10-15-03')
  })
  it('teilt grosse Tabellen in Stücke, leere bleiben ein Stück', () => {
    expect(stuecke([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(stuecke([], 2)).toEqual([[]])
  })
  it('erkennt nur eigene Sicherungsdateien', () => {
    expect(istSicherung({ format: 'dimension-crm-sicherung', version: 1, tabellen: {} })).toBe(true)
    expect(istSicherung({ format: 'ds-crm-backup', version: 1, collections: {} })).toBe(false)
    expect(istSicherung(null)).toBe(false)
  })
  it('schreibt die Datei laufend und packt sie richtig', async () => {
    const datei = new GzipSchreiber()
    await datei.schreibe('{"tabellen":{"a":[')
    for (let i = 0; i < 5000; i++) await datei.schreibe(`${i ? ',' : ''}{"name":"Zürich ${i}"}`)
    const json = JSON.parse(await entpacken(await datei.schliesse(']}}'))) as { tabellen: { a: { name: string }[] } }
    expect(json.tabellen.a).toHaveLength(5000)
    expect(json.tabellen.a[4999]?.name).toBe('Zürich 4999')
  })
  it('liest Tabellen in Teilen und halbiert einen Teil, der ins Zeitlimit läuft', async () => {
    const zeilen = Array.from({ length: 23 }, (_, i) => i)
    const aufrufe: [number, number][] = []
    const lese = async (ab: number, anzahl: number) => {
      aufrufe.push([ab, anzahl])
      if (anzahl > 4) throw new Error('canceling statement due to statement timeout')
      const teil = zeilen.slice(ab, ab + anzahl)
      return `${teil.length}\n${teil.join(',')}`
    }
    const gelesen: string[] = []
    for await (const teil of tabelleInTeilen('x', lese, 10)) gelesen.push(teil.json)
    expect(JSON.parse(`[${gelesen.join(',')}]`)).toEqual(zeilen)
    expect(aufrufe.slice(0, 3)).toEqual([
      [0, 10],
      [0, 5],
      [0, 2],
    ])
  })
  it('liest eine leere Tabelle als leeren Teil', async () => {
    const teile = []
    for await (const teil of tabelleInTeilen('x', async () => '0\n', 10)) teile.push(teil)
    expect(teile).toEqual([])
    expect(teilLesen('2\n{"a": 1},{"a": 2}')).toEqual({ anzahl: 2, json: '{"a": 1},{"a": 2}' })
  })
  it('gibt bei anderen Fehlern sofort auf', async () => {
    const lese = async () => {
      throw new Error('permission denied')
    }
    await expect(tabelleInTeilen('x', lese, 10).next()).rejects.toThrow('permission denied')
    expect(istZeitlimit(new Error('canceling statement due to statement timeout'))).toBe(true)
    expect(istZeitlimit(new Error('permission denied'))).toBe(false)
  })
})
