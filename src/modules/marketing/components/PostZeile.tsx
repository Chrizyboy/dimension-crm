import { CalendarClock, Hand } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { formatDatumZeit } from '@/lib/format'
import { handOffen, sortierZeit } from '../lib/socialPlan'
import { postText } from '../lib/texte'
import type { Medium } from '../services/medien'
import type { SocialPost } from '../types'
import { MediumAnsicht } from './MediumAnsicht'

/** Ein Beitrag in der Liste rechts: Bildchen (Foto oder Video), Thema, Stand, Zeit, Kanäle und Textanfang. */
export function PostZeile({
  post: p,
  medium,
  aktiv,
  onOeffnen,
}: {
  post: SocialPost
  medium: Medium | undefined
  aktiv: boolean
  onOeffnen: () => void
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onOeffnen}
      aria-current={aktiv ? 'true' : undefined}
      className="hover:bg-muted/40 focus-visible:ring-ring aria-[current]:bg-muted/50 flex w-full items-start gap-3 px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      {p.bilder[0] && (
        <MediumAnsicht
          medium={medium}
          alt={t('marketing.post.bildNr', { nr: 1 })}
          className="size-12 shrink-0 rounded-md border object-cover"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          {p.thema || t('marketing.post.ohneThema')}
          <Badge ton={p.status === 'fehler' ? 'kritisch' : p.status === 'geplant' ? 'ok' : 'neutral'}>
            {t(`marketing.post.status.${p.status}`)}
          </Badge>
          {p.details.marke === 'andreas' && <Badge ton="neutral">Andreas</Badge>}
          {((p.details.von_hand && p.status === 'geplant') || handOffen(p).length > 0) && (
            <Badge ton="warnung">
              <Hand className="size-3" aria-hidden="true" />
              {t('werbung.social.vonHand')}
            </Badge>
          )}
        </span>
        <span className="text-muted-foreground zahlen flex items-center gap-1 text-xs">
          <CalendarClock className="size-3.5" aria-hidden="true" />
          {p.geplant_am || p.datum ? formatDatumZeit(sortierZeit(p)) : t('werbung.social.ohneTag')}
          {' · '}
          {p.netzwerke.map((n) => t(`marketing.netzwerk.${n}`)).join(', ')}
        </span>
        <span className="text-muted-foreground line-clamp-1 text-xs">
          {(p.netzwerke[0] && postText(p, p.netzwerke[0])) || p.idee || t('marketing.post.ohneText')}
        </span>
      </span>
    </button>
  )
}
