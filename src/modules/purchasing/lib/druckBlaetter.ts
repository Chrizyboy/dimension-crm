import type { TFunction } from 'i18next'
import type { ListenBlatt } from '../services/listePdf'
import type { GreiferZeile } from '../types'
import { formatMenge } from './anzeige'
import type { RuestZeile } from './lagerTypen'

const sprache = (s: string): 'de' | 'fr' => (s === 'fr' ? 'fr' : 'de')

/** Greiferzettel auf Papier: nach Lagerplatz, Kästchen «Gegriffen» und «Stimmt nicht» zum Abhaken. */
export function greiferzettelBlatt(t: TFunction, lang: string, titel: string, zeilen: GreiferZeile[]): ListenBlatt {
  return {
    titel: t('greifer.titel'),
    untertitel: titel,
    sprache: sprache(lang),
    fuss: `${t('greifer.visum')} ______________________`,
    spalten: [
      { titel: t('greifer.platz'), breite: 46, mono: true, fett: true },
      { titel: t('greifer.nummer'), breite: 70, mono: true },
      { titel: t('greifer.artikel'), breite: 147 },
      { titel: t('greifer.menge'), breite: 54, rechts: true, fett: true },
      { titel: t('greifer.frei'), breite: 40, rechts: true },
      { titel: t('greifer.bestellen'), breite: 46, rechts: true },
      { titel: t('greifer.gegriffen'), breite: 44, kaestchen: true },
      { titel: t('greifer.stimmtNicht'), breite: 48, kaestchen: true },
    ],
    zeilen: zeilen.map((z) => [
      z.lagerplatz ?? '–',
      z.artikelnummer ?? '–',
      z.artikel ?? z.bezeichnung,
      `${formatMenge(z.menge)} ${z.einheit}`,
      z.artikel_id ? formatMenge(z.frei + z.reserviert) : '–',
      z.zu_bestellen > 0 ? formatMenge(z.zu_bestellen) : '–',
      '',
      '',
    ]),
  }
}

/** Stückliste auf Papier: Bestand, Entnahme, was bleibt, «Gezählt» zum Eintragen und Kästchen zum Abhaken. */
export function stuecklisteBlatt(
  t: TFunction,
  lang: string,
  titel: string,
  zeilen: RuestZeile[],
  mengen: number[],
  bestaende: (number | null)[],
): ListenBlatt {
  return {
    titel: t('einkauf.ruest.druckTitel'),
    untertitel: titel,
    sprache: sprache(lang),
    fuss: `${t('einkauf.ruest.visum')} ______________________`,
    spalten: [
      { titel: t('einkauf.lager.platz'), breite: 46, mono: true, fett: true },
      { titel: t('einkauf.lager.artikelnummer'), breite: 70, mono: true },
      { titel: t('einkauf.lager.artikel'), breite: 150 },
      { titel: t('einkauf.ruest.bestand'), breite: 50, rechts: true },
      { titel: t('einkauf.ruest.menge'), breite: 54, rechts: true, fett: true },
      { titel: t('einkauf.ruest.bleibt'), breite: 40, rechts: true },
      { titel: t('einkauf.ruest.gezaehlt'), breite: 45 },
      { titel: t('einkauf.ruest.geruestet'), breite: 40, kaestchen: true },
    ],
    zeilen: zeilen.map((z, i) => {
      const bestand = bestaende[i]
      const menge = mengen[i] ?? 0
      return [
        z.lagerplatz ?? '–',
        z.artikelnummer ?? '–',
        z.bezeichnung,
        bestand === null || bestand === undefined ? '–' : `${formatMenge(bestand)} ${z.einheit}`,
        `${formatMenge(menge)} ${z.einheit}`,
        bestand === null || bestand === undefined ? '–' : formatMenge(Math.max(0, bestand - menge)),
        '____',
        '',
      ]
    }),
  }
}

/** Dateiname ohne Zeichen, die Windows nicht mag. */
export function dateiname(...teile: (string | null | undefined)[]): string {
  return `${teile
    .filter(Boolean)
    .join(' ')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()}.pdf`
}
