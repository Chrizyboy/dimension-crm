import type { TFunction } from 'i18next'
import type { ListenBlatt } from '../services/listePdf'
import type { GreiferZeile } from '../types'
import { formatDatum } from '@/lib/format'
import { formatMenge } from './anzeige'
import { greiferTeile, greifMenge } from './greifer'
import type { RuestZeile } from './lagerTypen'

const sprache = (s: string): 'de' | 'fr' => (s === 'fr' ? 'fr' : 'de')

/**
 * Greiferzettel auf Papier, getrennt wie am Bildschirm: «Aus dem Lager» nach Platz mit «Gezählt» (bei 10 oder weniger)
 * und «Gegriffen», darunter «Zu bestellen» mit «Eingetroffen» zum Abhaken.
 */
export function greiferzettelBlatt(t: TFunction, lang: string, titel: string, zeilen: GreiferZeile[]): ListenBlatt {
  const { greifen, bestellen } = greiferTeile(zeilen)
  return {
    titel: t('greifer.titel'),
    untertitel: titel,
    sprache: sprache(lang),
    fuss: `${t('greifer.visum')} ______________________`,
    gruppen: [
      {
        titel: `${t('greifer.ausLager')} (${String(greifen.length)})`,
        spalten: [
          { titel: t('greifer.platz'), breite: 46, mono: true, fett: true },
          { titel: t('greifer.nummer'), breite: 70, mono: true },
          { titel: t('greifer.artikel'), breite: 175 },
          { titel: t('greifer.menge'), breite: 56, rechts: true, fett: true },
          { titel: t('greifer.frei'), breite: 46, rechts: true },
          { titel: t('lagerPruefen.gezaehlt'), breite: 54 },
          { titel: t('greifer.gegriffen'), breite: 48, kaestchen: true },
        ],
        zeilen: greifen.map((z) => [
          z.lagerplatz ?? '–',
          z.artikelnummer ?? '–',
          z.artikel ?? z.bezeichnung,
          `${formatMenge(greifMenge(z))} ${z.einheit ?? ''}`,
          z.artikel_id ? formatMenge(z.frei + z.reserviert) : '–',
          z.pruefen ? '______' : '',
          '',
        ]),
      },
      ...(bestellen.length
        ? [
            {
              titel: `${t('greifer.zuBestellenTitel')} (${String(bestellen.length)})`,
              spalten: [
                { titel: t('greifer.nummer'), breite: 70, mono: true },
                { titel: t('greifer.artikel'), breite: 221 },
                { titel: t('greifer.menge'), breite: 56, rechts: true, fett: true },
                { titel: t('greifer.stand'), breite: 100 },
                { titel: t('greifer.eingetroffen'), breite: 48, kaestchen: true },
              ],
              zeilen: bestellen.map((z) => [
                z.artikelnummer ?? '–',
                z.artikel ?? z.bezeichnung,
                `${formatMenge(z.zu_bestellen)} ${z.einheit ?? ''}`,
                z.bestellung?.bestellt_am
                  ? t('greifer.bestelltAm', { datum: formatDatum(z.bestellung.bestellt_am) })
                  : z.bestellung
                    ? t('greifer.aufListe')
                    : t('greifer.nichtAufListe'),
                z.bestellung?.eingetroffen_am ? 'x' : '',
              ]),
            },
          ]
        : []),
    ],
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
    gruppen: [
      {
        titel: '',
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
      },
    ],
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
