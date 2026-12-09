import { Package } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useState } from 'react'
import { useBestellungen } from '../hooks/useEinkauf'
import { REITER, type Reiter as ReiterTyp } from '../types'

// Chris 09.12.2026: «nur noch 'Lager' links» – das Lager lebt auf der eigenen Seite (#/stock), der Reiter hier ist
// ausgeblendet (nicht gelöscht); alte Links ?reiter=lager leitet die Route dorthin um.
const SICHTBAR = REITER.filter((r) => r !== 'lager')
import { BestellAkte } from './BestellAkte'
import { Bestellen } from './Bestellen'
import { Leitstand } from './Leitstand'
import { Bestellungen } from './Bestellungen'
import { Lieferanten } from './Lieferanten'
import { MaterialProjekte } from './MaterialProjekte'

/** Navigation der Seite: Reiter, offene Bestellung und gewähltes Projekt stehen in der Adresse. */
export interface EinkaufNavigation {
  reiter?: ReiterTyp
  bestellung?: string | null
  projekt?: string | null
}

/**
 * Einkauf & Material: Leitstand (jede Bestellung in ihrem Schritt), Materialplan nach Montagetermin, Bestellen
 * (Bedarf je Lieferant gebündelt), Bestellungen, Lager Bulle und Lieferanten mit Konditionen.
 * #/purchasing?reiter=material&projekt=…&bestellung=…
 */
export default function Einkauf({
  reiter,
  bestellungId,
  projektId,
  onNavigation,
}: {
  reiter: ReiterTyp
  bestellungId: string | null
  projektId: string | null
  onNavigation: (z: EinkaufNavigation) => void
}) {
  const { t } = useTranslation()
  const entwuerfe = useBestellungen('entwuerfe')
  const [lieferantId, setLieferantId] = useState<string | null>(null)

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Package} titel={t('einkauf.titel')} text={t('projekte.ohneDatenbank')} />
      </div>
    )
  }

  const oeffnen = (id: string | null) => {
    onNavigation({ bestellung: id })
  }
  // Aus Material und Lager öffnet eine Bestellung im Reiter «Bestellungen» (nie zwei Seitenpanels übereinander).
  const zurBestellung = (id: string) => {
    onNavigation({ reiter: 'bestellungen', bestellung: id, projekt: null })
  }

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf titel={t('einkauf.titel')} beschreibung={t('einkauf.beschreibung')} />
      <Reiter
        value={reiter}
        onValueChange={(r) => {
          onNavigation({ reiter: r as ReiterTyp, bestellung: null })
        }}
      >
        <ReiterListe>
          {SICHTBAR.map((r) => (
            <ReiterKnopf key={r} value={r}>
              {t(`einkauf.reiter.${r}`)}
              {r === 'leitstand' && entwuerfe.data?.length ? (
                <span className="text-muted-foreground zahlen ml-1.5 text-xs">{entwuerfe.data.length}</span>
              ) : null}
            </ReiterKnopf>
          ))}
        </ReiterListe>
        <ReiterInhalt value="leitstand" className="pt-4">
          <Leitstand
            onBestellung={oeffnen}
            onBestellen={(l) => {
              setLieferantId(l)
              onNavigation({ reiter: 'bestellen', bestellung: null })
            }}
            onMaterialplan={() => {
              onNavigation({ reiter: 'material', bestellung: null })
            }}
            onListe={() => {
              onNavigation({ reiter: 'bestellungen', bestellung: null })
            }}
          />
        </ReiterInhalt>
        <ReiterInhalt value="bestellen" className="pt-4">
          <Bestellen
            lieferantId={lieferantId}
            onBestellung={zurBestellung}
            onProjekt={(p) => {
              onNavigation({ reiter: 'material', projekt: p, bestellung: null })
            }}
          />
        </ReiterInhalt>
        <ReiterInhalt value="bestellungen" className="pt-4">
          <Bestellungen aktiveId={bestellungId} onOeffnen={oeffnen} />
        </ReiterInhalt>
        <ReiterInhalt value="material" className="pt-4">
          <MaterialProjekte
            projektId={projektId}
            onProjekt={(p) => {
              onNavigation({ projekt: p })
            }}
            onBestellung={zurBestellung}
          />
        </ReiterInhalt>
        <ReiterInhalt value="lieferanten" className="pt-4">
          <Lieferanten />
        </ReiterInhalt>
      </Reiter>
      {bestellungId && (
        <BestellAkte
          key={bestellungId}
          id={bestellungId}
          onSchliessen={() => {
            oeffnen(null)
          }}
        />
      )}
    </div>
  )
}
