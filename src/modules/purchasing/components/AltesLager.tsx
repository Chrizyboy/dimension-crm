import { Archive, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAltbestand } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import type { Altbestand } from '../types'
import { AltlagerDialog } from './AltlagerDialog'

/**
 * Gezählte Liste im alten Lager (Chris 02.12.2026): sichtbar im CRM, aber nicht im neuen Lager gebucht. Nach Typ
 * gruppiert; Zeilen ändern oder neu Gezähltes ergänzen. Ins neue Lager kommt ein Artikel erst mit «Lager buchen».
 */
export function AltesLager() {
  const { t } = useTranslation()
  const liste = useAltbestand()
  const [suche, setSuche] = useState('')
  const [offen, setOffen] = useState<Altbestand | 'neu' | null>(null)

  const gruppen = useMemo(() => {
    const s = suche.trim().toLowerCase()
    const nach = new Map<string, Altbestand[]>()
    for (const z of liste.data ?? []) {
      const text = [z.bezeichnung, z.nummer, z.typ, z.hersteller, z.zustand].join(' ').toLowerCase()
      if (s && !text.includes(s)) continue
      const typ = z.typ ?? ''
      nach.set(typ, [...(nach.get(typ) ?? []), z])
    }
    // Ohne Typ zuletzt
    return [...nach.entries()].sort(([a], [b]) => Number(!a) - Number(!b) || a.localeCompare(b, 'de'))
  }, [liste.data, suche])

  if (liste.error) return <Fehlerzustand details={String(liste.error)} onNochmal={() => void liste.refetch()} />

  const neu = (
    <Button
      variant="secondary"
      onClick={() => {
        setOffen('neu')
      }}
    >
      <Plus />
      {t('altesLager.neu')}
    </Button>
  )

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">{t('altesLager.hinweis')}</p>
      {!liste.isPending && liste.data.length === 0 ? (
        <Leerzustand icon={Archive} titel={t('altesLager.leer')} text={t('altesLager.leerText')} aktion={neu} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <Suchfeld
                beschriftung={t('altesLager.suche')}
                value={suche}
                onChange={(e) => {
                  setSuche(e.target.value)
                }}
              />
            </div>
            {neu}
          </div>
          {liste.isPending ? (
            <p className="text-muted-foreground text-sm">{t('lagerSeite.laedt')}</p>
          ) : gruppen.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('lagerSeite.keinTreffer')}</p>
          ) : (
            gruppen.map(([typ, zeilen]) => (
              <section key={typ || '-'} className="flex flex-col gap-1.5">
                <h2 className="font-display flex items-baseline gap-2 text-base font-semibold">
                  {typ || t('altesLager.ohneTyp')}
                  <span className="text-muted-foreground zahlen text-sm font-normal">{zeilen.length}</span>
                </h2>
                <ul className="bg-surface divide-y rounded-xl border">
                  {zeilen.map((z) => (
                    <li key={z.id}>
                      <button
                        type="button"
                        className="hover:bg-surface-2 grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-2.5 text-left"
                        onClick={() => {
                          setOffen(z)
                        }}
                      >
                        <span className="min-w-0">
                          <span className="line-clamp-2 font-medium">{z.bezeichnung}</span>
                          <span className="text-muted-foreground block text-xs">
                            {[z.hersteller, z.nummer].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {z.zustand && <span className="text-muted-foreground text-sm">{z.zustand}</span>}
                          {z.verkauf && <Badge ton="info">{t('altesLager.verkauf')}</Badge>}
                        </span>
                        <span className="zahlen w-20 text-right font-semibold">
                          {z.menge === null ? '?' : formatMenge(z.menge)}{' '}
                          <span className="text-muted-foreground text-sm font-normal">{t('altesLager.stk')}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </>
      )}
      {offen && (
        <AltlagerDialog
          zeile={offen === 'neu' ? null : offen}
          onSchliessen={() => {
            setOffen(null)
          }}
        />
      )}
    </div>
  )
}
