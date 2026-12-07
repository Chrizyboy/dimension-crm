import { FileUp, Plus, Warehouse, X } from 'lucide-react'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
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
import { useUi } from '@/stores/ui'
import { useAltbestand, useLager, useLagerorte } from '../hooks/useEinkauf'
import { GESTELLE } from '../lib/lagerGestelle'
import { gestellVon, zonenAusPlatz, ZONEN } from '../lib/lagerRaum'
import { LAGER_PLANUNG } from '../lib/zusaetze'
import type { LagerZeile } from '../types'
import { AltesLager } from './AltesLager'
import { LagerAuswahl } from './LagerAuswahl'
import { LagerBuchenDialog } from './LagerBuchenDialog'
import { LagerImportDialog } from './LagerImportDialog'
import { LagerListe } from './LagerListe'
import { LagerRegalplan } from './LagerRegalplan'
import { LagerUebersicht } from './LagerUebersicht'

const Lager3dAnsicht = lazy(() => import('./Lager3dAnsicht'))
const WUERFEL = GESTELLE.filter((g) => g.art === 'wuerfel').map((g) => g.code)

/**
 * Seite «Lager» mit eigenem Eintrag in der Seitenleiste (Chris 01.12.2026: «zu kompliziert und zu versteckt»):
 * Artikel suchen, «Lager buchen» und die Liste nach Bereich. Nachbestellen, Inventur und Mindestmengen bleiben im
 * Reiter «Lager» unter Einkauf & Material. Importieren nur, solange das Lager leer ist (Erstinventur).
 * Zweiter Reiter «Altes Lager»: die bisher gezählte Liste, bewusst nicht im neuen Lager gebucht (Chris 02.12.2026).
 * Seit 07.12.2026 steht das Lager Bulle in 3D neben der Liste (Chris: «richtiges Lagersystem mit sinnvoller Liste und
 * Ansicht»): Fach anklicken zeigt seinen Inhalt, die Suche lässt die Fächer der Treffer leuchten, der Platz in der
 * Liste zeigt das Fach im Bild, ein leeres Fach bietet «Hier einlagern».
 */
export default function LagerSeite() {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const lager = useLager()
  const lagerort = (useLagerorte().data ?? [])[0]
  const bereiche = useAuswahl('lagerbereich')
  const preise = hatRecht(
    useAnmeldung((z) => z.ich),
    'preise',
  )
  const bild = useRef<HTMLDivElement>(null)
  const [suche, setSuche] = useState('')
  const [gewaehlt, setGewaehlt] = useState<string | null>(null)
  const [bereich, setBereich] = useState<string | null>(null)
  const [buchen, setBuchen] = useState<LagerZeile | 'neu' | null>(null)
  const [vorgabe, setVorgabe] = useState<{ platz: string; bereich: string } | null>(null)
  const [importieren, setImportieren] = useState(false)
  const [ansicht, setAnsicht] = useState<'neu' | 'alt'>('neu')
  const alt = useAltbestand()

  const alle = useMemo(
    () => (lager.data ?? []).filter((z) => !lagerort || z.lagerort_id === lagerort.id),
    [lager.data, lagerort],
  )
  const zonen = useMemo(() => new Map(alle.map((z) => [z.id, zonenAusPlatz(z.lagerplatz)])), [alle])
  // Packungen nur in Fächer mit genau einem Platz-Code und Ware darin; leere Fächer bleiben im Bild leer.
  const belegt = useMemo(
    () => [
      ...new Set(alle.flatMap((z) => (z.menge > 0 && zonen.get(z.id)?.length === 1 ? (zonen.get(z.id) ?? []) : []))),
    ],
    [alle, zonen],
  )
  const anzahl = useMemo(() => {
    const m = new Map<string, number>()
    for (const z of alle) {
      const c = zonen.get(z.id)
      if (c?.length === 1 && c[0]) m.set(c[0], (m.get(c[0]) ?? 0) + 1)
    }
    return m
  }, [alle, zonen])
  const s = suche.trim().toLowerCase()
  // Gewählt ist ein Gestell («K7», alle Fächer darin), ein Fach («K7A1») oder eine andere Zone («U3»).
  // Das Würfelregal K1–K4 ist ein Möbel: wer eine Spalte wählt, sieht alle vier.
  const auswahl = useMemo(() => {
    if (!gewaehlt) return []
    if (GESTELLE.find((g) => g.code === gewaehlt)?.art === 'wuerfel')
      return ZONEN.filter((z) => WUERFEL.includes(z.fach?.gestell ?? '')).map((z) => z.code)
    return zonenAusPlatz(gewaehlt)
  }, [gewaehlt])
  const gestell = GESTELLE.some((g) => g.code === gewaehlt)
  const imGestell = gestellVon(gewaehlt)
  const treffer = useMemo(
    () =>
      alle.filter(
        (z) =>
          (!s || `${z.artikel} ${z.artikelnummer ?? ''} ${z.lagerplatz ?? ''}`.toLowerCase().includes(s)) &&
          (!bereich || z.bereich === bereich) &&
          (!gewaehlt || (zonen.get(z.id) ?? []).some((c) => auswahl.includes(c))),
      ),
    [alle, s, bereich, gewaehlt, auswahl, zonen],
  )
  const bereichZonen = bereich ? ZONEN.filter((z) => z.bereich === bereich).map((z) => z.code) : []
  const leuchten = gewaehlt ? auswahl : s ? [...new Set(treffer.flatMap((z) => zonen.get(z.id) ?? []))] : bereichZonen
  const leise = gestell || (!gewaehlt && !s && bereich === 'kleinteile')
  // Artikel je Fach-Code für den Regalplan (ganzes Lager, ohne Suche).
  const inhalt = useMemo(() => {
    const m = new Map<string, LagerZeile[]>()
    for (const z of alle) {
      const c = zonen.get(z.id)
      if (c?.length === 1 && c[0]) m.set(c[0], [...(m.get(c[0]) ?? []), z])
    }
    return m
  }, [alle, zonen])
  const anzahlBereich = (b: string) => alle.filter((z) => z.bereich === b).length
  const platzText = (code: string) => {
    const z = ZONEN.find((x) => x.code === code)
    return z ? z.text[sprache] : null
  }

  function waehle(code: string | null) {
    setGewaehlt(code)
    if (code) setBereich(null)
  }
  /** Klick im Bild: erst das Gestell, im Gestell das Fach; ins Leere eine Stufe zurück. */
  function waehleImBild(code: string | null) {
    if (!code) {
      setGewaehlt((g) => (g && !GESTELLE.some((x) => x.code === g) ? gestellVon(g) : null))
      return
    }
    setBereich(null)
    const fachVon = ZONEN.find((z) => z.code === code)?.fach?.gestell
    const gleich = (a: string | null, b: string) => a === b || (WUERFEL.includes(a ?? '') && WUERFEL.includes(b))
    setGewaehlt((g) => (fachVon && !gleich(gestellVon(g), fachVon) ? fachVon : code))
  }
  function zeigeImBild(code: string) {
    waehle(code)
    bild.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  function einlagern(platz = '', bereich = '') {
    setVorgabe({ platz, bereich })
    setBuchen('neu')
  }

  const leer = !lager.isPending && alle.length === 0
  const neu = (
    <Button
      onClick={() => {
        einlagern()
      }}
      disabled={!lagerort}
    >
      <Plus />
      {t('einkauf.lager.buchen')}
    </Button>
  )

  const unterschrift = (
    <LagerAuswahl
      gewaehlt={gewaehlt}
      anzahl={anzahl}
      suche={!!s}
      leuchten={leuchten.length}
      kannBuchen={!!lagerort}
      onWahl={waehle}
      onEinlagern={einlagern}
    />
  )

  const seitenteil = imGestell ? (
    <div className="flex flex-col gap-3">
      <div className="bg-surface sticky -top-3 z-10 -mx-3 -mt-3 border-b px-3 py-2">{unterschrift}</div>
      <LagerRegalplan gestell={imGestell} inhalt={inhalt} gewaehlt={gewaehlt} onWahl={waehle} />
    </div>
  ) : gewaehlt || s ? (
    unterschrift
  ) : (
    <div className="flex flex-col gap-3">
      {bereich && (
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <span className="text-primary font-semibold">{bereiche.text(bereich)}</span> ·{' '}
            {t('lagerSeite.artikelImFach', { count: anzahlBereich(bereich) })}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setBereich(null)
            }}
          >
            <X />
            {t('lagerSeite.auswahlAufheben')}
          </Button>
        </div>
      )}
      <LagerUebersicht
        anzahlGestell={(c) =>
          [...inhalt.entries()].filter(([k]) => gestellVon(k) === c).reduce((n, [, v]) => n + v.length, 0)
        }
        anzahlBereich={anzahlBereich}
        bereiche={bereiche.werte.map((b) => b.schluessel)}
        bereichText={bereiche.text}
        gewaehlterBereich={bereich}
        onGestell={waehle}
        onBereich={(b) => {
          setBereich((x) => (x === b ? null : b))
        }}
      />
      <p className="text-muted-foreground text-sm">{t('lagerSeite.hinweis3d')}</p>
    </div>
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
                className="sm:w-96"
                beschriftung={t('einkauf.lager.suche')}
                value={suche}
                onChange={(e) => {
                  setSuche(e.target.value)
                }}
              />
              {LAGER_PLANUNG && (
                <div ref={bild} className="grid scroll-mt-4 gap-4 lg:grid-cols-[3fr_2fr]">
                  <Suspense fallback={<div className="bg-surface-2 h-72 rounded-xl border sm:h-96" />}>
                    <Lager3dAnsicht
                      codes={leuchten}
                      leise={leise}
                      belegt={belegt}
                      onWahl={waehleImBild}
                      className="h-72 sm:h-96 lg:h-[34rem]"
                    />
                  </Suspense>
                  <div className="bg-surface min-w-0 rounded-xl border p-3 lg:max-h-[36rem] lg:overflow-y-auto">
                    {seitenteil}
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-4">
                <div className="flex min-w-0 flex-col gap-4">
                  {lager.isPending ? (
                    <p className="text-muted-foreground text-sm">{t('lagerSeite.laedt')}</p>
                  ) : treffer.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      {gewaehlt && !s ? t('lagerSeite.fachLeer') : t('lagerSeite.keinTreffer')}
                    </p>
                  ) : (
                    <LagerListe
                      zeilen={treffer}
                      zonen={zonen}
                      gewaehlt={gewaehlt}
                      bereichText={bereiche.text}
                      bereichReihenfolge={bereiche.werte.map((b) => b.schluessel)}
                      platzText={platzText}
                      onBuchen={setBuchen}
                      onZeigen={zeigeImBild}
                    />
                  )}
                </div>
              </div>
            </>
          )}
        </ReiterInhalt>
      </Reiter>
      {buchen && lagerort && (
        <LagerBuchenDialog
          einfach
          lagerortId={lagerort.id}
          zeile={buchen === 'neu' ? null : buchen}
          startPlatz={buchen === 'neu' ? (vorgabe?.platz ?? '') : ''}
          startBereich={buchen === 'neu' ? (vorgabe?.bereich ?? '') : ''}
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
