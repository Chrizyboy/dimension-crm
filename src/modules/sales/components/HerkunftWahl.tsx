import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { useAuswahl } from '@/hooks/useAuswahl'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { ladeHerkunftCode, setzeHerkunft } from '../services/herkunft'

const AUTOMATISCH = '-'

/**
 * Herkunft des Leads für den Marketingplan (Chris 27.12.2026): Website, Rechner, Google und Solarguide erkennt die
 * Datenbank selbst, Telefon, Messe, Empfehlung usw. wählt, wer den Lead annimmt. Zählt in «Kosten pro Auftrag».
 */
export function HerkunftWahl({ verkaufschanceId }: { verkaufschanceId: string }) {
  const { t } = useTranslation()
  const liste = useAuswahl('herkunft')
  const qc = useQueryClient()
  const schluessel = ['verkauf', 'herkunft', verkaufschanceId]
  const code = useQuery({ queryKey: schluessel, queryFn: () => ladeHerkunftCode(verkaufschanceId) })
  async function waehlen(wert: string) {
    try {
      await setzeHerkunft(verkaufschanceId, wert === AUTOMATISCH ? '' : wert)
      await qc.invalidateQueries({ queryKey: schluessel })
      melde('ok', { de: 'Herkunft gespeichert', fr: 'Origine enregistrée' })
    } catch (e) {
      meldeFehler(e, 'verkauf')
    }
  }
  return (
    <Auswahl
      aria-label={t('verkauf.herkunft.code')}
      value={code.data ?? AUTOMATISCH}
      onValueChange={(w) => void waehlen(w)}
      optionen={[
        { wert: AUTOMATISCH, text: t('verkauf.herkunft.unbekannt') },
        ...liste.werte.map((w) => ({ wert: w.schluessel, text: liste.text(w.schluessel) })),
      ]}
    />
  )
}
