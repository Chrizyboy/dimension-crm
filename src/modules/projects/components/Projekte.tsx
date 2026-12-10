import { HardHat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe, reiterWieAlt } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { REITER_V234, type AkteReiter, type Reiter as ReiterTyp } from '../types'
import { Abwesenheiten } from './Abwesenheiten'
import { Bewilligungen } from './Bewilligungen'
import { Leitstand } from './Leitstand'
import { MeineWoche } from './MeineWoche'
import { ProjektSeite } from './ProjektSeite'
import { ProjektListe } from './ProjektListe'
import { SubunternehmerListe } from './SubunternehmerListe'
import { Zeitplan } from './Zeitplan'

/** Navigation der Seite: Reiter, offenes Projekt und Reiter der Akte stehen in der Adresse. */
export interface ProjekteNavigation {
  reiter?: ReiterTyp
  projekt?: string | null
  akte?: AkteReiter
}

/**
 * Projekte & Montage (V233 «Bauplanung»), neu gedacht (Entscheid 0048): Leitstand nach Phase, Meine Woche,
 * Zeitplan, Bewilligungen, alle Projekte, Subunternehmer und Abwesenheiten. Ein Projekt öffnet sich als ganze
 * Seite (#/projects?projekt=…&akte=fahrplan), «zurück» führt zum Reiter, von dem man kam.
 */
export default function Projekte({
  reiter,
  projektId,
  akte,
  onNavigation,
}: {
  reiter: ReiterTyp
  projektId: string | null
  akte: AkteReiter
  onNavigation: (z: ProjekteNavigation) => void
}) {
  const { t } = useTranslation()

  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={HardHat} titel={t('projekte.titel')} text={t('projekte.ohneDatenbank')} />
      </div>
    )
  }

  const oeffnen = (id: string | null) => {
    onNavigation({ projekt: id })
  }

  if (projektId)
    return (
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
        <ProjektSeite
          key={projektId}
          id={projektId}
          reiter={akte}
          onReiter={(a) => {
            onNavigation({ akte: a })
          }}
          onZurueck={() => {
            oeffnen(null)
          }}
        />
      </div>
    )

  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf titel={t('projekte.titel')} beschreibung={t('projekte.beschreibung')} />
      <Reiter
        value={reiter}
        onValueChange={(r) => {
          onNavigation({ reiter: r as ReiterTyp, projekt: null })
        }}
      >
        {/* Reiter wie V234: Bauplanung, Zeitplanung, Bewilligungen; die übrigen öffnen nur Links. */}
        <ReiterListe>
          {reiterWieAlt(REITER_V234, reiter).map((r) => (
            <ReiterKnopf key={r} value={r}>
              {r === 'leitstand' || r === 'zeitplan' ? t(`projekte.reiterV234.${r}`) : t(`projekte.reiter.${r}`)}
            </ReiterKnopf>
          ))}
        </ReiterListe>
        <ReiterInhalt value="leitstand" className="pt-4">
          <Leitstand aktiveId={projektId} onOeffnen={oeffnen} />
        </ReiterInhalt>
        <ReiterInhalt value="woche" className="pt-4">
          <MeineWoche onOeffnen={oeffnen} />
        </ReiterInhalt>
        <ReiterInhalt value="zeitplan" className="pt-4">
          <Zeitplan />
        </ReiterInhalt>
        <ReiterInhalt value="bewilligungen" className="pt-4">
          <Bewilligungen onOeffnen={oeffnen} />
        </ReiterInhalt>
        <ReiterInhalt value="alle" className="pt-4">
          <ProjektListe aktiveId={projektId} onOeffnen={oeffnen} />
        </ReiterInhalt>
        <ReiterInhalt value="subunternehmer" className="pt-4">
          <SubunternehmerListe />
        </ReiterInhalt>
        <ReiterInhalt value="abwesenheiten" className="pt-4">
          <Abwesenheiten />
        </ReiterInhalt>
      </Reiter>
    </div>
  )
}
