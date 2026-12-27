import { Pencil, Plus, Receipt } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { useWerbeEinstellung, useWerbeKampagnen } from '../hooks/useWerbung'
import type { WerbeKampagne } from '../types'
import { WerbeKampagneDialog } from './WerbeKampagneDialog'
import { WerbeKostenDialog } from './WerbeKostenDialog'
import { chf } from '../lib/werbeFormat'

/**
 * Kampagnen je Kanal und Bereich mit Tagesbudget, Zielwert und Saison. Google-Kosten kommen jeden Morgen vom Skript;
 * für alle anderen Kanäle «Kosten eintragen» (einmal im Monat).
 */
export function WerbeKampagnen() {
  const { t, i18n } = useTranslation()
  const kampagnen = useWerbeKampagnen().data ?? []
  const e = useWerbeEinstellung().data
  const sprache = i18n.language === 'fr' ? 'fr' : 'de'
  const [bearbeiten, setBearbeiten] = useState<WerbeKampagne | 'neu' | null>(null)
  const [kostenFuer, setKostenFuer] = useState<WerbeKampagne | null>(null)
  const kanal = (id: string) => e?.kanaele.find((k) => k.id === id)
  const bereich = (id: string) => e?.bereiche.find((b) => b.id === id)?.[sprache] ?? id
  return (
    <Karte>
      <KarteKopf className="flex-row flex-wrap items-center justify-between gap-2">
        <KarteTitel>{t('werbekontrolle.kampagnen.titel')}</KarteTitel>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setBearbeiten('neu')
          }}
        >
          <Plus aria-hidden="true" /> {t('werbekontrolle.kampagnen.neu')}
        </Button>
      </KarteKopf>
      <KarteInhalt>
        <ul className="divide-y rounded-xl border">
          {kampagnen.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="font-medium">{k.name}</span>{' '}
                <span className="text-muted-foreground">
                  {kanal(k.kanal)?.[sprache] ?? k.kanal} · {bereich(k.bereich)}
                  {k.saison_monate.length
                    ? ` · ${t('werbekontrolle.kampagnen.saison', { monate: k.saison_monate.join(', ') })}`
                    : ''}
                  {k.notiz ? ` · ${k.notiz}` : ''}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge ton={k.status === 'laeuft' ? 'ok' : k.status === 'geplant' ? 'info' : 'neutral'}>
                  {t(`werbekontrolle.status.${k.status}`)}
                </Badge>
                <span className="zahlen">
                  {t('werbekontrolle.kampagnen.proTag', { betrag: chf(k.tagesbudget_rappen) })}
                </span>
                {!kanal(k.kanal)?.automatisch && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setKostenFuer(k)
                    }}
                  >
                    <Receipt aria-hidden="true" /> {t('werbekontrolle.kampagnen.kosten')}
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={t('werbekontrolle.kampagnen.bearbeiten', { name: k.name })}
                  onClick={() => {
                    setBearbeiten(k)
                  }}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground mt-2 text-xs">{t('werbekontrolle.kampagnen.hinweis')}</p>
      </KarteInhalt>
      {bearbeiten && (
        <WerbeKampagneDialog
          kampagne={bearbeiten === 'neu' ? null : bearbeiten}
          onSchliessen={() => {
            setBearbeiten(null)
          }}
        />
      )}
      {kostenFuer && (
        <WerbeKostenDialog
          kampagne={kostenFuer}
          onSchliessen={() => {
            setKostenFuer(null)
          }}
        />
      )}
    </Karte>
  )
}
