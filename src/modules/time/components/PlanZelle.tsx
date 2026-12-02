import { Briefcase, CalendarPlus, Wrench, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Menue, MenueAusloeser, MenueEintrag, MenueInhalt, MenueTitel, MenueTrenner } from '@/components/ui/menue'
import { useAuswahl } from '@/hooks/useAuswahl'
import { formatDatum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useUi } from '@/stores/ui'
import { PLAN_FARBE, type PlanFeld, type PlanWahl } from '../lib/plan'
import type { PlanArt, PlanEintrag, PlanPerson, Posten } from '../types'

/**
 * Ein Feld im Plan (Person × Tag). Wer einteilen darf, öffnet mit einem Klick das Menü: auf Projekt, Service-Fall,
 * Büro/Lager oder Abwesenheit, und bestehende Einträge entfernen. Alle anderen sehen das Feld nur.
 */
export function PlanZelle({
  person,
  tag,
  feld,
  posten,
  darf,
  abwesenheitErlaubt,
  onWahl,
  onEntfernen,
}: {
  person: PlanPerson
  tag: string
  feld: PlanFeld
  posten: readonly Posten[]
  darf: boolean
  abwesenheitErlaubt: boolean
  onWahl: (w: PlanWahl) => void
  onEntfernen: (e: { art: PlanArt; ziel: string }) => void
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const arten = useAuswahl('abwesenheit')
  const postenName = (k: string) => posten.find((p) => p.schluessel === k)?.[sprache] ?? k
  const text = (e: PlanEintrag) =>
    e.art === 'posten'
      ? postenName(e.ziel)
      : [e.zeit, e.nummer, e.kunde, e.ort].filter(Boolean).join(' · ') || t(`zeit.plan.art.${e.art}`)
  const a = feld.abwesenheit
  const fest = feld.eintraege.filter((e) => !e.vorlaeufig)
  const inhalt = (
    <span className="flex min-h-9 w-full flex-col gap-0.5 text-left">
      {feld.feiertag && <span className={cn('rounded px-1.5 py-1', PLAN_FARBE.feiertag)}>{feld.feiertag}</span>}
      {a && (
        <span
          className={cn(
            'rounded px-1.5 py-1',
            a.art === 'krank' || a.art === 'unfall' ? PLAN_FARBE.krank : PLAN_FARBE.abwesend,
            a.status === 'beantragt' && 'border border-dashed border-current',
          )}
        >
          {a.art === 'abwesend' ? t('zeit.plan.abwesend') : arten.text(a.art)}
          {a.halbtag ? ' (½)' : ''}
          {a.status === 'beantragt' ? ` · ${t('zeit.plan.beantragt')}` : ''}
        </span>
      )}
      {feld.eintraege.map((e) => (
        <span
          key={`${e.art}-${e.ziel}`}
          className={cn(
            'line-clamp-2 rounded px-1.5 py-1',
            PLAN_FARBE[e.art],
            e.vorlaeufig && 'border border-dashed border-current',
          )}
        >
          {text(e)}
          {e.vorlaeufig ? ` · ${t('zeit.plan.vorlaeufig')}` : ''}
        </span>
      ))}
      {darf && feld.frei && feld.eintraege.length === 0 && (
        <span className="text-muted-foreground px-1.5 py-1">{t('zeit.plan.einteilen')}</span>
      )}
    </span>
  )

  if (!darf) return <div className="text-xs">{inhalt}</div>

  return (
    <Menue>
      <MenueAusloeser
        className="hover:bg-muted/60 focus-visible:ring-ring w-full rounded text-xs focus-visible:ring-2 focus-visible:outline-none"
        aria-label={t('zeit.plan.feld', { name: person.name, tag: formatDatum(tag) })}
        data-testid={`plan-${person.id}-${tag}`}
      >
        {inhalt}
      </MenueAusloeser>
      <MenueInhalt align="start" className="w-64">
        <MenueTitel>
          {person.name} · {formatDatum(tag)}
        </MenueTitel>
        {/* Vorläufige Einsätze ändert die Bauplanung selbst, nicht der Plan. */}
        {fest.map((e) => (
          <MenueEintrag
            gefahr
            key={`weg-${e.art}-${e.ziel}`}
            onSelect={() => {
              onEntfernen({ art: e.art, ziel: e.ziel })
            }}
          >
            <X />
            {t('zeit.plan.entfernen', { text: text(e) })}
          </MenueEintrag>
        ))}
        {fest.length > 0 && <MenueTrenner />}
        <MenueEintrag
          onSelect={() => {
            onWahl({ art: 'projekt' })
          }}
        >
          <Briefcase />
          {t('zeit.plan.aufProjekt')}
        </MenueEintrag>
        <MenueEintrag
          onSelect={() => {
            onWahl({ art: 'service' })
          }}
        >
          <Wrench />
          {t('zeit.plan.aufService')}
        </MenueEintrag>
        {posten.map((p) => (
          <MenueEintrag
            key={p.schluessel}
            onSelect={() => {
              onWahl({ art: 'posten', ziel: p.schluessel })
            }}
          >
            <span className="size-4" aria-hidden />
            {p[sprache]}
          </MenueEintrag>
        ))}
        {abwesenheitErlaubt && (
          <>
            <MenueTrenner />
            <MenueEintrag
              onSelect={() => {
                onWahl({ art: 'abwesenheit' })
              }}
            >
              <CalendarPlus />
              {t('zeit.plan.abwesenheit')}
            </MenueEintrag>
          </>
        )}
      </MenueInhalt>
    </Menue>
  )
}
