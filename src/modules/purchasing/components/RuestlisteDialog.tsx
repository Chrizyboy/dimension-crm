import { ClipboardCheck, Printer, Truck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { Input } from '@/components/ui/input'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zeile, Zelle } from '@/components/ui/tabelle'
import { melde } from '@/services/meldungen'
import { useAktion } from '../hooks/useAktion'
import { useLager, useRuestliste } from '../hooks/useEinkauf'
import { alsZahl, formatMenge } from '../lib/anzeige'
import { dateiname, stuecklisteBlatt } from '../lib/druckBlaetter'
import { ruestVorschlag } from '../lib/lagerTypen'
import { listePdf } from '../services/listePdf'
import { ruesten } from '../services/lager'
import type { LagerZeile } from '../types'
import { LagerBuchenDialog } from './LagerBuchenDialog'
import { usePdfVorschau } from './PdfVorschau'

/**
 * Rüstliste (Stückliste des Auftrags): was für das Projekt noch aus dem Lager an die Baustelle geht, nach Lagerplatz
 * sortiert, mit Lagerbestand und Entnahme (Chris 01.12.2026: «so hat man einen Überblick, ob das stimmt»). Stimmt der
 * Bestand nicht, zählt man nach und passt ihn an (Inventur-Buchung). Drucken zum Abhaken, «Ausgeben» bucht die Entnahmen.
 */
export function RuestlisteDialog({
  projektId,
  titel,
  onSchliessen,
}: {
  projektId: string
  titel: string
  onSchliessen: () => void
}) {
  const { t, i18n } = useTranslation()
  const liste = useRuestliste(projektId)
  const pdf = usePdfVorschau()
  const { laeuft, aus } = useAktion()
  const [eingabe, setEingabe] = useState<Record<string, string>>({})
  const [anpassen, setAnpassen] = useState<LagerZeile | null>(null)
  const zeilen = liste.data ?? []
  const lager = useLager().data ?? []
  const imLager = zeilen.map(
    (z) =>
      lager.find((l) => l.artikel_id === z.artikel_id && (!z.lagerort_id || l.lagerort_id === z.lagerort_id)) ?? null,
  )
  const mengen = zeilen.map((z) => {
    const e = eingabe[z.material_id]
    return e === undefined ? ruestVorschlag(z) : (alsZahl(e) ?? 0)
  })
  const auszugeben = zeilen.filter((_, i) => (mengen[i] ?? 0) > 0).length

  async function ausgeben() {
    const ok = await aus(async () => {
      const n = await ruesten(
        projektId,
        zeilen.map((z, i) => ({ id: z.material_id, menge: mengen[i] ?? 0, lagerort_id: z.lagerort_id })),
      )
      melde('ok', { de: `${String(n)} Positionen ausgegeben`, fr: `${String(n)} position(s) sortie(s)` })
    })
    if (ok) onSchliessen()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        className="sm:max-w-4xl"
        titel={t('einkauf.ruest.titel')}
        beschreibung={t('einkauf.ruest.text')}
        fuss={
          <>
            <Button variant="ghost" onClick={onSchliessen}>
              {t('allgemein.abbrechen')}
            </Button>
            <Button
              variant="secondary"
              laedt={pdf.laeuft}
              disabled={zeilen.length === 0}
              onClick={() =>
                void pdf.zeige(t('einkauf.ruest.druckTitel'), dateiname(t('einkauf.ruest.druckTitel'), titel), () =>
                  listePdf(
                    stuecklisteBlatt(
                      t,
                      i18n.language,
                      titel,
                      zeilen,
                      mengen,
                      imLager.map((l) => l?.menge ?? null),
                    ),
                  ),
                )
              }
            >
              <Printer />
              {t('einkauf.ruest.drucken')}
            </Button>
            <Button laedt={laeuft} disabled={auszugeben === 0} onClick={() => void ausgeben()}>
              <Truck />
              {t('einkauf.ruest.ausgeben', { count: auszugeben })}
            </Button>
          </>
        }
      >
        {!liste.data ? (
          <Skelett className="h-48" />
        ) : zeilen.length === 0 ? (
          <Leerzustand icon={Truck} titel={t('einkauf.ruest.leer')} text={t('einkauf.ruest.leerText')} />
        ) : (
          <Tabelle>
            <TabelleKopf>
              <tr>
                <Kopfzelle>{t('einkauf.lager.platz')}</Kopfzelle>
                <Kopfzelle>{t('einkauf.lager.artikel')}</Kopfzelle>
                <Kopfzelle zahl>{t('einkauf.ruest.bestand')}</Kopfzelle>
                <Kopfzelle zahl className="hidden sm:table-cell">
                  {t('einkauf.ruest.offen')}
                </Kopfzelle>
                <Kopfzelle zahl className="hidden sm:table-cell">
                  {t('einkauf.lager.reserviert')}
                </Kopfzelle>
                <Kopfzelle zahl className="hidden sm:table-cell">
                  {t('einkauf.lager.frei')}
                </Kopfzelle>
                <Kopfzelle zahl>{t('einkauf.ruest.menge')}</Kopfzelle>
                <Kopfzelle className="w-8">
                  <span className="sr-only">{t('einkauf.ruest.anpassen')}</span>
                </Kopfzelle>
              </tr>
            </TabelleKopf>
            <TabelleKoerper>
              {zeilen.map((z, i) => (
                <Zeile key={z.material_id}>
                  <Zelle className="font-mono text-xs">{z.lagerplatz ?? '–'}</Zelle>
                  <Zelle>
                    <span className="line-clamp-2 max-w-[20rem]">{z.bezeichnung}</span>
                    {z.artikelnummer && <span className="text-muted-foreground block text-xs">{z.artikelnummer}</span>}
                  </Zelle>
                  <Zelle zahl>
                    {imLager[i] ? formatMenge(imLager[i].menge) : '–'}{' '}
                    <span className="text-muted-foreground text-xs">{z.einheit}</span>
                  </Zelle>
                  <Zelle zahl className="hidden sm:table-cell">
                    {formatMenge(z.offen)}
                  </Zelle>
                  <Zelle zahl className="hidden sm:table-cell">
                    {formatMenge(z.reserviert)}
                  </Zelle>
                  <Zelle zahl className="hidden sm:table-cell">
                    {formatMenge(z.frei)}
                  </Zelle>
                  <Zelle zahl className="py-1">
                    <Input
                      inputMode="decimal"
                      className="ml-auto h-8 w-20 text-right"
                      aria-label={t('einkauf.ruest.mengeFuer', { name: z.bezeichnung })}
                      value={eingabe[z.material_id] ?? formatMenge(mengen[i] ?? 0)}
                      onChange={(e) => {
                        setEingabe((alt) => ({ ...alt, [z.material_id]: e.target.value }))
                      }}
                    />
                  </Zelle>
                  <Zelle className="px-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!imLager[i]}
                      aria-label={t('einkauf.ruest.anpassenFuer', { name: z.bezeichnung })}
                      title={t('einkauf.ruest.anpassen')}
                      onClick={() => {
                        setAnpassen(imLager[i] ?? null)
                      }}
                    >
                      <ClipboardCheck />
                    </Button>
                  </Zelle>
                </Zeile>
              ))}
            </TabelleKoerper>
          </Tabelle>
        )}
        {pdf.vorschau}
        {anpassen && (
          <LagerBuchenDialog
            einfach
            startArt="inventur"
            lagerortId={anpassen.lagerort_id}
            zeile={anpassen}
            onSchliessen={() => {
              setAnpassen(null)
            }}
          />
        )}
      </DialogInhalt>
    </Dialog>
  )
}
