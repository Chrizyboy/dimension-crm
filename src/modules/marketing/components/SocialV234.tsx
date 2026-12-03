import { CalendarClock, Hand, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand } from '@/components/shared/Zustaende'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { formatDatumZeit } from '@/lib/format'
import { usePosts } from '../hooks/useMarketing'
import { postText } from '../lib/texte'
import type { PostStatus, SocialPost } from '../types'
import { PostEditor } from './PostEditor'
import { Verbindungen } from './Verbindungen'

const LISTEN: { id: 'geplant' | 'entwuerfe' | 'vergangen'; status: PostStatus[] }[] = [
  { id: 'geplant', status: ['zur_freigabe', 'geplant', 'wird_veroeffentlicht'] },
  { id: 'entwuerfe', status: ['idee', 'entwurf', 'fehler'] },
  { id: 'vergangen', status: ['veroeffentlicht'] },
]
const VERGANGENE = 10

/**
 * Social Media wie V234 (Entscheid 0067): links «Beitrag erstellen» direkt auf der Seite (Worüber, Anlage, Kanäle,
 * Sprache, Texte, Bild, Einplanen), rechts Geplant, Entwürfe und Vergangene. Ein Klick lädt den Beitrag links.
 * Veröffentlicht wird weiter nur nach Freigabe (Regel 6).
 */
export function SocialV234() {
  const { t } = useTranslation()
  const posts = usePosts()
  const [offen, setOffen] = useState<SocialPost | null>(null)
  const [runde, setRunde] = useState(0)
  if (posts.error) return <Fehlerzustand details={String(posts.error)} onNochmal={() => void posts.refetch()} />
  const zeit = (p: SocialPost) => p.veroeffentlicht_am ?? p.geplant_am ?? p.erstellt_am
  const neu = () => {
    setOffen(null)
    setRunde((r) => r + 1)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">{t('werbung.social.v234.hinweis')}</p>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <PostEditor key={`${offen?.id ?? 'neu'}-${String(runde)}`} inline post={offen} onSchliessen={neu} />
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={neu}>
              <Plus />
              {t('werbung.social.v234.neu')}
            </Button>
            <Button variant="ghost" disabled={posts.isFetching} onClick={() => void posts.refetch()}>
              <RefreshCw />
              {t('werbung.social.v234.aktualisieren')}
            </Button>
          </div>
          {!posts.data ? (
            <Skelett className="h-64" />
          ) : (
            LISTEN.map((l) => {
              const liste = posts.data
                .filter((p) => l.status.includes(p.status))
                .sort((a, b) => (l.id === 'geplant' ? zeit(a).localeCompare(zeit(b)) : zeit(b).localeCompare(zeit(a))))
                .slice(0, l.id === 'vergangen' ? VERGANGENE : undefined)
              return (
                <section key={l.id} className="flex flex-col gap-2" aria-label={t(`werbung.social.v234.${l.id}`)}>
                  <h3 className="text-muted-foreground flex items-center justify-between text-xs font-semibold tracking-wide uppercase">
                    {t(`werbung.social.v234.${l.id}`)}
                    <span className="zahlen">{liste.length}</span>
                  </h3>
                  {liste.length === 0 ? (
                    <p className="text-muted-foreground text-sm">{t(`werbung.social.v234.leer.${l.id}`)}</p>
                  ) : (
                    <ul className="glas divide-y overflow-hidden rounded-xl">
                      {liste.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setOffen(p)
                            }}
                            aria-current={offen?.id === p.id ? 'true' : undefined}
                            className="hover:bg-muted/40 focus-visible:ring-ring aria-[current]:bg-muted/50 flex w-full flex-col gap-1 px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
                          >
                            <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                              {p.thema || t('marketing.post.ohneThema')}
                              <Badge
                                ton={p.status === 'fehler' ? 'kritisch' : p.status === 'geplant' ? 'ok' : 'neutral'}
                              >
                                {t(`marketing.post.status.${p.status}`)}
                              </Badge>
                              {p.details.von_hand && p.status === 'geplant' && (
                                <Badge ton="warnung">
                                  <Hand className="size-3" aria-hidden="true" />
                                  {t('werbung.social.vonHand')}
                                </Badge>
                              )}
                            </span>
                            <span className="text-muted-foreground zahlen flex items-center gap-1 text-xs">
                              <CalendarClock className="size-3.5" aria-hidden="true" />
                              {formatDatumZeit(zeit(p))}
                              {' · '}
                              {p.netzwerke.map((n) => t(`marketing.netzwerk.${n}`)).join(', ')}
                            </span>
                            <span className="text-muted-foreground line-clamp-1 text-xs">
                              {(p.netzwerke[0] && postText(p, p.netzwerke[0])) ||
                                p.idee ||
                                t('marketing.post.ohneText')}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })
          )}
        </div>
      </div>
      <Verbindungen />
    </div>
  )
}
