import { useTranslation } from 'react-i18next'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zeile, Zelle } from '@/components/ui/tabelle'
import { chf, jeFranken, prozent } from '../lib/werbeFormat'
import { OHNE_ZUORDNUNG } from '../lib/werbung'
import type { WerbeZeile } from '../types'

type Spalte = { id: string; wert: (z: WerbeZeile) => string; zahl?: boolean }

const SPALTEN: Spalte[] = [
  { id: 'klicks', wert: (z) => String(z.klicks), zahl: true },
  { id: 'kosten', wert: (z) => chf(z.kosten_rappen), zahl: true },
  { id: 'anfragen', wert: (z) => String(z.anfragen), zahl: true },
  { id: 'anfragenJeKlick', wert: (z) => prozent(z.anfragen_je_klick), zahl: true },
  { id: 'kostenJeAnfrage', wert: (z) => chf(z.kosten_je_anfrage), zahl: true },
  { id: 'besichtigungen', wert: (z) => String(z.besichtigungen), zahl: true },
  { id: 'offerten', wert: (z) => String(z.offerten), zahl: true },
  { id: 'auftraege', wert: (z) => String(z.auftraege), zahl: true },
  { id: 'db', wert: (z) => chf(z.db_rappen), zahl: true },
  { id: 'dbJeFranken', wert: (z) => jeFranken(z.db_je_franken), zahl: true },
]

/**
 * Tabelle der Werbe-Kontrolle: am PC eine Tabelle, am Handy eine Kartenliste (Chris 27.12.2026). «(ohne Zuordnung)»
 * steht immer zuletzt.
 */
export function WerbeTabelle({ zeilen, erste }: { zeilen: WerbeZeile[]; erste: string }) {
  const { t } = useTranslation()
  const name = (z: WerbeZeile) => (z.schluessel === OHNE_ZUORDNUNG ? t('werbekontrolle.ohneZuordnung') : z.text)
  return (
    <>
      <div className="hidden md:block">
        <Tabelle>
          <TabelleKopf>
            <Zeile>
              <Kopfzelle>{erste}</Kopfzelle>
              {SPALTEN.map((s) => (
                <Kopfzelle key={s.id} zahl>
                  {t(`werbekontrolle.spalte.${s.id}`)}
                </Kopfzelle>
              ))}
            </Zeile>
          </TabelleKopf>
          <TabelleKoerper>
            {zeilen.map((z) => (
              <Zeile key={z.schluessel}>
                <Zelle className={z.schluessel === OHNE_ZUORDNUNG ? 'text-muted-foreground italic' : 'font-medium'}>
                  {name(z)}
                </Zelle>
                {SPALTEN.map((s) => (
                  <Zelle key={s.id} zahl>
                    {s.wert(z)}
                  </Zelle>
                ))}
              </Zeile>
            ))}
          </TabelleKoerper>
        </Tabelle>
      </div>
      <ul className="flex flex-col gap-2 md:hidden">
        {zeilen.map((z) => (
          <li key={z.schluessel} className="bg-surface flex flex-col gap-2 rounded-xl border px-3.5 py-3">
            <span className={z.schluessel === OHNE_ZUORDNUNG ? 'text-muted-foreground italic' : 'font-medium'}>
              {name(z)}
            </span>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {SPALTEN.map((s) => (
                <div key={s.id} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{t(`werbekontrolle.spalte.${s.id}`)}</dt>
                  <dd className="zahlen">{s.wert(z)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}
