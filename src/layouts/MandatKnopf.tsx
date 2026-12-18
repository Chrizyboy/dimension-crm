import { Building2, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menue, MenueAusloeser, MenueEintrag, MenueInhalt, MenueTitel } from '@/components/ui/menue'
import { useMandat } from '@/stores/mandat'

/**
 * Umschalter Dimension Solaire / Halora oben (Chris 15.12.2026: ein Login, oben umschalten). Erscheint nur für
 * Personen mit mehr als einem Mandat. Nach dem Wechsel startet die Ansicht neu, weil alle Listen zum Mandat gehören.
 */
export function MandatKnopf() {
  const { t } = useTranslation()
  const { aktiv, mandate, wechselt, wechseln } = useMandat()
  if (mandate.length < 2) return null
  const name = mandate.find((m) => m.schluessel === aktiv)?.name ?? aktiv
  // Am Handy nur das erste Wort («Halora», «Dimension»): ein Symbol allein hat Chris dort nicht gefunden (18.12.2026).
  const kurz = name.split(' ')[0]
  return (
    <Menue>
      <MenueAusloeser
        title={t('mandat.wechseln')}
        aria-label={`${t('mandat.wechseln')}: ${name}`}
        className="glas text-foreground focus-visible:ring-ring flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold !shadow-[var(--glas-schatten-klein)] outline-none hover:bg-[var(--glas-wahl)] focus-visible:ring-2"
      >
        <Building2 className="text-accent size-4" aria-hidden="true" />
        <span className="max-w-20 truncate sm:hidden">{wechselt ? '…' : kurz}</span>
        <span className="hidden max-w-36 truncate sm:inline">{wechselt ? t('mandat.wechselt') : name}</span>
      </MenueAusloeser>
      <MenueInhalt align="end" className="w-56">
        <MenueTitel>{t('mandat.titel')}</MenueTitel>
        {mandate.map((m) => (
          <MenueEintrag
            key={m.schluessel}
            disabled={wechselt}
            onSelect={() => {
              void wechseln(m.schluessel)
            }}
          >
            <Building2 />
            <span className="flex-1">{m.name}</span>
            {m.schluessel === aktiv && <Check className="text-accent" aria-label={t('mandat.aktiv')} />}
          </MenueEintrag>
        ))}
      </MenueInhalt>
    </Menue>
  )
}
