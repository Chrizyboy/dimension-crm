import { ClipboardList } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Skelett } from '@/components/ui/diverses'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zeile, Zelle } from '@/components/ui/tabelle'
import { formatDatum } from '@/lib/format'
import { useAktion } from '../hooks/useAktion'
import { useBestellliste } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { bestelllisteSetzen } from '../services/bestellliste'
import type { BestellZeile } from '../types'

/** Eine Gruppe: ein Auftrag, eine Offerte oder das Lager selbst. */
interface Gruppe {
  schluessel: string
  titel: string
  link: string | null
  zeilen: BestellZeile[]
}

/** Zeilen nach Auftrag/Offerte gruppieren; «Fürs Lager» zuerst, dann nach Nummer. */
function gruppiere(zeilen: BestellZeile[], lagerText: string): Gruppe[] {
  const m = new Map<string, Gruppe>()
  for (const z of zeilen) {
    const schluessel = z.projekt_id ?? z.offerte_id ?? 'lager'
    let g = m.get(schluessel)
    if (!g) {
      g = {
        schluessel,
        titel: z.quelle === 'lager' ? lagerText : [z.nummer, z.kunde].filter(Boolean).join(' · '),
        link: z.projekt_id
          ? `#/stock?projekt=${z.projekt_id}`
          : z.offerte_id
            ? `#/stock?offerte=${z.offerte_id}`
            : null,
        zeilen: [],
      }
      m.set(schluessel, g)
    }
    g.zeilen.push(z)
  }
  return [...m.values()].sort((a, b) =>
    a.schluessel === 'lager' ? -1 : b.schluessel === 'lager' ? 1 : a.titel.localeCompare(b.titel, 'de'),
  )
}

/** Häkchen mit Datum und Kurzzeichen darunter, wenn gesetzt. */
function Haken({
  am,
  von,
  text,
  aus,
  onChange,
}: {
  am: string | null
  von: string | null
  text: string
  aus: boolean
  onChange: (an: boolean) => void
}) {
  return (
    <label className="flex flex-col items-center gap-0.5">
      <input
        type="checkbox"
        className="accent-primary size-4"
        aria-label={text}
        checked={!!am}
        disabled={aus}
        onChange={(e) => {
          onChange(e.target.checked)
        }}
      />
      {am && (
        <span className="text-muted-foreground zahlen text-[11px] whitespace-nowrap">
          {formatDatum(am)}
          {von ? ` ${von}` : ''}
        </span>
      )}
    </label>
  )
}

/**
 * Register «Bestellliste» (Chris 08.12.2026: «daraus soll eine Bestellliste erstellt werden, damit wir wissen, was zu
 * bestellen ist»). Gruppiert nach Auftrag/Offerte, dazu was fürs Lager nachzubestellen ist. «Bestellt» und
 * «Eingetroffen» per Häkchen; Eingetroffenes verschwindet aus «Offen».
 */
export function LagerBestellliste() {
  const { t } = useTranslation()
  const [alle, setAlle] = useState(false)
  const liste = useBestellliste(alle)
  const aktion = useAktion()
  const gruppen = useMemo(() => gruppiere(liste.data ?? [], t('bestellliste.fuersLager')), [liste.data, t])

  const setze = (z: BestellZeile, was: { bestellt?: boolean; eingetroffen?: boolean }) =>
    void aktion.aus(() => bestelllisteSetzen(z.id, was))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">{t('bestellliste.hinweis')}</p>
        <Filterchips
          einzeln
          beschriftung={t('bestellliste.zeigen')}
          optionen={[
            { wert: 'offen', text: t('bestellliste.offen') },
            { wert: 'alle', text: t('bestellliste.alle') },
          ]}
          gewaehlt={[alle ? 'alle' : 'offen']}
          onChange={(w) => {
            setAlle(w[0] === 'alle')
          }}
        />
      </div>
      {liste.isPending ? (
        <Skelett className="h-40" />
      ) : liste.isError ? (
        <Fehlerzustand
          details={liste.error.message}
          onNochmal={() => {
            void liste.refetch()
          }}
        />
      ) : gruppen.length === 0 ? (
        <Leerzustand icon={ClipboardList} titel={t('bestellliste.leer')} text={t('bestellliste.leerText')} />
      ) : (
        <div className="bg-surface rounded-xl border">
          <Tabelle>
            <TabelleKopf>
              <tr>
                <Kopfzelle>{t('bestellliste.artikel')}</Kopfzelle>
                <Kopfzelle zahl className="w-28">
                  {t('bestellliste.menge')}
                </Kopfzelle>
                <Kopfzelle className="w-28 text-center">{t('bestellliste.bestellt')}</Kopfzelle>
                <Kopfzelle className="w-28 text-center">{t('bestellliste.eingetroffen')}</Kopfzelle>
              </tr>
            </TabelleKopf>
            <TabelleKoerper>
              {gruppen.map((g) => (
                <Fragment key={g.schluessel}>
                  <tr className="bg-surface-2/60">
                    <td colSpan={4} className="px-2 py-1.5 text-sm font-semibold sm:px-3">
                      {g.link ? (
                        <a href={g.link} className="hover:text-primary hover:underline">
                          {g.titel}
                        </a>
                      ) : (
                        g.titel
                      )}
                      <span className="text-muted-foreground zahlen ml-2 font-normal">{g.zeilen.length}</span>
                    </td>
                  </tr>
                  {g.zeilen.map((z) => (
                    <Zeile key={z.id} className={z.eingetroffen_am ? 'text-muted-foreground' : ''}>
                      <Zelle>
                        <span className="flex flex-col">
                          <span className="font-medium">{z.bezeichnung}</span>
                          {z.artikelnummer && (
                            <span className="text-muted-foreground font-mono text-xs">{z.artikelnummer}</span>
                          )}
                        </span>
                      </Zelle>
                      <Zelle zahl>{z.menge === null ? '–' : `${formatMenge(z.menge)} ${z.einheit ?? ''}`}</Zelle>
                      <Zelle className="py-1.5">
                        <Haken
                          am={z.bestellt_am}
                          von={z.bestellt_von}
                          text={t('bestellliste.bestelltFuer', { artikel: z.bezeichnung })}
                          aus={aktion.laeuft}
                          onChange={(an) => {
                            setze(z, { bestellt: an })
                          }}
                        />
                      </Zelle>
                      <Zelle className="py-1.5">
                        <Haken
                          am={z.eingetroffen_am}
                          von={z.eingetroffen_von}
                          text={t('greifer.eingetroffenFuer', { artikel: z.bezeichnung })}
                          aus={aktion.laeuft}
                          onChange={(an) => {
                            setze(z, { eingetroffen: an })
                          }}
                        />
                      </Zelle>
                    </Zeile>
                  ))}
                </Fragment>
              ))}
            </TabelleKoerper>
          </Tabelle>
        </div>
      )}
    </div>
  )
}
