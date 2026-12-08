import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { useOffertAenderung } from '../hooks/useOfferten'
import type { K2Liste } from '../lib/k2'
import { k2ListeUebernehmen } from '../services/k2'
import type { Offerte } from '../types'

/**
 * Gelesene K2-Artikelliste vor dem Übernehmen zeigen. Übernehmen ersetzt die zusammengefasste K2-Zeile aus Eturnity
 * durch die einzelnen Teile, damit sie auf den Greiferzettel kommen (Chris 08.12.2026).
 */
export function K2ListeVorschau({ o, liste, fertig }: { o: Offerte; liste: K2Liste; fertig: () => void }) {
  const { t } = useTranslation()
  const speichern = useOffertAenderung(() => k2ListeUebernehmen(o.id, liste.positionen))

  async function uebernimm() {
    try {
      const n = await speichern.mutateAsync(undefined)
      melde('ok', { de: `K2-Stückliste übernommen: ${n} Teile`, fr: `Liste K2 reprise : ${n} pièces` })
      fertig()
    } catch (f) {
      meldeFehler(f, 'offerten.k2')
      melde('kritisch', { de: 'Nicht gespeichert', fr: 'Non enregistré' })
    }
  }

  if (liste.positionen.length === 0) {
    return <p className="text-muted-foreground pt-3 text-sm">{t('offerten.k2.leer')}</p>
  }
  return (
    <div className="flex flex-col gap-3 pt-3">
      {liste.nummer && liste.nummer !== o.nummer && (
        <p role="alert" className="bg-warn-soft text-warn rounded-md p-2 text-sm">
          {t('offerten.pdf.andereNummer', { nummer: liste.nummer })}
        </p>
      )}
      <p className="text-sm">{t('offerten.k2.gefunden', { anzahl: liste.positionen.length })}</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-muted-foreground text-left text-xs">
            <th className="py-1 font-medium">{t('offerten.k2.nummer')}</th>
            <th className="py-1 font-medium">{t('offerten.k2.artikel')}</th>
            <th className="py-1 text-right font-medium">{t('offerten.k2.anzahl')}</th>
          </tr>
        </thead>
        <tbody>
          {liste.positionen.map((p) => (
            <tr key={p.artikelnummer + p.name} className="border-t">
              <td className="py-1 pr-2 font-mono text-xs">{p.artikelnummer}</td>
              <td className="py-1 pr-2">{p.name}</td>
              <td className="py-1 text-right tabular-nums">{p.menge}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-muted-foreground text-xs">{t('offerten.k2.hinweis')}</p>
      <div>
        <Button size="sm" laedt={speichern.isPending} onClick={() => void uebernimm()}>
          {t('offerten.k2.uebernehmen')}
        </Button>
      </div>
    </div>
  )
}
