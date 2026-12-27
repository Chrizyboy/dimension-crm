import { CalendarRange, FileUp } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Filterchips } from '@/components/shared/Filterchips'
import { Fehlerzustand, Leerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import { usePlan } from '../hooks/usePlan'
import { PlanAufgaben } from './PlanAufgaben'
import { PlanEinspielen } from './PlanEinspielen'
import { PlanKanaele } from './PlanKanaele'
import { PlanUebersicht } from './PlanUebersicht'

const TEILE = ['uebersicht', 'aufgaben', 'kanaele'] as const
type Teil = (typeof TEILE)[number]

/** Jahr des Plans: ab Dezember schon das nächste (der Plan 2027 kommt Ende 2026). */
function planJahr(heute = new Date()): number {
  return heute.getMonth() === 11 ? heute.getFullYear() + 1 : heute.getFullYear()
}

/**
 * Reiter «Plan» im Marketing (Mandat Halora, Chris 27.12.2026): Übersicht mit Zielen und Ampel, Aufgaben nach Monat
 * (Chris und Loris zusätzlich als echte Aufgaben) sowie Kanäle und Budget. Der Plan kommt als Datei und wird hier
 * weitergeführt; Zahlen kommen aus den Leads, nichts ist geschätzt.
 */
export function Plan() {
  const { t } = useTranslation()
  const admin = hatRecht(
    useAnmeldung((z) => z.ich),
    'admin',
  )
  const jahr = planJahr()
  const plan = usePlan(jahr)
  const [teil, setTeil] = useState<Teil>('uebersicht')
  const [einspielen, setEinspielen] = useState(false)

  const knopf = admin && (
    <Button
      variant="ghost"
      onClick={() => {
        setEinspielen(true)
      }}
    >
      <FileUp />
      {t('marketingplan.einspielen.knopf')}
    </Button>
  )
  let inhalt
  if (plan.error) inhalt = <Fehlerzustand details={String(plan.error)} onNochmal={() => void plan.refetch()} />
  else if (plan.isPending) inhalt = <Skelett className="h-96" />
  else if (!plan.data)
    inhalt = (
      <Leerzustand
        icon={CalendarRange}
        titel={t('marketingplan.leer.titel', { jahr })}
        text={t(admin ? 'marketingplan.leer.text' : 'marketingplan.leer.textOhne')}
        aktion={knopf}
      />
    )
  else
    inhalt = (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Filterchips
            einzeln
            beschriftung={t('marketingplan.teil')}
            optionen={TEILE.map((x) => ({ wert: x, text: t(`marketingplan.teile.${x}`) }))}
            gewaehlt={[teil]}
            onChange={(w) => {
              const x = w[0] as Teil | undefined
              if (x) setTeil(x)
            }}
          />
          {knopf}
        </div>
        {teil === 'uebersicht' && <PlanUebersicht plan={plan.data} />}
        {teil === 'aufgaben' && <PlanAufgaben jahr={jahr} fokus={plan.data.monatsfokus ?? []} />}
        {teil === 'kanaele' && <PlanKanaele plan={plan.data} />}
      </>
    )
  return (
    <div className="flex flex-col gap-4">
      {inhalt}
      {einspielen && (
        <PlanEinspielen
          onSchliessen={() => {
            setEinspielen(false)
          }}
        />
      )}
    </div>
  )
}
