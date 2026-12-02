import { FileUp, Plus, Warehouse } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe } from '@/components/ui/reiter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { hatRecht } from '@/lib/rechte'
import { supabase } from '@/services/supabase'
import { useAnmeldung } from '@/stores/anmeldung'
import { useAltbestand, useLager, useLagerorte } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import type { LagerZeile } from '../types'
import { AltesLager } from './AltesLager'
import { LagerBuchenDialog } from './LagerBuchenDialog'
import { LagerEtikettKnopf } from './LagerEtikett'
import { LagerImportDialog } from './LagerImportDialog'

const OHNE = '–'

/**
 * Seite «Lager» mit eigenem Eintrag in der Seitenleiste (Chris 01.12.2026: «zu kompliziert und zu versteckt»):
 * Artikel suchen, «Lager buchen» und die Liste nach Bereich. Nachbestellen, Inventur und Mindestmengen bleiben im
 * Reiter «Lager» unter Einkauf & Material. Importieren nur, solange das Lager leer ist (Erstinventur).
 * Zweiter Reiter «Altes Lager»: die bisher gezählte Liste, bewusst nicht im neuen Lager gebucht (Chris 02.12.2026).
 */
export default function LagerSeite() {
  const { t } = useTranslation()
  const lager = useLager()
  const lagerort = (useLagerorte().data ?? [])[0]
  const bereiche = useAuswahl('lagerbereich')
  const preise = hatRecht(
    useAnmeldung((z) => z.ich),
    'preise',
  )
  const [suche, setSuche] = useState('')
  const [buchen, setBuchen] = useState<LagerZeile | 'neu' | null>(null)
  const [importieren, setImportieren] = useState(false)
  const [ansicht, setAnsicht] = useState<'neu' | 'alt'>('neu')
  const alt = useAltbestand()

  const gruppen = useMemo(() => {
    const s = suche.trim().toLowerCase()
    const zeilen = (lager.data ?? []).filter(
      (z) =>
        (!lagerort || z.lagerort_id === lagerort.id) &&
        (!s || `${z.artikel} ${z.artikelnummer ?? ''} ${z.lagerplatz ?? ''}`.toLowerCase().includes(s)),
    )
    const reihenfolge = [...bereiche.werte.map((b) => b.schluessel), OHNE]
    const nach = new Map<string, LagerZeile[]>()
    for (const z of zeilen) {
      const b = z.bereich && reihenfolge.includes(z.bereich) ? z.bereich : OHNE
      nach.set(b, [...(nach.get(b) ?? []), z])
    }
    return reihenfolge
      .filter((b) => nach.has(b))
      .map((b) => ({
        bereich: b,
        zeilen: (nach.get(b) ?? []).sort(
          (a, c) =>
            (a.lagerplatz ?? '').localeCompare(c.lagerplatz ?? '', 'de', { numeric: true }) ||
            a.artikel.localeCompare(c.artikel, 'de'),
        ),
      }))
  }, [lager.data, lagerort, suche, bereiche.werte])

  const leer = !lager.isPending && !(lager.data ?? []).some((z) => !lagerort || z.lagerort_id === lagerort.id)
  const neu = (
    <Button
      onClick={() => {
        setBuchen('neu')
      }}
      disabled={!lagerort}
    >
      <Plus />
      {t('einkauf.lager.buchen')}
    </Button>
  )

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-4 px-4 py-6 sm:px-6">
      <Seitenkopf
        titel={lagerort?.name ?? t('lagerSeite.titel')}
        beschreibung={t('lagerSeite.beschreibung')}
        aktionen={ansicht === 'neu' ? neu : undefined}
      />
      <Reiter
        value={ansicht}
        onValueChange={(a) => {
          setAnsicht(a === 'alt' ? 'alt' : 'neu')
        }}
      >
        <ReiterListe>
          <ReiterKnopf value="neu">{t('altesLager.reiterNeu')}</ReiterKnopf>
          <ReiterKnopf value="alt">
            {t('altesLager.reiter')}
            {alt.data?.length ? (
              <span className="text-muted-foreground zahlen ml-1.5 text-xs">{alt.data.length}</span>
            ) : null}
          </ReiterKnopf>
        </ReiterListe>
        <ReiterInhalt value="alt" className="pt-4">
          <AltesLager />
        </ReiterInhalt>
        <ReiterInhalt value="neu" className="flex flex-col gap-4 pt-4">
          {!supabase ? (
            <Leerzustand icon={Warehouse} titel={t('lagerSeite.titel')} text={t('projekte.ohneDatenbank')} />
          ) : lager.error ? (
            <Fehlerzustand details={String(lager.error)} onNochmal={() => void lager.refetch()} />
          ) : leer ? (
            <Leerzustand
              icon={Warehouse}
              titel={t('einkauf.lager.leer')}
              text={t('lagerSeite.leerText')}
              aktion={
                preise &&
                lagerort && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setImportieren(true)
                    }}
                  >
                    <FileUp />
                    {t('lagerSeite.zaehlliste')}
                  </Button>
                )
              }
            />
          ) : (
            <>
              <Suchfeld
                beschriftung={t('einkauf.lager.suche')}
                value={suche}
                onChange={(e) => {
                  setSuche(e.target.value)
                }}
              />
              {lager.isPending ? (
                <p className="text-muted-foreground text-sm">{t('lagerSeite.laedt')}</p>
              ) : gruppen.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t('lagerSeite.keinTreffer')}</p>
              ) : (
                gruppen.map((g) => (
                  <section key={g.bereich} aria-labelledby={`lb-${g.bereich}`} className="flex flex-col gap-1.5">
                    <h2
                      id={`lb-${g.bereich}`}
                      className="font-display flex items-baseline gap-2 text-base font-semibold"
                    >
                      {g.bereich === OHNE ? t('einkauf.lager.keinBereich') : bereiche.text(g.bereich)}
                      <span className="text-muted-foreground zahlen text-sm font-normal">{g.zeilen.length}</span>
                    </h2>
                    <ul className="bg-surface divide-y rounded-xl border">
                      {g.zeilen.map((z) => (
                        <li key={z.id} className="hover:bg-surface-2 flex items-center pr-2">
                          <button
                            type="button"
                            className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5 pl-4 text-left"
                            onClick={() => {
                              setBuchen(z)
                            }}
                          >
                            <span className="min-w-0">
                              <span className="line-clamp-2 font-medium">{z.artikel}</span>
                              <span className="text-muted-foreground block text-xs">
                                {[
                                  z.artikelnummer,
                                  z.reserviert > 0
                                    ? t('lagerSeite.reserviert', {
                                        menge: formatMenge(z.reserviert),
                                        einheit: z.einheit,
                                      })
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            </span>
                            <span className="text-muted-foreground text-sm">{z.lagerplatz || '–'}</span>
                            <span className="zahlen w-24 text-right font-semibold">
                              {formatMenge(z.menge)}{' '}
                              <span className="text-muted-foreground text-sm font-normal">{z.einheit}</span>
                            </span>
                          </button>
                          <LagerEtikettKnopf
                            inhalt={{
                              platz: z.lagerplatz ?? '',
                              bereich: z.bereich ? bereiche.text(z.bereich) : null,
                              artikel: z.artikel,
                              artikelnummer: z.artikelnummer,
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </>
          )}
        </ReiterInhalt>
      </Reiter>
      {buchen && lagerort && (
        <LagerBuchenDialog
          einfach
          lagerortId={lagerort.id}
          zeile={buchen === 'neu' ? null : buchen}
          onSchliessen={() => {
            setBuchen(null)
          }}
        />
      )}
      {importieren && lagerort && (
        <LagerImportDialog
          lagerortId={lagerort.id}
          lagerort={lagerort.name}
          onSchliessen={() => {
            setImportieren(false)
          }}
        />
      )}
    </div>
  )
}
