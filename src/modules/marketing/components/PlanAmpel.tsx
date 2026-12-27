import { CircleCheck, CircleDashed, CircleX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { solarguideAmpel, type PlanDaten, type PlanKosten, type PlanZahl, type Regel } from '../lib/plan'

/** Ein Zeichen je Regel: erfüllt, nicht erfüllt oder noch offen. */
function Zeichen({ r }: { r: Regel }) {
  if (r === true) return <CircleCheck className="text-ok size-4 shrink-0" aria-hidden="true" />
  if (r === false) return <CircleX className="text-bad size-4 shrink-0" aria-hidden="true" />
  return <CircleDashed className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
}

/** Ampel «Solarguide senken?»: grün nur, wenn alle drei Regeln des Plans erfüllt sind. Nur ein Hinweis für Chris. */
export function PlanAmpel({
  plan,
  zahlen,
  kosten,
  monat,
}: {
  plan: PlanDaten
  zahlen: readonly PlanZahl[]
  kosten: readonly PlanKosten[] | null
  monat: number
}) {
  const { t } = useTranslation()
  const a = solarguideAmpel(zahlen, kosten, plan, monat)
  const texte = plan.ziele.regel_solarguide_senken
  const regeln: { r: Regel; text: string }[] = [
    { r: a.ziel, text: texte[0] ?? t('marketingplan.ampel.regel1') },
    { r: a.kosten, text: texte[1] ?? t('marketingplan.ampel.regel2') },
    { r: a.termin, text: texte[2] ?? t('marketingplan.ampel.regel3') },
  ]
  return (
    <Karte>
      <KarteKopf>
        <KarteTitel className="flex items-center gap-2">
          {t('marketingplan.ampel.titel')}
          <Badge ton={a.gruen ? 'ok' : 'neutral'}>
            {t(a.gruen ? 'marketingplan.ampel.ja' : 'marketingplan.ampel.nochNicht')}
          </Badge>
        </KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-2">
        <ul className="flex flex-col gap-2 text-sm">
          {regeln.map((x, i) => (
            <li key={i} className="flex items-start gap-2">
              <Zeichen r={x.r} />
              <span>
                {x.text}
                {x.r === null && <span className="text-muted-foreground"> ({t('marketingplan.ampel.offen')})</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-xs">{t('marketingplan.ampel.hinweis')}</p>
      </KarteInhalt>
    </Karte>
  )
}
