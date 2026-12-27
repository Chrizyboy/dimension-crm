import { useTranslation } from 'react-i18next'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { formatChf } from '@/lib/format'
import { useAuswahl } from '@/hooks/useAuswahl'
import { useAnmeldung } from '@/stores/anmeldung'
import { usePlanKosten, usePlanZahlen } from '../hooks/usePlan'
import {
  GEKAUFT,
  anfragenJeMonat,
  jeAuftrag,
  kostenJeHerkunft,
  summe,
  type PlanDaten,
  type PlanZahl,
} from '../lib/plan'
import { kostenSichtbar } from '../lib/rechte'
import { PlanAmpel } from './PlanAmpel'
import { PlanDiagramm } from './PlanDiagramm'
import { PlanJahresplan } from './PlanJahresplan'

/** Zahlen-Kacheln; anders als im Leitstand bleiben Nullen stehen, weil «0 von Ziel 4» hier die Aussage ist. */
function Kacheln({ zahlen }: { zahlen: { id: string; wert: number | string; text: string; zusatz?: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {zahlen.map((z) => (
        <li key={z.id} className="glas flex flex-col rounded-xl px-3 py-2">
          <span className="zahlen font-display text-xl font-semibold">{z.wert}</span>
          <span className="text-muted-foreground text-xs">{z.text}</span>
          {z.zusatz && <span className="text-foreground text-xs font-medium">{z.zusatz}</span>}
        </li>
      ))}
    </ul>
  )
}

/** Kennzahlen eines Zeitraums aus den Zeilen. */
function zahlenFuer(zeilen: readonly PlanZahl[], ziel: number) {
  const sg = summe(zeilen, 'anfragen', (z) => GEKAUFT.has(z.code))
  const eigene = summe(zeilen, 'anfragen', (z) => !GEKAUFT.has(z.code))
  return {
    sg,
    eigene,
    ziel,
    anteil: sg + eigene > 0 ? Math.round((eigene / (sg + eigene)) * 100) : 0,
    termine: summe(zeilen, 'termine'),
    offerten: summe(zeilen, 'offerten'),
    auftraege: summe(zeilen, 'auftraege'),
  }
}

/**
 * Übersicht des Plans: Kennzahlen des Monats und des Jahres, Diagramm Solarguide-Plan, Ziel eigene und tatsächlich,
 * Ampel «Solarguide senken?», Kosten pro Auftrag je Herkunft (nur mit Recht Preise/Finanzen) und Jahresplan.
 */
export function PlanUebersicht({ plan }: { plan: PlanDaten }) {
  const { t, i18n } = useTranslation()
  const darf = kostenSichtbar(useAnmeldung((z) => z.ich))
  const zahlen = usePlanZahlen(plan.jahr)
  const kosten = usePlanKosten(plan.jahr, darf)
  const herkunft = useAuswahl('herkunft')
  const heute = new Date()
  const monat = plan.jahr === heute.getFullYear() ? heute.getMonth() + 1 : plan.jahr < heute.getFullYear() ? 12 : 1
  const z = zahlen.data ?? []
  const ziele = plan.ziele.eigene_anfragen_ziel_pro_monat
  const imMonat = zahlenFuer(
    z.filter((x) => x.monat === monat),
    ziele[monat - 1] ?? 0,
  )
  const imJahr = zahlenFuer(
    z.filter((x) => x.monat <= monat),
    ziele.slice(0, monat).reduce((s, x) => s + x, 0),
  )
  const kacheln = (k: ReturnType<typeof zahlenFuer>, id: string) => [
    { id: `${id}-sg`, wert: k.sg, text: t('marketingplan.zahl.solarguide') },
    {
      id: `${id}-eigene`,
      wert: k.eigene,
      text: t('marketingplan.zahl.eigene'),
      zusatz: t('marketingplan.zahl.ziel', { ziel: k.ziel }),
    },
    { id: `${id}-anteil`, wert: `${String(k.anteil)} %`, text: t('marketingplan.zahl.anteil') },
    { id: `${id}-termine`, wert: k.termine, text: t('marketingplan.zahl.termine') },
    { id: `${id}-offerten`, wert: k.offerten, text: t('marketingplan.zahl.offerten') },
    { id: `${id}-auftraege`, wert: k.auftraege, text: t('marketingplan.zahl.auftraege') },
  ]
  const jeCode = kosten.data ? kostenJeHerkunft(kosten.data, plan.budget.posten) : null
  const codes = [...new Set([...z.map((x) => x.code), ...(jeCode ? jeCode.keys() : [])])].sort()
  const kostenGesamt = jeCode ? [...jeCode.values()].reduce((s, x) => s + x, 0) : 0
  const gesamtJeAuftrag = jeAuftrag(kostenGesamt, summe(z, 'auftraege'))
  const monatName = new Date(plan.jahr, monat - 1, 1).toLocaleDateString(i18n.language === 'fr' ? 'fr-CH' : 'de-CH', {
    month: 'long',
  })

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2" aria-label={t('marketingplan.monat', { monat: monatName })}>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {t('marketingplan.monat', { monat: monatName })}
        </h3>
        <Kacheln zahlen={kacheln(imMonat, 'm')} />
      </section>
      <section className="flex flex-col gap-2" aria-label={t('marketingplan.jahr', { jahr: plan.jahr })}>
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {t('marketingplan.jahr', { jahr: plan.jahr })}
        </h3>
        <Kacheln zahlen={kacheln(imJahr, 'j')} />
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PlanDiagramm plan={plan} tatsaechlich={anfragenJeMonat(z).eigene} bisMonat={zahlen.data ? monat : 0} />
        <PlanAmpel plan={plan} zahlen={z} kosten={kosten.data ?? null} monat={monat} />
      </div>
      {darf && (
        <Karte>
          <KarteKopf>
            <KarteTitel>{t('marketingplan.jeAuftrag.titel')}</KarteTitel>
          </KarteKopf>
          <KarteInhalt className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground text-left text-xs">
                <tr>
                  <th className="py-1 font-medium">{t('marketingplan.jeAuftrag.herkunft')}</th>
                  <th className="py-1 text-right font-medium">{t('marketingplan.zahl.anfragenKurz')}</th>
                  <th className="py-1 text-right font-medium">{t('marketingplan.zahl.auftraege')}</th>
                  <th className="py-1 text-right font-medium">{t('marketingplan.jeAuftrag.kosten')}</th>
                  <th className="py-1 text-right font-medium">{t('marketingplan.jeAuftrag.jeAuftrag')}</th>
                </tr>
              </thead>
              <tbody className="zahlen divide-y">
                {codes.map((c) => {
                  const k = jeCode?.get(c) ?? 0
                  const a = summe(z, 'auftraege', (x) => x.code === c)
                  const j = jeAuftrag(k, a)
                  return (
                    <tr key={c}>
                      <td className="py-1.5">
                        {c === 'ohne' || c === 'sonstiges' ? t(`marketingplan.jeAuftrag.${c}`) : herkunft.text(c) || c}
                      </td>
                      <td className="py-1.5 text-right">{summe(z, 'anfragen', (x) => x.code === c)}</td>
                      <td className="py-1.5 text-right">{a}</td>
                      <td className="py-1.5 text-right">{k ? formatChf(k) : '–'}</td>
                      <td className="py-1.5 text-right">{j === null ? '–' : formatChf(j)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="zahlen font-semibold">
                <tr>
                  <td className="pt-2">{t('marketingplan.jeAuftrag.gesamt')}</td>
                  <td className="pt-2 text-right">{summe(z, 'anfragen')}</td>
                  <td className="pt-2 text-right">{summe(z, 'auftraege')}</td>
                  <td className="pt-2 text-right">{formatChf(kostenGesamt)}</td>
                  <td className="pt-2 text-right">{gesamtJeAuftrag === null ? '–' : formatChf(gesamtJeAuftrag)}</td>
                </tr>
              </tfoot>
            </table>
          </KarteInhalt>
        </Karte>
      )}
      <PlanJahresplan plan={plan} />
    </div>
  )
}
