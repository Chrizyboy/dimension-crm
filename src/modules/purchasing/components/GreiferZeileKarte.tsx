import { Check, ClipboardCheck, Link2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { zweisprachig } from '@/services/fachfehler'
import { useAktion } from '../hooks/useAktion'
import { formatMenge } from '../lib/anzeige'
import { greifMenge } from '../lib/greifer'
import { bestelllisteSetzen } from '../services/bestellliste'
import { artikelEturnityMerken, projektMaterialEntfernen } from '../services/lager'
import type { GreiferZeile } from '../types'
import { BestandPruefen } from './BestandPruefen'
import { LagerArtikelSuche } from './LagerArtikelSuche'

/** Gleiche Spalten für Kopf und Zeilen, damit alles bündig steht (Chris 08.12.2026: «achte auf Alignments»). */
export const GREIFER_SPALTEN =
  'grid grid-cols-[4.5rem_minmax(0,1fr)_5rem] items-start gap-x-3 sm:grid-cols-[6.5rem_minmax(0,1fr)_5rem_8.5rem_4.5rem]'

/**
 * Eine Position des Greiferzettels, getrennt nach «Aus dem Lager» (Platz, Menge zum Greifen, Bestand) und
 * «Zu bestellen» (Menge, Stand auf der Bestellliste, Häkchen «Eingetroffen»), Chris 08.12.2026. Ist der Artikel nur ein
 * Vorschlag, ordnet man ihn hier einmal zu. Bei 10 oder weniger im Lager steht «Bestand prüfen» gleich offen.
 */
export function GreiferZeileKarte({
  z,
  art,
  auftrag = false,
}: {
  z: GreiferZeile
  art: 'greifen' | 'bestellen'
  auftrag?: boolean
}) {
  const { t } = useTranslation()
  const aktion = useAktion()
  const [zuordnen, setZuordnen] = useState(false)
  const [pruefen, setPruefen] = useState(false)
  const merke = (artikelId: string) =>
    aktion.aus(() => artikelEturnityMerken(artikelId, z.bezeichnung), zweisprachig('greifer.gemerkt'))
  const wechsle = () => {
    setZuordnen(!zuordnen)
  }
  const imLager = z.frei + z.reserviert
  const greifen = greifMenge(z)
  const b = z.bestellung ?? null
  const offen = !auftrag && (!z.artikel_id || !z.sicher)
  const zusatz = [
    z.artikelnummer,
    z.reserviert > 0 ? t('greifer.reserviert', { menge: formatMenge(z.reserviert) }) : null,
    z.entnommen > 0 ? t('greifer.entnommen', { menge: formatMenge(z.entnommen) }) : null,
    z.von_hand ? t('greifer.vonHand') : null,
  ].filter(Boolean)

  const stand = b?.eingetroffen_am
    ? t('greifer.eingetroffenAm', { datum: formatDatum(b.eingetroffen_am) })
    : b?.bestellt_am
      ? t('greifer.bestelltAm', { datum: formatDatum(b.bestellt_am) })
      : b
        ? t('greifer.aufListe')
        : t('greifer.nichtAufListe')

  return (
    <li className="group flex flex-col gap-1.5 py-2">
      <div className={GREIFER_SPALTEN}>
        {art === 'greifen' ? (
          <span className="bg-surface-2 w-[4.5rem] rounded border px-1 py-0.5 text-center font-mono text-xs font-semibold">
            {z.lagerplatz ?? '–'}
          </span>
        ) : (
          <label className="flex items-center justify-center pt-0.5" title={t('greifer.eingetroffen')}>
            <input
              type="checkbox"
              className="accent-primary size-4"
              aria-label={t('greifer.eingetroffenFuer', { artikel: z.artikel ?? z.bezeichnung })}
              checked={!!b?.eingetroffen_am}
              disabled={!b || aktion.laeuft}
              onChange={(e) =>
                void aktion.aus(() => bestelllisteSetzen(b?.id ?? '', { eingetroffen: e.target.checked }))
              }
            />
          </label>
        )}
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-medium break-words" title={z.artikel ?? z.bezeichnung}>
            {z.artikel ?? z.bezeichnung}
          </p>
          {zusatz.length > 0 && <p className="text-muted-foreground text-xs break-words">{zusatz.join(' · ')}</p>}
          {offen && (
            <p className="text-muted-foreground text-xs break-words">
              <span className={cn('font-medium', z.artikel_id && 'text-info')}>
                {z.artikel_id ? t('greifer.vorschlag') : t('greifer.ohneArtikel')}
              </span>
              {z.artikel ? ` · Eturnity: ${z.bezeichnung}` : ''}
            </p>
          )}
        </div>
        <span className="zahlen text-right text-sm font-semibold whitespace-nowrap">
          {formatMenge(art === 'greifen' ? greifen : z.zu_bestellen)} {z.einheit}
          {art === 'greifen' && greifen < z.menge - z.entnommen && (
            <span className="text-muted-foreground block text-xs font-normal">
              {t('greifer.von', { menge: formatMenge(z.menge) })}
            </span>
          )}
        </span>
        <span
          className={cn(
            'col-span-2 col-start-2 text-xs sm:col-span-1 sm:col-start-auto sm:text-right',
            art === 'bestellen' && b?.eingetroffen_am ? 'text-ok' : 'text-muted-foreground',
          )}
        >
          {art === 'greifen' ? t('greifer.imLager', { menge: formatMenge(imLager) }) : stand}
        </span>
        {/* Seltene Knöpfe erscheinen am PC erst beim Darüberfahren, damit der Zettel ruhig bleibt. */}
        <div className="col-span-2 col-start-2 flex items-center justify-end gap-0.5 sm:col-span-1 sm:col-start-auto sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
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
          {art === 'greifen' && z.artikel_id && !z.pruefen && (
            <Button
              size="icon"
              variant="ghost"
              title={t('lagerPruefen.knopf')}
              aria-label={t('lagerPruefen.knopf')}
              onClick={() => {
                setPruefen(!pruefen)
              }}
            >
              <ClipboardCheck />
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
      {art === 'greifen' && z.artikel_id && (z.pruefen || pruefen) && (
        <div className="ml-[5.25rem] flex flex-col gap-1 rounded-md border px-2.5 py-1.5 sm:ml-[7.25rem]">
          {z.pruefen && <p className="text-warn text-xs font-medium">{t('lagerPruefen.hinweis')}</p>}
          <BestandPruefen
            id={`gp-${art}-${String(z.nr)}`}
            artikel={{ artikel_id: z.artikel_id, menge: z.bestand, einheit: z.einheit }}
          />
        </div>
      )}
      {/* Nur ein Vorschlag braucht eine Antwort; ohne Artikel (Module, Wechselrichter) zuordnen über das Symbol. */}
      {offen && z.artikel_id && (
        <div className="flex flex-wrap items-center gap-1.5 pl-[5.25rem] sm:pl-[7.25rem]">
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
        <div className="pl-[5.25rem] sm:pl-[7.25rem]">
          <LagerArtikelSuche
            id={`gz-${art}-${String(z.nr)}`}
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
