import { useTranslation } from 'react-i18next'
import { Kopfzelle, Tabelle, TabelleKoerper, TabelleKopf, Zeile, Zelle } from '@/components/ui/tabelle'
import type { WerbeEntscheidZeile, WerbeMonat } from '../types'
import { chf, jeFranken } from '../lib/werbeFormat'

/**
 * Verlauf einer Kampagne Monat für Monat: Tagesbudget (aus den Entscheiden), Kosten je Anfrage, DB je Franken und
 * der Entscheid mit Grund. So sieht man jede Änderung und ihre Wirkung.
 */
export function WerbeVerlauf({ verlauf, entscheide }: { verlauf: WerbeMonat[]; entscheide: WerbeEntscheidZeile[] }) {
  const { t, i18n } = useTranslation()
  const monate = [...new Set([...verlauf.map((v) => v.monat), ...entscheide.map((e) => e.monat)])].sort().reverse()
  if (!monate.length) return null
  const budgetIm = (m: string) => {
    const e = entscheide.find((x) => x.monat < m) // Entscheid am Ende des Vormonats gilt im Monat danach
    return e ? e.budget_neu_rappen : (entscheide.at(-1)?.budget_alt_rappen ?? null)
  }
  return (
    <details className="text-sm">
      <summary className="text-muted-foreground cursor-pointer select-none">
        {t('werbekontrolle.verlauf.titel')}
      </summary>
      <div className="overflow-x-auto pt-2">
        <Tabelle>
          <TabelleKopf>
            <Zeile>
              <Kopfzelle>{t('werbekontrolle.verlauf.monat')}</Kopfzelle>
              <Kopfzelle zahl>{t('werbekontrolle.verlauf.budget')}</Kopfzelle>
              <Kopfzelle zahl>{t('werbekontrolle.spalte.kosten')}</Kopfzelle>
              <Kopfzelle zahl>{t('werbekontrolle.spalte.kostenJeAnfrage')}</Kopfzelle>
              <Kopfzelle zahl>{t('werbekontrolle.spalte.dbJeFranken')}</Kopfzelle>
              <Kopfzelle>{t('werbekontrolle.verlauf.entscheid')}</Kopfzelle>
            </Zeile>
          </TabelleKopf>
          <TabelleKoerper>
            {monate.map((m) => {
              const v = verlauf.find((x) => x.monat === m)
              const e = entscheide.find((x) => x.monat === m)
              return (
                <Zeile key={m}>
                  <Zelle>
                    {new Date(`${m}T12:00:00`).toLocaleDateString(i18n.language === 'fr' ? 'fr-CH' : 'de-CH', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Zelle>
                  <Zelle zahl>{chf(budgetIm(m))}</Zelle>
                  <Zelle zahl>{chf(v?.kosten_rappen ?? null)}</Zelle>
                  <Zelle zahl>{chf(v?.kosten_je_anfrage ?? null)}</Zelle>
                  <Zelle zahl>{jeFranken(v?.db_je_franken ?? null)}</Zelle>
                  <Zelle className="text-sm">
                    {e
                      ? `${t(`werbekontrolle.entscheid.${e.entscheid}`)} ${chf(e.budget_alt_rappen)} → ${chf(e.budget_neu_rappen)}: ${e.grund}`
                      : ''}
                  </Zelle>
                </Zeile>
              )
            })}
          </TabelleKoerper>
        </Tabelle>
      </div>
    </details>
  )
}
