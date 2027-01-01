import { Building2, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useGrossprojekte } from '../hooks/useGrossprojekte'
import { inAnsicht } from '../lib/anzeige'
import { ANSICHTEN, type Ansicht } from '../types'
import { Annahmen } from './Annahmen'
import { EntscheidDialog } from './EntscheidDialog'
import { GrossprojektAkte, type AkteAktion } from './GrossprojektAkte'
import { GrossprojektDialog } from './GrossprojektDialog'
import { Auswahl } from './Auswahl'
import { GrossprojektListe } from './GrossprojektListe'
import { Pipeline } from './Pipeline'
import { ProjektSeite } from './ProjektSeite'

/** Wohin die Seite springt: Reiter und offenes Grossprojekt stehen in der Adresse. */
export interface GrossprojekteZiel {
  ansicht?: Ansicht
  projekt?: string | null
}

type Fenster = AkteAktion | 'neu' | null

/**
 * Grossprojekte (Phase 8c, PV-Magnet Entscheid 0082): vom Fund bis zum Vertrag. «Diese Woche» zum schnellen
 * Entscheiden, «In Arbeit» nach Stufe, «Später», Alle, Annahmen. Übernommene öffnen als ganze Seite,
 * die übrigen als Seitenpanel (#/contracting?projekt=…). Alles bleibt im CRM: Karte auf «Mein Tag», Glocke.
 */
export default function Grossprojekte({
  ansicht,
  projektId,
  onNavigation,
}: {
  ansicht: Ansicht
  projektId: string | null
  onNavigation: (z: GrossprojekteZiel) => void
}) {
  const { t } = useTranslation()
  const [fenster, setFenster] = useState<Fenster>(null)
  const alle = useGrossprojekte().data ?? []
  const projekt = alle.find((g) => g.id === projektId) ?? null
  const zu = () => {
    setFenster(null)
  }

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Building2} titel={t('grossprojekte.titel')} text={t('projekte.ohneDatenbank')} />
      </div>
    )
  }

  // Bewilligte öffnen als ganze Seite (Arbeit bis zum Vertrag), die anderen als Seitenpanel neben der Liste.
  if (projekt?.stand === 'bewilligt') {
    return (
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
        <ProjektSeite
          g={projekt}
          onZurueck={() => {
            // Der Knopf heisst «In Arbeit»: dorthin zurück, nicht auf die Startansicht «Diese Woche».
            onNavigation({ ansicht: 'pipeline', projekt: null })
          }}
        />
      </div>
    )
  }

  // Zahl auf dem Reiter: «Prüfen» ohne Ausgeschlossene, wie die Auswahl; Pipeline nur offene.
  const anzahl = (a: Ansicht) =>
    a === 'annahmen' || a === 'alle'
      ? null
      : alle.filter(
          (g) =>
            inAnsicht(g, a) &&
            (a !== 'pruefen' || !g.ausschluss) &&
            (a !== 'pipeline' || (g.stufe !== 'vertrag' && g.stufe !== 'verloren')),
        ).length
  const oeffnen = (id: string) => {
    onNavigation({ projekt: id })
  }

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf
        titel={t('grossprojekte.titel')}
        beschreibung={t('grossprojekte.beschreibung')}
        aktionen={
          <Button
            onClick={() => {
              setFenster('neu')
            }}
          >
            <Plus />
            {t('grossprojekte.erfassen')}
          </Button>
        }
      />
      <Reiter
        value={ansicht}
        onValueChange={(a) => {
          onNavigation({ ansicht: a as Ansicht, projekt: null })
        }}
      >
        <ReiterListe>
          {ANSICHTEN.map((a) => (
            <ReiterKnopf key={a} value={a}>
              {t(`grossprojekte.reiter.${a}`)}
              {anzahl(a) ? <span className="text-muted-foreground zahlen ml-1.5 text-xs">{anzahl(a)}</span> : null}
            </ReiterKnopf>
          ))}
        </ReiterListe>
        <ReiterInhalt value="pipeline" className="pt-4">
          <Pipeline
            onOeffnen={oeffnen}
            onNeu={() => {
              onNavigation({ ansicht: 'pruefen', projekt: null })
            }}
          />
        </ReiterInhalt>
        <ReiterInhalt value="pruefen" className="pt-4">
          <Auswahl onOeffnen={oeffnen} />
        </ReiterInhalt>
        {(['beobachten', 'alle'] as const).map((a) => (
          <ReiterInhalt key={a} value={a} className="pt-4">
            <GrossprojektListe ansicht={a} aktiveId={projektId} onOeffnen={oeffnen} />
          </ReiterInhalt>
        ))}
        <ReiterInhalt value="annahmen" className="pt-4">
          <Annahmen />
        </ReiterInhalt>
      </Reiter>

      {projektId && (
        <GrossprojektAkte
          key={projektId}
          id={projektId}
          onAktion={setFenster}
          onSchliessen={() => {
            onNavigation({ projekt: null })
          }}
        />
      )}
      {projektId && (fenster === 'verwerfen' || fenster === 'beobachten') && (
        <EntscheidDialog id={projektId} art={fenster} onSchliessen={zu} />
      )}
      {(fenster === 'neu' || (fenster === 'bearbeiten' && projekt)) && (
        <GrossprojektDialog
          grossprojekt={fenster === 'bearbeiten' ? projekt : null}
          onSchliessen={zu}
          onFertig={(id) => {
            zu()
            onNavigation({ projekt: id })
          }}
        />
      )}
    </div>
  )
}
