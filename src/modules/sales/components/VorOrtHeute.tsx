import { ArrowLeft, CalendarDays, ChevronRight, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Leerzustand } from '@/components/shared/Zustaende'
import { Karte } from '@/components/ui/karte'
import { useAnmeldung } from '@/stores/anmeldung'
import { vorOrtTermine } from '../lib/vorOrtTermine'
import type { Geschaeft } from '../types'

interface Props {
  geschaefte: readonly Geschaeft[]
  onOeffnen: (leadId: string) => void
  onZurueck: () => void
}

/**
 * Einstieg über die Kachel «Vor Ort»: die Kundentermine von heute (eigene zuerst), sonst die nächsten Tage.
 * Ein Tipp öffnet den Termin direkt im Vor-Ort-Modus.
 */
export default function VorOrtHeute({ geschaefte, onOeffnen, onZurueck }: Props) {
  const { t, i18n } = useTranslation()
  const ich = useAnmeldung((z) => z.ich)
  const { heute, spaeter } = vorOrtTermine(geschaefte, ich?.id ?? null, new Date())
  const liste = heute.length ? heute : spaeter
  const zeit = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language === 'fr' ? 'fr-CH' : 'de-CH', {
      ...(heute.length ? {} : { weekday: 'short', day: '2-digit', month: '2-digit' }),
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <button
        type="button"
        onClick={onZurueck}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center gap-1 self-start rounded text-sm outline-none focus-visible:ring-2"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('verkauf.vorOrt.zuDenLeads')}
      </button>
      <h1 className="text-2xl font-semibold">
        {heute.length ? t('verkauf.vorOrt.heute') : t('verkauf.vorOrt.naechste')}
      </h1>
      {liste.length === 0 ? (
        <Leerzustand
          icon={CalendarDays}
          titel={t('verkauf.vorOrt.keineTermine')}
          text={t('verkauf.vorOrt.keineTermineText')}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.map((g) => (
            <li key={g.id}>
              <Karte>
                <button
                  type="button"
                  onClick={() => {
                    onOeffnen(g.id)
                  }}
                  className="focus-visible:ring-ring flex min-h-16 w-full items-center gap-4 rounded-xl px-5 py-4 text-left outline-none focus-visible:ring-2"
                >
                  <span className="zahlen w-24 shrink-0 text-lg font-semibold">
                    {g.terminAm ? zeit(g.terminAm) : ''}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-base font-semibold">{g.name}</span>
                    <span className="text-muted-foreground flex items-center gap-1 truncate text-sm">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      {[g.strasse, [g.plz, g.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <ChevronRight className="text-muted-foreground size-5 shrink-0" aria-hidden="true" />
                </button>
              </Karte>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
