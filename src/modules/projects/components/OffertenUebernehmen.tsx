import { CheckCheck, FileInput } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { Checkbox } from '@/components/ui/schalter'
import { formatChf, formatDatum } from '@/lib/format'
import { zweisprachig } from '@/services/fachfehler'
import { melde } from '@/services/meldungen'
import { useAktion } from '../hooks/useAktion'
import { useOffertenOhneAuftrag } from '../hooks/useProjekte'
import { auftraegeUebernehmen } from '../services/uebernahme'

/** Hinweis oben in der Bauplanung: wie viele angenommene Offerten noch keinen Auftrag haben. */
export function OffertenOhneAuftragHinweis() {
  const { t } = useTranslation()
  const liste = useOffertenOhneAuftrag()
  const [offen, setOffen] = useState(false)
  const anzahl = liste.data?.length ?? 0
  if (anzahl === 0) return null
  return (
    <>
      <div className="bg-warn-soft/40 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3">
        <p className="text-sm">{t('projekte.uebernahme.hinweis', { count: anzahl })}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setOffen(true)
          }}
        >
          <FileInput />
          {t('projekte.uebernahme.knopf')}
        </Button>
      </div>
      {offen && (
        <OffertenUebernehmen
          onSchliessen={() => {
            setOffen(false)
          }}
        />
      )}
    </>
  )
}

/**
 * Bestehende, angenommene Offerten als Aufträge übernehmen (Chris 08.12.2026: «offene und dann später
 * abgeschlossene»). Anhaken, dann «Als Auftrag übernehmen» (läuft noch, kommt in die Bauplanung und reserviert im
 * Lager) oder «Schon gebaut» (kommt als abgeschlossen). Ohne Zahlungsplan und Werkvertrag.
 */
export function OffertenUebernehmen({ onSchliessen }: { onSchliessen: () => void }) {
  const { t } = useTranslation()
  const liste = useOffertenOhneAuftrag()
  const aktion = useAktion()
  const [suche, setSuche] = useState('')
  const [gewaehlt, setGewaehlt] = useState<Set<string>>(new Set())
  const zeilen = useMemo(() => {
    const s = suche.trim().toLowerCase()
    return (liste.data ?? []).filter((o) => !s || [o.nummer, o.kunde, o.ort].join(' ').toLowerCase().includes(s))
  }, [liste.data, suche])
  const alle = zeilen.length > 0 && zeilen.every((o) => gewaehlt.has(o.id))
  const wechsle = (id: string) => {
    const neu = new Set(gewaehlt)
    if (neu.has(id)) neu.delete(id)
    else neu.add(id)
    setGewaehlt(neu)
  }
  const uebernehmen = async (fertig: boolean) => {
    const ids = [...gewaehlt]
    let n = 0
    const ok = await aktion.aus(async () => {
      n = await auftraegeUebernehmen(ids, fertig)
    })
    if (!ok) return
    setGewaehlt(new Set())
    // Die Meldung nennt die Zahl; die Liste lädt neu und die Aufträge stehen in der Bauplanung.
    melde('ok', zweisprachig(fertig ? 'projekte.uebernahme.fertigOk' : 'projekte.uebernahme.ok', { count: n }))
  }

  const fuss = (
    <>
      <Button
        variant="secondary"
        disabled={gewaehlt.size === 0}
        laedt={aktion.laeuft}
        onClick={() => void uebernehmen(true)}
      >
        <CheckCheck />
        {t('projekte.uebernahme.fertig')}
      </Button>
      <Button disabled={gewaehlt.size === 0} laedt={aktion.laeuft} onClick={() => void uebernehmen(false)}>
        <FileInput />
        {t('projekte.uebernahme.auftrag', { count: gewaehlt.size })}
      </Button>
    </>
  )

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        art="seite"
        breite="breit"
        titel={t('projekte.uebernahme.titel')}
        beschreibung={t('projekte.uebernahme.beschreibung')}
        fuss={fuss}
      >
        {liste.isPending ? (
          <Skelett className="h-60" />
        ) : (liste.data ?? []).length === 0 ? (
          <Leerzustand icon={FileInput} titel={t('projekte.uebernahme.leer')} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Suchfeld
                beschriftung={t('projekte.uebernahme.suchen')}
                placeholder={t('projekte.uebernahme.suchen')}
                value={suche}
                onChange={(e) => {
                  setSuche(e.target.value)
                }}
              />
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={alle}
                  onCheckedChange={(c) => {
                    setGewaehlt(c === true ? new Set([...gewaehlt, ...zeilen.map((o) => o.id)]) : new Set())
                  }}
                />
                {t('projekte.uebernahme.alle', { count: zeilen.length })}
              </label>
            </div>
            <ul className="flex flex-col divide-y rounded-md border">
              {zeilen.map((o) => (
                <li key={o.id}>
                  <label className="hover:bg-surface-2 flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                    <Checkbox
                      checked={gewaehlt.has(o.id)}
                      onCheckedChange={() => {
                        wechsle(o.id)
                      }}
                    />
                    <span className="zahlen w-16 shrink-0 font-mono text-xs">{o.nummer}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{o.kunde}</span>
                      {o.ort && <span className="text-muted-foreground"> · {o.ort}</span>}
                    </span>
                    <span className="text-muted-foreground zahlen hidden text-xs sm:inline">
                      {[o.kwp ? `${String(o.kwp)} kWp` : null, o.datum ? formatDatum(o.datum) : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <span className="zahlen w-24 shrink-0 text-right text-xs">
                      {o.betragRappen ? formatChf(o.betragRappen) : '–'}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogInhalt>
    </Dialog>
  )
}
