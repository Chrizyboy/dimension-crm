import type { TFunction } from 'i18next'
import { formatChf, formatDatum } from '@/lib/format'
import type { Richtwerte } from '../services/offerten'

/** Ganze Franken wie im PDF der Richtofferte («CHF 42'412»). */
const franken = (rappen: number) =>
  formatChf(Math.round(rappen / 100) * 100, { mitWaehrung: true }).replace(/\.00$/, '')

/** Text der Richtofferte-Mail (Vorgabe Abschnitt 8); ohne gespeicherte Zahlen (ältere Richtofferten) ohne Beträge. */
export function richtofferteText(
  tk: TFunction,
  d: { anrede: string; absender: string; halora: boolean; werte: Richtwerte | null },
): string {
  const w = d.werte
  return tk('mail.richtofferte.text', {
    anrede: d.anrede,
    absender: d.absender,
    uebernahme: d.halora ? tk('mail.richtofferte.uebernahme') : '',
    betraege: w
      ? tk('mail.richtofferte.betraege', {
          investition: franken(w.investition_rappen),
          von: franken(w.von_rappen),
          bis: franken(w.bis_rappen),
        })
      : '',
    terminAb: w?.termin_ab ? tk('mail.richtofferte.terminAb', { datum: formatDatum(w.termin_ab) }) : '',
  })
}
