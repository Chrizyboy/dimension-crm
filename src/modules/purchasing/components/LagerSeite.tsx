import { ClipboardCheck, FileUp, ListPlus, Plus, Warehouse, X } from 'lucide-react'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Suchfeld } from '@/components/shared/Werkzeugleiste'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe } from '@/components/ui/reiter'
import { useAuswahl } from '@/hooks/useAuswahl'
import { useSchmal } from '@/hooks/useSchmal'
import { hatRecht } from '@/lib/rechte'
import { supabase } from '@/services/supabase'
import { useAnmeldung } from '@/stores/anmeldung'
import { useUi } from '@/stores/ui'
import { melde } from '@/services/meldungen'
import { useAktion } from '../hooks/useAktion'
import { useAltbestand, useBestellliste, useLager, useLagerorte } from '../hooks/useEinkauf'
import { formatMenge } from '../lib/anzeige'
import { platzAusCode } from '../lib/lagerCode'
import { fuellstaende } from '../lib/lagerFuellung'
import { anfrage, guete } from '../lib/lagerSuche'
import { nachbestellen } from '../services/lager'
import { GESTELLE, gestellGruppe } from '../lib/lagerGestelle'
import { gestellVon, zonenAusPlatz, ZONEN } from '../lib/lagerRaum'
import { LAGER_PLANUNG } from '../lib/zusaetze'
import type { GreiferZiel, LagerZeile } from '../types'
import { AltesLager } from './AltesLager'
import { type AkteBuchung, LagerArtikelAkte } from './LagerArtikelAkte'
import { LagerArtikelstamm } from './LagerArtikelstamm'
import { LagerAuswahl } from './LagerAuswahl'
import { LagerBestellliste } from './LagerBestellliste'
import { LagerBuchenDialog } from './LagerBuchenDialog'
import { LagerImportDialog } from './LagerImportDialog'
import { GreiferzettelDialog } from './GreiferzettelDialog'
import { InventurDialog } from './InventurDialog'
import { type LagerFilter, LagerKennzahlen } from './LagerKennzahlen'
import { LagerHandy } from './LagerHandy'
import { LagerListe } from './LagerListe'
import { FachInhalt, LagerRegalplan } from './LagerRegalplan'
import { LagerUebersicht } from './LagerUebersicht'
import { LagerVerlauf } from './LagerVerlauf'

const Lager3dAnsicht = lazy(() => import('./Lager3dAnsicht'))

/**
 * Seite «Lager» mit eigenem Eintrag in der Seitenleiste (Chris 01.12.2026: «zu kompliziert und zu versteckt»):
 * Artikel suchen, «Lager buchen» und die Liste nach Bereich. Nachbestellen, Inventur und Mindestmengen bleiben im
 * Reiter «Lager» unter Einkauf & Material. Importieren nur, solange das Lager leer ist (Erstinventur).
 * Zweiter Reiter «Altes Lager»: die bisher gezählte Liste, bewusst nicht im neuen Lager gebucht (Chris 02.12.2026).
 * Seit 07.12.2026 steht das Lager Bulle in 3D neben der Liste (Chris: «richtiges Lagersystem mit sinnvoller Liste und
 * Ansicht»): Fach anklicken zeigt seinen Inhalt, die Suche lässt die Fächer der Treffer leuchten, der Platz in der
 * Liste zeigt das Fach im Bild, ein leeres Fach bietet «Hier einlagern».
 */
/** Zonen zur Wahl; eine Gestell-Gruppe (K1–K4, K5–K7) zeigt alle ihre Fächer. */
function auswahlVon(gewaehlt: string | null): string[] {
  if (!gewaehlt) return []
  const gruppe = gestellGruppe(gewaehlt).map((g) => g.code)
  if (gruppe.length) return ZONEN.filter((z) => gruppe.includes(z.fach?.gestell ?? '')).map((z) => z.code)
  return zonenAusPlatz(gewaehlt)
}

export default function LagerSeite() {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const lager = useLager()
  const lagerort = (useLagerorte().data ?? [])[0]
  const bereiche = useAuswahl('lagerbereich')
  const bereichText = bereiche.text
  const preise = hatRecht(
    useAnmeldung((z) => z.ich),
    'preise',
  )
  const bild = useRef<HTMLDivElement>(null)
  // Am Handy eigene Ansicht mit «Scannen» (Chris 08.12.2026); der QR-Code eines Etiketts öffnet `#/stock?platz=…`.
  const schmal = useSchmal()
  const [startPlatz] = useState(() =>
    /[?&]platz=/.test(window.location.hash) ? platzAusCode(window.location.hash) : null,
  )
  // Greiferzettel (Chris 08.12.2026): die Offerte verlinkt `#/stock?offerte=…`, der Auftrag `#/stock?projekt=…`.
  // Vom Link geöffnet (Offerte, Auftrag): «Zurück» geht einen Schritt zurück statt ins Lager (Chris 08.12.2026).
  const [greiferVonLink] = useState(
    () => /[?&](offerte|projekt)=/.test(window.location.hash) && window.history.length > 1,
  )
  const [greifer, setGreifer] = useState<GreiferZiel | null>(() => {
    const m = /[?&](offerte|projekt)=([0-9a-f-]{36})/i.exec(window.location.hash)
    return m?.[1] && m[2] ? { art: m[1] === 'projekt' ? 'projekt' : 'offerte', id: m[2] } : null
  })
  const [suche, setSuche] = useState('')
  const [gewaehlt, setGewaehlt] = useState<string | null>(() => (schmal ? null : startPlatz))
  const [bereich, setBereich] = useState<string | null>(null)
  const [buchen, setBuchen] = useState<LagerZeile | 'neu' | null>(null)
  const [buchenArt, setBuchenArt] = useState<AkteBuchung>('eingang')
  // Offene Artikel-Akte (Zeilen-ID), Daten immer frisch aus `alle`, damit sie nach einer Buchung stimmt.
  const [akteId, setAkteId] = useState<string | null>(null)
  const [vorgabe, setVorgabe] = useState<{ platz: string; bereich: string } | null>(null)
  const [importieren, setImportieren] = useState(false)
  const [ansicht, setAnsicht] = useState<'neu' | 'alt' | 'verlauf' | 'bestellen' | 'artikel'>('neu')
  const [filter, setFilter] = useState<LagerFilter>('alle')
  const [inventur, setInventur] = useState(false)
  const [verlaufVon, setVerlaufVon] = useState<{ id: string; name: string } | null>(null)
  const { laeuft, aus } = useAktion()
  const alt = useAltbestand()
  const offeneBestellungen = useBestellliste(false).data?.length ?? 0

  const alle = useMemo(
    () => (lager.data ?? []).filter((z) => !lagerort || z.lagerort_id === lagerort.id),
    [lager.data, lagerort],
  )
  const zonen = useMemo(() => new Map(alle.map((z) => [z.id, zonenAusPlatz(z.lagerplatz)])), [alle])
  // Füllstand je Platz aus dem Bestand: leere Plätze bleiben im Bild leer, jede Buchung lädt neu (Chris 08.12.2026).
  const fuellung = useMemo(
    () => fuellstaende(alle.map((z) => ({ menge: z.menge, codes: zonen.get(z.id) ?? [] }))),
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
  const auswahl = useMemo(() => auswahlVon(gewaehlt), [gewaehlt])
  const gestell = GESTELLE.some((g) => g.code === gewaehlt)
  const imGestell = gestellVon(gewaehlt)
  // Intelligente Suche (Tippfehler, Mehrzahl, Masse, Kürzel, Platz-Code), Treffer nach Güte.
  const treffer = useMemo(() => {
    const a = anfrage(suche)
    return alle
      .filter(
        (z) =>
          (!bereich || z.bereich === bereich) &&
          (filter === 'alle' ||
            (filter === 'unter'
              ? z.unter_mindest
              : filter === 'reserviert'
                ? z.reserviert > 0
                : z.ekp_rappen === null)) &&
          (!gewaehlt || (zonen.get(z.id) ?? []).some((c) => auswahl.includes(c))),
      )
      .map((z) => {
        const codes = zonen.get(z.id) ?? []
        const ort = codes.map((c) => ZONEN.find((x) => x.code === c)?.text[sprache] ?? '').join(' ')
        const g = guete(a, {
          artikel: z.artikel,
          nummer: z.artikelnummer,
          platz: z.lagerplatz,
          weiteres: `${z.bereich ? bereichText(z.bereich) : ''} ${ort} ${z.notiz ?? ''} ${z.kategorie} ${(z.weitere_nummern ?? []).join(' ')}`,
        })
        return { z, g }
      })
      .filter((x) => x.g > 0)
      .sort((x, y) => y.g - x.g)
      .map((x) => x.z)
  }, [alle, suche, bereich, filter, gewaehlt, auswahl, zonen, sprache, bereichText])
  const bereichZonen = bereich ? ZONEN.filter((z) => z.bereich === bereich).map((z) => z.code) : []
  const leuchten = gewaehlt
    ? auswahl
    : s || filter !== 'alle'
      ? [...new Set(treffer.flatMap((z) => zonen.get(z.id) ?? []))]
      : bereichZonen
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
  // Inhalt der gewählten Zone ausserhalb der Gestelle (Regal R, Kabelwand, Schienen): Klick zeigt, was drin liegt.
  const imFach = useMemo(
    () => alle.filter((z) => (zonen.get(z.id) ?? []).some((c) => auswahl.includes(c))),
    [alle, zonen, auswahl],
  )
  const anzahlBereich = (b: string) => alle.filter((z) => z.bereich === b).length

  function oeffne(z: LagerZeile) {
    setAkteId(z.id)
  }
  const akte = akteId ? (alle.find((z) => z.id === akteId) ?? null) : null
  const akteCode = akte ? (zonen.get(akte.id) ?? []) : []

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
    const gleich = (a: string | null, b: string) => gestellGruppe(a).some((g) => g.code === b)
    setGewaehlt((g) => (fachVon && !gleich(gestellVon(g), fachVon) ? fachVon : code))
  }
  function zeigeImBild(code: string) {
    waehle(code)
    bild.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  const auffuellen = () =>
    void aus(async () => {
      if (!lagerort) return
      const r = await nachbestellen(lagerort.id)
      melde(r.bestellungen.length ? 'ok' : 'info', {
        de: `${String(r.bestellungen.length)} Bestellentwürfe angelegt${r.ohne_lieferant ? `, ${String(r.ohne_lieferant)} ohne Lieferant` : ''}`,
        fr: `${String(r.bestellungen.length)} brouillon(s) de commande créé(s)${r.ohne_lieferant ? `, ${String(r.ohne_lieferant)} sans fournisseur` : ''}`,
      })
      const erste = r.bestellungen[0]
      if (erste) window.location.hash = `#/purchasing?reiter=bestellungen&bestellung=${erste}`
    })
  function einlagern(platz = '', bereich = '') {
    setVorgabe({ platz, bereich })
    setBuchen('neu')
  }

  const leer = !lager.isPending && alle.length === 0
  const unterMindest = alle.filter((z) => z.unter_mindest).length
  const neu = (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        disabled={!alle.length}
        onClick={() => {
          setInventur(true)
        }}
      >
        <ClipboardCheck />
        {t('einkauf.inventur.knopf')}
      </Button>
      {preise && (
        <Button variant="secondary" laedt={laeuft} disabled={unterMindest === 0} onClick={auffuellen}>
          <ListPlus />
          {t('einkauf.lager.nachbestellen')}
        </Button>
      )}
      <Button
        onClick={() => {
          einlagern()
        }}
        disabled={!lagerort}
      >
        <Plus />
        {t('einkauf.lager.buchen')}
      </Button>
    </div>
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
      <LagerRegalplan gestell={imGestell} inhalt={inhalt} gewaehlt={gewaehlt} onWahl={waehle} onArtikel={oeffne} />
    </div>
  ) : gewaehlt ? (
    <div className="flex flex-col gap-3">
      {unterschrift}
      <FachInhalt artikel={imFach} onArtikel={oeffne} />
    </div>
  ) : s ? (
    <div className="flex flex-col gap-2">
      {unterschrift}
      <ul className="divide-y rounded-lg border">
        {treffer.slice(0, 12).map((z) => {
          const codes = zonen.get(z.id) ?? []
          return (
            <li key={z.id}>
              <button
                type="button"
                className="hover:bg-surface-2 flex w-full items-center gap-2 px-2 py-1.5 text-left"
                onClick={() => {
                  if (codes.length === 1 && codes[0]) waehle(codes[0])
                  else oeffne(z)
                }}
              >
                <span className="bg-surface-2 w-16 shrink-0 rounded-sm border px-1 text-center font-mono text-xs font-semibold">
                  {z.lagerplatz || '–'}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{z.artikel}</span>
                <span className="zahlen text-sm font-semibold whitespace-nowrap">
                  {formatMenge(z.menge)} <span className="text-muted-foreground font-normal">{z.einheit}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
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
    // Chris 07.12.2026: «alles ersichtlich auf einer Seite, ohne zu scrollen» – am PC füllt die Seite genau den
    // Bildschirm; Liste und Seitenteil scrollen in sich.
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6 lg:h-full lg:min-h-0">
      <Seitenkopf
        titel={lagerort?.name ?? t('lagerSeite.titel')}
        beschreibung={t('lagerSeite.beschreibung')}
        aktionen={ansicht === 'neu' ? neu : undefined}
      />
      <Reiter
        className="flex flex-col lg:min-h-0 lg:flex-1"
        value={ansicht}
        onValueChange={(a) => {
          setAnsicht(a === 'alt' || a === 'verlauf' || a === 'bestellen' || a === 'artikel' ? a : 'neu')
        }}
      >
        <ReiterListe>
          <ReiterKnopf value="neu">{t('altesLager.reiterNeu')}</ReiterKnopf>
          <ReiterKnopf value="artikel">{t('artikelstamm.reiter')}</ReiterKnopf>
          <ReiterKnopf value="verlauf">{t('lagerSeite.reiterVerlauf')}</ReiterKnopf>
          <ReiterKnopf value="bestellen">
            {t('bestellliste.reiter')}
            {offeneBestellungen ? <span className="text-warn zahlen ml-1.5 text-xs">{offeneBestellungen}</span> : null}
          </ReiterKnopf>
          <ReiterKnopf value="alt">
            {t('altesLager.reiter')}
            {alt.data?.length ? (
              <span className="text-muted-foreground zahlen ml-1.5 text-xs">{alt.data.length}</span>
            ) : null}
          </ReiterKnopf>
        </ReiterListe>
        <ReiterInhalt
          value="artikel"
          className="pt-4 data-[state=active]:lg:min-h-0 data-[state=active]:lg:flex-1 data-[state=active]:lg:overflow-y-auto"
        >
          <LagerArtikelstamm preise={preise} onLager={setAkteId} />
        </ReiterInhalt>
        <ReiterInhalt
          value="verlauf"
          className="pt-4 data-[state=active]:lg:min-h-0 data-[state=active]:lg:flex-1 data-[state=active]:lg:overflow-y-auto"
        >
          <LagerVerlauf
            lagerortId={lagerort?.id}
            artikel={verlaufVon}
            onArtikelWeg={() => {
              setVerlaufVon(null)
            }}
          />
        </ReiterInhalt>
        <ReiterInhalt
          value="bestellen"
          className="pt-4 data-[state=active]:lg:min-h-0 data-[state=active]:lg:flex-1 data-[state=active]:lg:overflow-y-auto"
        >
          <LagerBestellliste />
        </ReiterInhalt>
        <ReiterInhalt
          value="alt"
          className="pt-4 data-[state=active]:lg:min-h-0 data-[state=active]:lg:flex-1 data-[state=active]:lg:overflow-y-auto"
        >
          <AltesLager />
        </ReiterInhalt>
        <ReiterInhalt
          value="neu"
          className="flex flex-col gap-3 pt-3 data-[state=active]:lg:min-h-0 data-[state=active]:lg:flex-1"
        >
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
          ) : schmal ? (
            <LagerHandy
              zeilen={alle}
              bereichText={bereiche.text}
              startPlatz={startPlatz}
              onBuchen={(z, art) => {
                setBuchenArt(art)
                setBuchen(z)
              }}
              onEinlagern={einlagern}
            />
          ) : (
            <div className="flex flex-col gap-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              {LAGER_PLANUNG && (
                <div ref={bild} className="flex scroll-mt-4 flex-col gap-3 lg:min-h-0">
                  <div className="lg:min-h-0 lg:flex-[3] [&>figure]:h-full">
                    <Suspense fallback={<div className="bg-surface-2 h-72 rounded-xl border sm:h-96 lg:h-full" />}>
                      <Lager3dAnsicht
                        codes={leuchten}
                        leise={leise}
                        fuellung={fuellung}
                        onWahl={waehleImBild}
                        className="h-72 sm:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
                      />
                    </Suspense>
                  </div>
                  <div className="bg-surface min-w-0 rounded-xl border p-3 lg:min-h-0 lg:flex-[2] lg:overflow-y-auto">
                    {seitenteil}
                  </div>
                </div>
              )}
              <div className="flex min-w-0 flex-col gap-2 lg:min-h-0">
                <LagerKennzahlen zeilen={alle} preise={preise} filter={filter} onFilter={setFilter} />
                <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
                  <Suchfeld
                    className="xl:w-44 xl:shrink-0"
                    beschriftung={t('einkauf.lager.suche')}
                    value={suche}
                    onChange={(e) => {
                      setSuche(e.target.value)
                    }}
                  />
                  <div className="min-w-0 xl:flex-1 sm:[&>div]:flex-nowrap sm:[&>div]:overflow-x-auto">
                    <Filterchips
                      einzeln
                      beschriftung={t('lagerSeite.spalte.bereich')}
                      optionen={[
                        { wert: '', text: t('lagerSeite.alleBereiche'), anzahl: alle.length },
                        ...bereiche.werte.map((b) => ({
                          wert: b.schluessel,
                          text: bereiche.text(b.schluessel),
                          anzahl: anzahlBereich(b.schluessel),
                        })),
                      ]}
                      gewaehlt={[bereich ?? '']}
                      onChange={(w) => {
                        const b = w[0] || null
                        if (b) setGewaehlt(null)
                        setBereich(b)
                      }}
                    />
                  </div>
                </div>
                {/* Nur die Tabelle scrollt, ihr Kopf bleibt stehen. */}
                <div className="min-w-0 lg:min-h-0 lg:flex-1 [&_td]:px-2 [&_th]:px-2 lg:[&_thead]:sticky lg:[&_thead]:top-0 lg:[&_thead]:z-10 lg:[&>div]:h-full lg:[&>div>div]:h-full lg:[&>div>div]:overflow-auto">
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
                      preise={preise}
                      sortieren={!s}
                      onVerlauf={(z) => {
                        setVerlaufVon({ id: z.artikel_id, name: z.artikel })
                        setAnsicht('verlauf')
                      }}
                      onBuchen={oeffne}
                      onZeigen={zeigeImBild}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </ReiterInhalt>
      </Reiter>
      {buchen && lagerort && (
        <LagerBuchenDialog
          einfach
          lagerortId={lagerort.id}
          zeile={buchen === 'neu' ? null : buchen}
          startArt={buchen === 'neu' ? 'eingang' : buchenArt}
          startPlatz={buchen === 'neu' ? (vorgabe?.platz ?? '') : ''}
          startBereich={buchen === 'neu' ? (vorgabe?.bereich ?? '') : ''}
          onSchliessen={() => {
            setBuchen(null)
            setBuchenArt('eingang')
          }}
        />
      )}
      {akte && !buchen && lagerort && (
        <LagerArtikelAkte
          zeile={akte}
          lagerortId={lagerort.id}
          bereichText={bereiche.text}
          platzText={akteCode.length === 1 ? (ZONEN.find((x) => x.code === akteCode[0])?.text[sprache] ?? null) : null}
          preise={preise}
          onBuchen={(art) => {
            setBuchenArt(art)
            setBuchen(akte)
          }}
          onVerlauf={() => {
            setVerlaufVon({ id: akte.artikel_id, name: akte.artikel })
            setAnsicht('verlauf')
            setAkteId(null)
          }}
          onZeigen={
            akteCode.length === 1 && akteCode[0]
              ? () => {
                  const c = akteCode[0]
                  setAkteId(null)
                  if (c) zeigeImBild(c)
                }
              : null
          }
          onSchliessen={() => {
            setAkteId(null)
          }}
        />
      )}
      {greifer && (
        <GreiferzettelDialog
          ziel={greifer}
          onSchliessen={() => {
            setGreifer(null)
            if (greiferVonLink) window.history.back()
            else window.history.replaceState(null, '', '#/stock')
          }}
        />
      )}
      {inventur && lagerort && (
        <InventurDialog
          lagerortId={lagerort.id}
          zeilen={alle}
          onSchliessen={() => {
            setInventur(false)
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
