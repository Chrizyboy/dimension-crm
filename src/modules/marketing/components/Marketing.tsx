import { Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Seitenkopf } from '@/components/shared/Seitenkopf'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Reiter, ReiterInhalt, ReiterKnopf, ReiterListe, reiterWieAlt } from '@/components/ui/reiter'
import { supabase } from '@/services/supabase'
import { useAnmeldung } from '@/stores/anmeldung'
import { kostenSichtbar } from '../lib/rechte'
import { SOCIAL_BOARD } from '../lib/zusaetze'
import { ANSICHTEN, REITER_V234, type Ansicht, type ZielFilter } from '../types'
import { Anschreiben } from './Anschreiben'
import { Kalender } from './Kalender'
import { KampagneAkte } from './KampagneAkte'
import { KampagnenListe } from './KampagnenListe'
import { Mediathek } from './Mediathek'
import { Empfehlungen } from './Empfehlungen'
import { NewsletterSeite } from './NewsletterSeite'
import { NewsletterV234 } from './NewsletterV234'
import { Social } from './Social'
import { SocialV234 } from './SocialV234'
import { Uebersicht } from './Uebersicht'
import { Vorlagen } from './Vorlagen'
import { Plan } from './Plan'
import { Werbung } from './Werbung'
import { useMandat } from '@/stores/mandat'

/**
 * Marketing (Phase 11, vollständig Entscheid 0056). Reiter wie V234: Kunden anschreiben, Social Media, Newsletter;
 * ausgeblendet, aber über Links erreichbar: Übersicht je Rolle, Kalender, Kampagnen, Messen & Events,
 * Kunden anschreiben, Social Media, Newsletter, Mediathek und Vorlagen. Alles, was nach aussen geht, braucht eine
 * Freigabe (Regel 6). #/marketing?ansicht=…&kampagne=…
 */
export default function Marketing({
  ansicht,
  onAnsicht,
  anlage,
  kampagne,
  onKampagne,
}: {
  ansicht: Ansicht
  onAnsicht: (a: Ansicht) => void
  anlage?: ZielFilter['anlage']
  /** Offene Kampagnen-Akte («neu» für eine neue). */
  kampagne?: string
  onKampagne: (id: string | null) => void
}) {
  const { t } = useTranslation()
  const darfKosten = kostenSichtbar(useAnmeldung((z) => z.ich))
  const halora = useMandat((z) => z.aktiv) === 'halora'
  if (!supabase) {
    return (
      <div className="mx-auto w-full max-w-[110rem] px-4 py-6 sm:px-6">
        <Leerzustand icon={Megaphone} titel={t('marketing.titel')} text={t('projekte.ohneDatenbank')} />
      </div>
    )
  }
  const inhalt: Record<Ansicht, React.ReactNode> = {
    uebersicht: <Uebersicht onAnsicht={onAnsicht} />,
    kalender: <Kalender onAnsicht={onAnsicht} />,
    kampagnen: <KampagnenListe onOeffnen={onKampagne} />,
    messen: <KampagnenListe nurMessen onOeffnen={onKampagne} />,
    anschreiben: <Anschreiben {...(anlage ? { anlage } : {})} />,
    social: SOCIAL_BOARD ? <Social /> : <SocialV234 />,
    newsletter: SOCIAL_BOARD ? <NewsletterSeite /> : <NewsletterV234 onAnsicht={onAnsicht} />,
    empfehlungen: <Empfehlungen />,
    mediathek: <Mediathek />,
    vorlagen: <Vorlagen />,
    werbung: <Werbung />,
    plan: <Plan />,
  }
  // «Werbung» zeigt Kosten: nur, wer Werbekosten sehen darf (wie die Datenbank).
  // «Plan» (Marketingplan, Chris 27.12.2026) gibt es nur im Mandat Halora.
  const reiter = REITER_V234.filter((a) => (a !== 'werbung' || darfKosten) && (a !== 'plan' || halora))
  return (
    <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-5 px-4 py-6 sm:px-6">
      <Seitenkopf titel={t('marketing.titel')} beschreibung={t('marketing.beschreibung')} />
      <Reiter
        value={ansicht}
        onValueChange={(a) => {
          onAnsicht(a as Ansicht)
        }}
      >
        <ReiterListe className="wischzeile max-w-full overflow-x-auto">
          {reiterWieAlt(reiter, ansicht).map((a) => (
            <ReiterKnopf key={a} value={a}>
              {t(`marketing.ansicht.${a}`)}
            </ReiterKnopf>
          ))}
        </ReiterListe>
        {ANSICHTEN.map((a) => (
          <ReiterInhalt key={a} value={a} className="pt-4">
            {ansicht === a && inhalt[a]}
          </ReiterInhalt>
        ))}
      </Reiter>
      {kampagne && (
        <KampagneAkte
          key={kampagne}
          id={kampagne}
          {...(kampagne === 'neu' && ansicht === 'messen' ? { vorlage: { art: 'messe' as const } } : {})}
          onOeffnen={onKampagne}
          onSchliessen={() => {
            onKampagne(null)
          }}
        />
      )}
    </div>
  )
}
