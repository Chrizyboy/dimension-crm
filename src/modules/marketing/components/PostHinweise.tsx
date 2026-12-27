import { AlertTriangle, Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Feld } from '@/components/ui/feld'
import { Input } from '@/components/ui/input'
import { formatDatum } from '@/lib/format'
import type { SocialPost } from '../types'

/**
 * Was Loris vor dem Freigeben wissen muss: der Hinweis aus dem Plan (z. B. «Andreas ergänzt …»), offene Platzhalter
 * in eckigen Klammern (sperren das Freigeben), der Grund einer Ablehnung und das Feld für einen neuen Grund.
 */
export function PostHinweise({
  details,
  platzhalter,
  grund,
  laeuft,
  onGrund,
  onAblehnen,
}: {
  details: SocialPost['details']
  platzhalter: boolean
  /** null = kein Ablehnen offen. */
  grund: string | null
  laeuft: boolean
  onGrund: (g: string | null) => void
  onAblehnen: () => void
}) {
  const { t } = useTranslation()
  return (
    <>
      {details.hinweis && (
        <p className="bg-warn/10 text-foreground flex items-start gap-2 rounded-lg p-3 text-sm">
          <Info className="text-warn mt-0.5 size-4 shrink-0" />
          {details.hinweis}
        </p>
      )}
      {platzhalter && (
        <p className="bg-warn/10 text-foreground flex items-start gap-2 rounded-lg p-3 text-sm">
          <AlertTriangle className="text-warn mt-0.5 size-4 shrink-0" />
          {t('marketing.post.platzhalter')}
        </p>
      )}
      {details.abgelehnt && (
        <p className="bg-bad/10 text-foreground rounded-lg p-3 text-sm">
          {t('marketing.post.abgelehntAm', { datum: formatDatum(details.abgelehnt.am) })} {details.abgelehnt.grund}
        </p>
      )}
      {grund !== null && (
        <div className="flex flex-wrap items-end gap-2">
          <Feld id="post-grund" label={t('marketing.post.grund')} className="min-w-60 flex-1">
            <Input
              id="post-grund"
              autoFocus
              value={grund}
              onChange={(e) => {
                onGrund(e.target.value)
              }}
            />
          </Feld>
          <Button
            variant="ghost"
            onClick={() => {
              onGrund(null)
            }}
          >
            {t('allgemein.abbrechen')}
          </Button>
          <Button variant="danger" disabled={!grund.trim() || laeuft} onClick={onAblehnen}>
            <X />
            {t('marketing.post.ablehnen')}
          </Button>
        </div>
      )}
    </>
  )
}
