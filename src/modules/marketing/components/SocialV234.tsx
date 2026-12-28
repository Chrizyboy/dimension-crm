import { FileUp, Plus, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Fehlerzustand } from '@/components/shared/Zustaende'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { hatRecht } from '@/lib/rechte'
import { useAnmeldung } from '@/stores/anmeldung'
import { useMandat } from '@/stores/mandat'
import { usePosts } from '../hooks/useMarketing'
import { useMedien } from '../hooks/useMedien'
import { naechsteTage, sortierZeit } from '../lib/socialPlan'
import type { PostStatus, SocialPost } from '../types'
import { EinspielenDialog } from './EinspielenDialog'
import { MetricoolKarte } from './MetricoolKarte'
import { PostEditor } from './PostEditor'
import { PostZeile } from './PostZeile'
import { Verbindungen } from './Verbindungen'

const LISTEN: { id: 'geplant' | 'entwuerfe' | 'vergangen'; status: PostStatus[] }[] = [
  { id: 'geplant', status: ['zur_freigabe', 'geplant', 'wird_veroeffentlicht', 'bei_metricool'] },
  { id: 'entwuerfe', status: ['idee', 'entwurf', 'fehler'] },
  { id: 'vergangen', status: ['veroeffentlicht'] },
]
const VERGANGENE = 10

/**
 * Social Media wie V234 (Entscheid 0068): links «Beitrag erstellen» direkt auf der Seite (Worüber, Anlage, Kanäle,
 * Sprache, Texte, Bild, Einplanen), rechts Geplant, Entwürfe und Vergangene. Ein Klick lädt den Beitrag links.
 * Veröffentlicht wird weiter nur nach Freigabe (Regel 6).
 */
export function SocialV234() {
  const { t } = useTranslation()
  const posts = usePosts()
  const [offen, setOffen] = useState<SocialPost | null>(null)
  const [runde, setRunde] = useState(0)
  const [einspielen, setEinspielen] = useState(false)
  const admin = hatRecht(
    useAnmeldung((z) => z.ich),
    'admin',
  )
  const mandat = useMandat((z) => z.aktiv)
  const medien = useMedien((posts.data ?? []).flatMap((p) => p.bilder.slice(0, 1)))
  if (posts.error) return <Fehlerzustand details={String(posts.error)} onNochmal={() => void posts.refetch()} />
  const zeit = sortierZeit
  const vierzehn = naechsteTage(posts.data ?? [], 14)
  const neu = () => {
    setOffen(null)
    setRunde((r) => r + 1)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">{t('werbung.social.v234.hinweis')}</p>
      {vierzehn.alle > 0 && (
        <p className={`text-sm font-medium ${vierzehn.frei < vierzehn.alle ? 'text-warn' : 'text-ok'}`}>
          {t('werbung.social.vierzehn', { frei: vierzehn.frei, alle: vierzehn.alle })}
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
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
            {admin && (
              <Button
                variant="ghost"
                onClick={() => {
                  setEinspielen(true)
                }}
              >
                <FileUp />
                {t('werbung.social.einspielen.knopf')}
              </Button>
            )}
          </div>
          {!posts.data ? (
            <Skelett className="h-64" />
          ) : (
            LISTEN.map((l) => {
              const liste = posts.data
                .filter((p) => l.status.includes(p.status))
                .sort((a, b) =>
                  l.id === 'vergangen' ? zeit(b).localeCompare(zeit(a)) : zeit(a).localeCompare(zeit(b)),
                )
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
                          <PostZeile
                            post={p}
                            medium={p.bilder[0] ? medien.data?.[p.bilder[0]] : undefined}
                            aktiv={offen?.id === p.id}
                            onOeffnen={() => {
                              setOffen(p)
                            }}
                          />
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
      {admin && <MetricoolKarte mandant={mandat} />}
      <Verbindungen />
      {einspielen && (
        <EinspielenDialog
          onSchliessen={() => {
            setEinspielen(false)
          }}
        />
      )}
    </div>
  )
}
