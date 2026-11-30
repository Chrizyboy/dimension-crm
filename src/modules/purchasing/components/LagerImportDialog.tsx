import { FileSpreadsheet, Upload } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { leseCsv } from '@/lib/csv'
import { fachFehlerSchluessel } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { useAktion } from '../hooks/useAktion'
import { leseLagerdaten, type Blatt, type LagerDaten } from '../lib/lagerImport'
import { lagerImport } from '../services/lager'
import type { LagerImportErgebnis } from '../types'

/**
 * Lagertabelle ins Lager übernehmen: Excel mit dem Blatt Artikel (z. B. die Inventur-Zählliste), dazu Bewegungen, Reservierungen
 * (oder je Blatt eine CSV-Datei). Zuerst ein Probelauf mit Zahlen und Problemzeilen, dann «Übernehmen».
 */
export function LagerImportDialog({
  lagerortId,
  lagerort,
  onSchliessen,
}: {
  lagerortId: string
  lagerort: string
  onSchliessen: () => void
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const [dateien, setDateien] = useState<string[]>([])
  const [daten, setDaten] = useState<LagerDaten | null>(null)
  const [probe, setProbe] = useState<LagerImportErgebnis | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)
  const [liest, setLiest] = useState(false)

  async function lies(liste: FileList | null) {
    const files = Array.from(liste ?? [])
    if (files.length === 0) return
    setFehler(null)
    setProbe(null)
    setLiest(true)
    try {
      const blaetter: { name: string; daten: Blatt }[] = []
      for (const f of files) {
        if (/\.(csv|txt)$/i.test(f.name)) blaetter.push({ name: f.name, daten: leseCsv(await f.text()) })
        else {
          const { default: leseExcel } = await import('read-excel-file/browser')
          const b = (await leseExcel(f)) as unknown as { sheet: string; data: Blatt }[]
          blaetter.push(...b.map((x) => ({ name: x.sheet, daten: x.data })))
        }
      }
      const d = leseLagerdaten(blaetter)
      setDateien(files.map((f) => f.name))
      if (d.artikel.length + d.bewegungen.length + d.reservierungen.length === 0) {
        setFehler(t('einkauf.import.leer'))
        return
      }
      setDaten(d)
      setProbe(await lagerImport(lagerortId, d, true))
    } catch (e) {
      const s = fachFehlerSchluessel(e)
      if (!s) meldeFehler(e, 'einkauf.import')
      setFehler(t(s ?? 'einkauf.import.unlesbar'))
    } finally {
      setLiest(false)
    }
  }

  async function uebernehmen() {
    if (!daten) return
    const ok = await aus(() => lagerImport(lagerortId, daten, false), {
      de: 'Lagertabelle übernommen',
      fr: 'Tableau du stock repris',
    })
    if (ok) onSchliessen()
  }

  const zahlen = probe
    ? [
        ['artikel', probe.artikel_neu, probe.artikel_vorhanden],
        ['inventur', probe.inventur, null],
        ['bewegungen', probe.bewegungen, probe.bewegungen_doppelt],
        ['reserviert', probe.reserviert, null],
        ['geliefert', probe.geliefert, null],
      ].filter(([art, n, m]) => art === 'artikel' || Number(n) > 0 || Number(m) > 0)
    : []
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={t('einkauf.import.titel', { lager: lagerort })}
        beschreibung={t('einkauf.import.text')}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button disabled={!probe} laedt={laeuft} onClick={() => void uebernehmen()}>
              <Upload />
              {t('einkauf.import.uebernehmen')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="hover:bg-muted/60 focus-within:ring-ring flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center focus-within:ring-2">
            <FileSpreadsheet className="text-muted-foreground size-6" aria-hidden="true" />
            <span className="text-sm font-medium">
              {liest ? t('einkauf.import.liest') : dateien.length ? dateien.join(', ') : t('einkauf.import.waehlen')}
            </span>
            <span className="text-muted-foreground text-xs">{t('einkauf.import.formate')}</span>
            <input
              type="file"
              multiple
              accept=".xlsx,.xlsm,.csv,.txt"
              className="sr-only"
              onChange={(e) => void lies(e.target.files)}
            />
          </label>
          {probe && (
            <div role="status" className="bg-muted flex flex-col gap-1 rounded-md p-3 text-sm">
              <p className="font-medium">{t('einkauf.import.probe')}</p>
              <ul className="flex flex-col gap-0.5">
                {zahlen.map(([art, n, m]) => (
                  <li key={String(art)}>{t(`einkauf.import.z.${String(art)}`, { n, m: m ?? 0 })}</li>
                ))}
              </ul>
            </div>
          )}
          {probe && probe.probleme.length > 0 && (
            <div className="flex flex-col gap-1 text-sm">
              <p className="text-warn font-medium">{t('einkauf.import.probleme', { count: probe.probleme.length })}</p>
              <ul className="text-muted-foreground flex max-h-40 flex-col gap-0.5 overflow-y-auto text-xs">
                {probe.probleme.map((p) => (
                  <li key={`${p.blatt}-${String(p.zeile)}-${p.text}`}>
                    {t(`einkauf.import.blatt.${p.blatt}`)} {t('einkauf.import.zeile', { n: p.zeile })}:{' '}
                    {t(`einkauf.import.problem.${p.text}`, { wert: p.wert ?? '' })}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {fehler && (
            <p role="alert" className="text-bad text-sm">
              {fehler}
            </p>
          )}
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
