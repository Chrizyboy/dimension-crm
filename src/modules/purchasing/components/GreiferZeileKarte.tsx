import { Check, Link2, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const status = bestellen
    ? t('greifer.zuBestellen', { menge: formatMenge(z.zu_bestellen) })
    : z.artikel_id
      ? t('greifer.genug')
      : '–'
  // Kleine Zusätze als ruhiger Text statt bunter Abzeichen (Chris 08.12.2026: «beruhige das Ganze»).
  const zusatz = [
    z.artikelnummer,
    z.reserviert > 0 ? t('greifer.reserviert', { menge: formatMenge(z.reserviert) }) : null,
    z.entnommen > 0 ? t('greifer.entnommen', { menge: formatMenge(z.entnommen) }) : null,
    z.von_hand ? t('greifer.vonHand') : null,
  ].filter(Boolean)
  const offen = !auftrag && (!z.artikel_id || !z.sicher)
  return (
    <li className="group flex flex-col gap-1.5 py-2">
      <div className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-x-3 sm:grid-cols-[4rem_minmax(0,1fr)_6rem_7.5rem_auto]">
        <span
          className={cn(
            'rounded border px-1 py-0.5 text-center font-mono text-xs font-semibold',
            z.lagerplatz ? 'bg-surface-2' : 'text-muted-foreground border-dashed',
          )}
        >
          {z.lagerplatz ?? '–'}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{z.artikel ?? z.bezeichnung}</p>
          {zusatz.length > 0 && <p className="text-muted-foreground text-xs break-words">{zusatz.join(' · ')}</p>}
          {offen && (
            <p className="text-muted-foreground text-xs break-words">
              <span className={cn('font-medium', z.artikel_id ? 'text-info' : '')}>
                {z.artikel_id ? t('greifer.vorschlag') : t('greifer.ohneArtikel')}
              </span>
              {z.artikel ? ` · Eturnity: ${z.bezeichnung}` : ''}
            </p>
          )}
          {z.gemeldet && <p className="text-warn text-xs">{t('greifer.gemeldet')}</p>}
        </div>
        <span className="zahlen text-right text-sm font-semibold whitespace-nowrap">
          {formatMenge(z.menge)} {z.einheit}
          <span className="text-muted-foreground block text-xs font-normal sm:hidden">{status}</span>
        </span>
        <span className="hidden flex-col items-end text-right text-xs sm:flex">
          <span className={cn('zahlen', bestellen ? 'text-warn font-semibold' : 'text-muted-foreground')}>
            {status}
          </span>
          {z.artikel_id && (
            <span className="text-muted-foreground zahlen">
              {t('greifer.imLager', { menge: formatMenge(imLager) })}
            </span>
          )}
        </span>
        {/* Seltene Knöpfe erscheinen am PC erst beim Darüberfahren, damit der Zettel ruhig bleibt. */}
        <div className="col-span-2 col-start-2 flex items-center gap-0.5 sm:col-auto sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {!auftrag && (!z.artikel_id || z.sicher) && (
            <Button
              size="icon"
              variant="ghost"
              title={z.artikel_id ? t('greifer.anderer') : t('greifer.zuordnen')}
              aria-label={z.artikel_id ? t('greifer.anderer') : t('greifer.zuordnen')}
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
      </div>
      {/* Nur ein Vorschlag braucht eine Antwort; ohne Artikel (Module, Wechselrichter) zuordnen über das Symbol. */}
      {offen && z.artikel_id && (
        <div className="flex flex-wrap items-center gap-1.5 pl-[4.75rem]">
          <Button size="sm" variant="secondary" laedt={aktion.laeuft} onClick={() => void merke(z.artikel_id ?? '')}>
            <Check />
            {t('greifer.stimmt')}
          </Button>
          <Button size="sm" variant="ghost" onClick={wechsle}>
            <Link2 />
            {t('greifer.anderer')}
          </Button>
        </div>
      )}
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
