import { Coffee, Play, Square } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { useUi } from '@/stores/ui'
import { useAktion } from '../hooks/useAktion'
import { useLaufend } from '../hooks/useZeit'
import { pauseLaeuft } from '../lib/pause'
import { minuten, stundenText, zuerich } from '../lib/zeit'
import { zeitPause, zeitStarten, zeitStoppen, zeitWeiter } from '../services/zeit'
import type { LaufendeZeit, Posten } from '../types'

/**
 * Stempeluhr: «Kommen» startet die Zeit auf einen internen Posten (Standard «Büro»), danach «Pause» oder
 * «Gehen», in der Pause «Weiter arbeiten». Die Pausen rechnet die Datenbank (Chris 2.12.2026), kein Minuten-Feld.
 * Baustelle und Service stempelt die Montage in «Baustelle & Rapporte»; läuft dort eine Zeit, steht sie auch hier.
 */
export function StempelKarte({
  personId,
  laeuft,
  posten,
}: {
  personId: string
  laeuft: LaufendeZeit | null
  posten: readonly Posten[]
}) {
  const { t } = useTranslation()
  const sprache = useUi((z) => z.sprache)
  const { laeuft: arbeitet, aus } = useAktion()
  const zeit = useLaufend(personId, laeuft?.id ?? null)
  const [wahl, setWahl] = useState(
    posten.some((p) => p.schluessel === 'buero') ? 'buero' : (posten[0]?.schluessel ?? ''),
  )
  const name = (k: string | null) => posten.find((p) => p.schluessel === k)?.[sprache] ?? k ?? ''
  const inPause = Boolean(zeit?.pause_seit)
  const pauseJetzt = pauseLaeuft(zeit?.pause_seit ?? null)
  const pauseMin = (zeit?.pause_min ?? 0) + pauseJetzt

  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('zeit.stempel.titel')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-3">
        {laeuft ? (
          <>
            <div>
              <p className="text-muted-foreground text-xs">
                {laeuft.intern ? name(laeuft.intern) : t('zeit.stempel.baustelle')}
              </p>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="zahlen text-3xl font-semibold" data-testid="stempel-dauer">
                  {stundenText(minuten(laeuft.start, null, pauseMin) / 60)}
                </span>
                {inPause && zeit?.pause_seit && (
                  <span className="text-warn text-sm font-medium">
                    {t('zeit.stempel.inPause', { zeit: zuerich(zeit.pause_seit).zeit })}
                  </span>
                )}
              </p>
            </div>
            <ul className="text-muted-foreground flex flex-col gap-0.5 text-sm">
              <li>{t('zeit.stempel.kommen', { zeit: zuerich(laeuft.start).zeit })}</li>
              {zeit?.pausen.map((p) => (
                <li key={p.von} className="zahlen">
                  {t('zeit.stempel.pauseVonBis', {
                    von: zuerich(p.von).zeit,
                    bis: zuerich(p.bis).zeit,
                    min: Math.round((new Date(p.bis).getTime() - new Date(p.von).getTime()) / 60_000),
                  })}
                </li>
              ))}
              {inPause && zeit?.pause_seit && (
                <li className="text-warn">
                  {t('zeit.stempel.pauseSeit', { zeit: zuerich(zeit.pause_seit).zeit, min: pauseJetzt })}
                </li>
              )}
            </ul>
            {inPause ? (
              <Button
                variant="primary"
                laedt={arbeitet}
                onClick={() => void aus(() => zeitWeiter(laeuft.id), { de: 'Weiter geht’s', fr: 'C’est reparti' })}
                data-testid="stempel-weiter"
              >
                <Play />
                {t('zeit.stempel.weiter')}
              </Button>
            ) : (
              <Button
                variant="secondary"
                laedt={arbeitet}
                onClick={() => void aus(() => zeitPause(laeuft.id), { de: 'Gute Pause', fr: 'Bonne pause' })}
                data-testid="stempel-pause"
              >
                <Coffee />
                {t('zeit.stempel.pause')}
              </Button>
            )}
            <Button
              variant={inPause ? 'secondary' : 'danger'}
              laedt={arbeitet}
              onClick={() => void aus(() => zeitStoppen(laeuft.id), { de: 'Schönen Feierabend', fr: 'Bonne soirée' })}
              data-testid="stempel-gehen"
            >
              <Square />
              {t('zeit.stempel.gehen')}
            </Button>
          </>
        ) : (
          <>
            <Feld id="st-posten" label={t('zeit.feld.posten')}>
              <Auswahl
                id="st-posten"
                value={wahl}
                onValueChange={setWahl}
                optionen={posten.map((p) => ({ wert: p.schluessel, text: p[sprache] }))}
              />
            </Feld>
            <Button
              variant="primary"
              laedt={arbeitet}
              disabled={!wahl}
              onClick={() => void aus(() => zeitStarten(wahl), { de: 'Guten Morgen', fr: 'Bonjour' })}
              data-testid="stempel-kommen"
            >
              <Play />
              {t('zeit.stempel.start')}
            </Button>
            <p className="text-muted-foreground text-xs">{t('zeit.stempel.hinweis')}</p>
          </>
        )}
      </KarteInhalt>
    </Karte>
  )
}
