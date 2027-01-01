import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { ladePortalWahl, type PortalWahl, type WahlOption } from '@/services/portalWahl'

/**
 * Varianten einer Offerte im Kundenportal (Chris, 1.1.2027): sagt dem Berater vor dem Freigeben, was der Kunde
 * damit sieht und tun kann. Die Varianten selbst pflegt der Bereich Offerten; hier wird nichts geändert.
 * Ohne Varianten erscheint nichts.
 */
export function PortalVarianten({ offerteId, richtpreis }: { offerteId: string; richtpreis: boolean }) {
  const { t } = useTranslation()
  // Gleicher Schlüssel wie «Auswahl im Portal»: eine Abfrage für beide.
  const wahl = useQuery({ queryKey: ['portal', 'wahl', offerteId], queryFn: () => ladePortalWahl(offerteId) })
  const varianten = wahl.data?.varianten ?? []
  if (varianten.length < 2) return null
  const liste = varianten.map((v) => (v.titel ? `${v.k} ${v.titel}` : v.k)).join(', ')
  const gewaehlt = varianten.find((v) => v.k === wahl.data?.variante)
  return (
    <div className="border-border bg-surface flex flex-col gap-1 rounded-md border p-3 text-sm" role="note">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t('portalWahl.varianten.titel', { anzahl: varianten.length })}</span>
        {!richtpreis &&
          (gewaehlt ? (
            <Badge ton="ok">{t('portalWahl.varianten.gewaehlt', { k: gewaehlt.k })}</Badge>
          ) : (
            <Badge ton="neutral">{t('portalWahl.varianten.offen')}</Badge>
          ))}
      </div>
      <p className="text-muted-foreground break-words">{liste}</p>
      <p className="text-muted-foreground">
        {t(richtpreis ? 'portalWahl.varianten.textRichtpreis' : 'portalWahl.varianten.text')}
      </p>
    </div>
  )
}

/**
 * Unter einer optionalen Komponente: in welchen Varianten sie vorkommt und wo der Kunde sie nach den gespeicherten
 * Regeln nicht wählen kann. Ohne Varianten erscheint nichts.
 * @param gespeichert Nur der gespeicherte Stand sagt, was wählbar ist; bei ungespeicherten Regeln fällt der Satz weg.
 */
export function VariantenZeile({
  option,
  stand,
  gespeichert,
}: {
  option: WahlOption
  stand: PortalWahl
  gespeichert: boolean
}) {
  const { t } = useTranslation()
  const vor = option.varianten ?? []
  if ((stand.varianten ?? []).length < 2 || vor.length === 0) return null
  const je = stand.je_variante
  const nicht = gespeichert && je ? vor.filter((k) => je[k] !== undefined && !je[k].includes(option.k)) : []
  return (
    <>
      <p className="text-muted-foreground mt-1 text-xs">
        {t('portalWahl.varianten.vorkommen', { liste: vor.join(', ') })}
      </p>
      {nicht.length > 0 && (
        <p className="text-warn mt-1 text-xs break-words">
          {t('portalWahl.varianten.nichtWaehlbar', { liste: nicht.join(', ') })}
        </p>
      )}
    </>
  )
}
