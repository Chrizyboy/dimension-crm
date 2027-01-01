import { useTranslation } from 'react-i18next'
import { AkteAbschnitt } from '@/components/shared/AkteAbschnitt'
import { Badge } from '@/components/ui/badge'
import { formatChf, formatDatum } from '@/lib/format'
import { blockSumme, type RoErgebnis, type RoVariante, type Text } from '../lib/richtofferte'
import type { EturnityPreise, Preisquelle } from '../lib/richtoffertePreisquelle'

/**
 * Ergebnis für Andy: Investition, Kontrolle CHF/kWp, Varianten A/B/C, Richtpreise (Klima, Wärmepumpe, Dach), alle
 * Positionen mit «Warum», Hinweise und Preisquellen.
 */
export function RichtofferteErgebnis({
  r,
  quellen,
  varianten = [],
}: {
  r: RoErgebnis
  quellen: EturnityPreise
  varianten?: RoVariante[]
}) {
  const { t } = useTranslation()
  const tx = (x: Text) => t(x.k, x.w ?? {})
  const k = (x: string, w?: Record<string, unknown>) => t(`offerten.ro.ergebnis.${x}`, w ?? {})
  const eintraege = Object.entries(quellen.quellen).filter((x): x is [string, Preisquelle] => x[1] !== undefined)
  const werte = eintraege.map(([, q]) => q)
  const ausEturnity = werte.filter((q) => q.art !== 'richtwert').length
  const quelleText = (q: Preisquelle) =>
    q.art === 'preisliste'
      ? k('quellePreisliste', { name: q.name })
      : q.art === 'offerte'
        ? k('quelleOfferte', { nummer: q.name, datum: q.datum ? formatDatum(q.datum) : '' })
        : k('quelleRichtwert')

  return (
    <AkteAbschnitt titel={k('titel')}>
      <div className="bg-muted flex flex-wrap items-end justify-between gap-3 rounded-lg p-3">
        <div>
          <p className="text-muted-foreground text-xs">{k('investition')}</p>
          <p className="zahlen text-2xl font-semibold">{formatChf(r.investitionRappen, { mitWaehrung: true })}</p>
          <p className="text-muted-foreground text-xs">
            {k('bandbreite', {
              von: formatChf(r.bandbreite[0], { mitWaehrung: true }),
              bis: formatChf(r.bandbreite[1], { mitWaehrung: true }),
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {r.kwp > 0 && <Badge>{`${r.kwp} kWp · ${r.module} ${k('module')}`}</Badge>}
          {r.speicherKwh > 0 && <Badge>{`${r.speicherKwh} kWh`}</Badge>}
          {r.chfProKwp !== null && (
            <Badge ton={r.kontrolleOk ? 'ok' : 'warnung'}>{k('kontrolle', { chf: r.chfProKwp })}</Badge>
          )}
        </div>
      </div>

      {varianten.length > 1 && (
        <div className="mt-3">
          <h3 className="pb-1 text-sm font-medium">{k('varianten')}</h3>
          <ul className="grid gap-2 sm:grid-cols-3">
            {varianten.map((v, i) => (
              <li
                key={v.k}
                className={`rounded-md border p-2 text-sm ${i === varianten.length - 1 ? 'border-ok border-2' : ''}`}
              >
                <span className="font-medium">
                  {v.k} · {tx(v.titel)}
                </span>
                <span className="zahlen block text-base font-semibold">
                  {formatChf(v.ergebnis.investitionRappen, { mitWaehrung: true })}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {k('varianteInkl', { betrag: formatChf(v.ergebnis.inklRappen, { mitWaehrung: true }) })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.optionen.some((o) => o.richtwert) && (
        <div className="mt-3">
          <h3 className="pb-1 text-sm font-medium">{k('richtwerte')}</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {r.optionen
              .filter((o) => o.richtwert)
              .map((o) => (
                <li key={o.text.k} className="flex justify-between gap-3 border-b py-1">
                  <span>{tx(o.text)}</span>
                  <span className="zahlen whitespace-nowrap">
                    {o.ab ? k('ab') : ''}
                    {formatChf(o.vonRappen, { mitWaehrung: true })}
                    {o.bisRappen ? ` – ${formatChf(o.bisRappen, { mitWaehrung: true })}` : ''}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {r.hinweise.length > 0 && (
        <ul className="bg-warn-soft text-warn mt-3 flex flex-col gap-1 rounded-md p-3 text-sm">
          {r.hinweise.map((h) => (
            <li key={h.k}>{tx(h)}</li>
          ))}
        </ul>
      )}

      <table className="mt-3 w-full text-sm">
        <tbody>
          {r.bloecke.map((b) => (
            <BlockZeilen key={b.art} titel={tx(b.titel)} summe={blockSumme(b)}>
              {b.positionen.map((x, i) => (
                <tr key={i} className="border-b align-top">
                  <td className="py-1.5 pr-3">
                    {tx(x.text)}
                    {x.warum && <span className="text-muted-foreground block text-xs">{tx(x.warum)}</span>}
                  </td>
                  <td className="zahlen py-1.5 text-right whitespace-nowrap">{formatChf(x.rappen)}</td>
                </tr>
              ))}
            </BlockZeilen>
          ))}
          <tr className="font-medium">
            <td className="pt-2">{k('totalExkl')}</td>
            <td className="zahlen pt-2 text-right">{formatChf(r.exklRappen)}</td>
          </tr>
          <tr>
            <td>{k('mwst')}</td>
            <td className="zahlen text-right">{formatChf(r.mwstRappen)}</td>
          </tr>
          <tr className="font-medium">
            <td>{k('totalInkl')}</td>
            <td className="zahlen text-right">{formatChf(r.inklRappen)}</td>
          </tr>
          {r.eivRappen > 0 && (
            <tr className="text-ok">
              <td>{k('eiv')}</td>
              <td className="zahlen text-right">− {formatChf(r.eivRappen)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <details className="mt-3 text-sm">
        <summary className="text-muted-foreground cursor-pointer">
          {k('preise', {
            eturnity: ausEturnity,
            alle: werte.length,
            offerten: quellen.anzahlOfferten,
            artikel: quellen.anzahlArtikel,
          })}
        </summary>
        <ul className="mt-2 flex flex-col gap-1">
          {eintraege.map(([schluessel, q]) => (
            <li key={schluessel} className="flex justify-between gap-3">
              <span>{schluessel.startsWith('wr:') ? schluessel.slice(3) : t(`offerten.ro.preis.${schluessel}`)}</span>
              <span className={q.art === 'richtwert' ? 'text-warn' : 'text-muted-foreground'}>{quelleText(q)}</span>
            </li>
          ))}
        </ul>
      </details>
    </AkteAbschnitt>
  )
}

function BlockZeilen({ titel, summe, children }: { titel: string; summe: number; children: React.ReactNode }) {
  return (
    <>
      <tr className="border-foreground border-t-2 font-medium">
        <td className="pt-2 pb-1">{titel}</td>
        <td className="zahlen pt-2 pb-1 text-right">{formatChf(summe)}</td>
      </tr>
      {children}
    </>
  )
}
