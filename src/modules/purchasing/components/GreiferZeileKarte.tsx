import { Check, Link2, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { formatMenge } from '../lib/anzeige'
import { artikelEturnityMerken, projektMaterialEntfernen } from '../services/lager'
import type { GreiferZeile } from '../types'
import { LagerArtikelSuche } from './LagerArtikelSuche'

/**
 * Eine Position des Greiferzettels: Platz gross links (dort greift man), Artikel mit Eturnity-Text, Menge, was im
 * Lager ist und was zu bestellen ist. Ist der Artikel nur ein Vorschlag oder fehlt, ordnet man ihn hier einmal zu;
 * danach findet der Zettel ihn bei jeder Offerte mit derselben Bezeichnung. Beim Auftrag (Materialliste) gibt es
 * kein Zuordnen; von Hand Dazugesetztes lässt sich dort wieder entfernen.
 */
export function GreiferZeileKarte({
  z,
  auftrag = false,
  onMelden,
}: {
  z: GreiferZeile
  auftrag?: boolean
  onMelden: () => void
}) {
  const { t } = useTranslation()
  const aktion = useAktion()
  const [zuordnen, setZuordnen] = useState(false)
  const merke = (artikelId: string) =>
    aktion.aus(() => artikelEturnityMerken(artikelId, z.bezeichnung), zweisprachig('greifer.gemerkt'))
  const wechsle = () => {
    setZuordnen(!zuordnen)
  }
  const imLager = z.frei + z.reserviert
  const bestellen = z.zu_bestellen > 0
  return (
    <li className="flex flex-col gap-2 py-2.5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'w-16 shrink-0 rounded-md border px-1.5 py-1 text-center font-mono text-sm font-bold',
            z.lagerplatz ? 'bg-warn-soft text-foreground' : 'text-muted-foreground',
          )}
        >
          {z.lagerplatz ?? '–'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium break-words">{z.artikel ?? z.bezeichnung}</p>
          <p className="text-muted-foreground text-xs break-words">
            {[z.artikelnummer, z.artikel && z.artikel !== z.bezeichnung ? `Eturnity: ${z.bezeichnung}` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {z.artikel_id && !z.sicher && <Badge ton="info">{t('greifer.vorschlag')}</Badge>}
            {!z.artikel_id && <Badge ton="neutral">{t('greifer.ohneArtikel')}</Badge>}
            {z.reserviert > 0 && (
              <Badge ton="ok">{t('greifer.reserviert', { menge: formatMenge(z.reserviert) })}</Badge>
            )}
            {z.entnommen > 0 && <Badge ton="ok">{t('greifer.entnommen', { menge: formatMenge(z.entnommen) })}</Badge>}
            {z.von_hand && <Badge ton="neutral">{t('greifer.vonHand')}</Badge>}
            {z.gemeldet && <Badge ton="warnung">{t('greifer.gemeldet')}</Badge>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end text-right">
          <span className="zahlen text-base font-semibold">
            {formatMenge(z.menge)} {z.einheit}
          </span>
          <span className="text-muted-foreground zahlen text-xs">
            {z.artikel_id ? t('greifer.imLager', { menge: formatMenge(imLager) }) : '–'}
          </span>
          <span className={cn('zahlen text-xs', bestellen ? 'text-warn font-semibold' : 'text-ok')}>
            {bestellen ? t('greifer.zuBestellen', { menge: formatMenge(z.zu_bestellen) }) : t('greifer.genug')}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pl-[4.75rem]">
        {z.artikel_id && !z.sicher && (
          <Button size="sm" variant="secondary" laedt={aktion.laeuft} onClick={() => void merke(z.artikel_id ?? '')}>
            <Check />
            {t('greifer.stimmt')}
          </Button>
        )}
        {!auftrag && (!z.sicher || !z.artikel_id) && (
          <Button size="sm" variant="ghost" onClick={wechsle}>
            <Link2 />
            {z.artikel_id ? t('greifer.anderer') : t('greifer.zuordnen')}
          </Button>
        )}
        {/* Bei sicheren Artikeln nur kleine Knöpfe, damit der Zettel ruhig bleibt. */}
        {!auftrag && z.artikel_id && z.sicher && (
          <Button
            size="icon"
            variant="ghost"
            title={t('greifer.anderer')}
            aria-label={t('greifer.anderer')}
            onClick={wechsle}
          >
            <Link2 />
          </Button>
        )}
        {z.artikel_id && (
          <Button
            size="icon"
            variant="ghost"
            title={t('lagerMeldung.knopf')}
            aria-label={t('lagerMeldung.knopf')}
            onClick={onMelden}
          >
            <TriangleAlert />
          </Button>
        )}
        {z.von_hand && z.material_id && (
          <Button
            size="icon"
            variant="ghost"
            title={t('greifer.entfernen')}
            aria-label={t('greifer.entfernen')}
            laedt={aktion.laeuft}
            onClick={() =>
              void aktion.aus(() => projektMaterialEntfernen(z.material_id ?? ''), zweisprachig('greifer.entfernt'))
            }
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {zuordnen && (
        <div className="pl-[4.75rem]">
          <LagerArtikelSuche
            id={`gz-${z.nr}`}
            start={z.bezeichnung.split(/\s+/).slice(0, 3).join(' ')}
            onWahl={(l) => {
              setZuordnen(false)
              void merke(l.artikel_id)
            }}
          />
        </div>
      )}
    </li>
  )
}
