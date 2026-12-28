import { Check, Copy, Download, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, buttonVariants } from '@/components/ui/button'
import { useMedien } from '../hooks/useMedien'
import { handOffen } from '../lib/socialPlan'
import { postText } from '../lib/texte'
import type { Netzwerk, SocialPost } from '../types'
import { GepostetDialog } from './GepostetDialog'
import { MediumAnsicht } from './MediumAnsicht'

/**
 * Nach der Freigabe: was noch von Hand gepostet wird (Halora: LinkedIn, Chris 28.12.2026). Text kopieren, Bild
 * herunterladen, Seite öffnen, posten und «Gepostet» klicken. Später postet das CRM selbst über die LinkedIn-API.
 */
export function VonHandPosten({
  post,
  seiten,
  mandant,
  onFertig,
}: {
  post: SocialPost
  mandant: string
  /** Seite zum Öffnen je Netzwerk und Absender (einstellungen.metricool.mandate.<m>.seiten). */
  seiten: Partial<Record<Netzwerk, Record<string, string>>> | undefined
  onFertig: () => void
}) {
  const { t } = useTranslation()
  const offen = handOffen(post)
  const medien = useMedien(post.bilder.slice(0, 1))
  const [kopiert, setKopiert] = useState<Netzwerk | null>(null)
  const [gepostet, setGepostet] = useState<Netzwerk | null>(null)
  if (!offen.length) return null
  const erstes = post.bilder[0]
  const medium = erstes ? medien.data?.[erstes] : undefined
  const absender = post.details.marke ?? mandant

  return (
    <>
      {offen.map((n) => {
        const text = postText(post, n)
        const seite = seiten?.[n]?.[absender]
        return (
          <section
            key={n}
            aria-label={t('werbung.social.vonHandPosten', { netz: t(`marketing.netzwerk.${n}`) })}
            className="border-warn/40 bg-warn/5 flex flex-col gap-3 rounded-lg border p-3"
          >
            <h3 className="text-sm font-semibold">
              {t('werbung.social.vonHandPosten', { netz: t(`marketing.netzwerk.${n}`) })}
            </h3>
            <p className="text-muted-foreground text-xs">{t('werbung.social.vonHandSchritte')}</p>
            <p className="bg-surface max-h-48 overflow-auto rounded-md border p-2 text-sm whitespace-pre-wrap">
              {text}
            </p>
            {medium && (
              <MediumAnsicht
                medium={medium}
                alt={t('marketing.post.bildNr', { nr: 1 })}
                className="size-24 rounded-md border object-cover"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void navigator.clipboard.writeText(text).then(() => {
                    setKopiert(n)
                  })
                }}
              >
                {kopiert === n ? <Check /> : <Copy />}
                {t(kopiert === n ? 'werbung.social.kopiert' : 'werbung.social.textKopieren')}
              </Button>
              {medium?.url && (
                <a
                  href={medium.url}
                  download
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ size: 'sm', variant: 'secondary' })}
                >
                  <Download />
                  {t('werbung.social.bildLaden')}
                </a>
              )}
              {seite && (
                <a
                  href={seite}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ size: 'sm', variant: 'secondary' })}
                >
                  <ExternalLink />
                  {t('werbung.social.oeffnen', { netz: t(`marketing.netzwerk.${n}`) })}
                </a>
              )}
              <Button
                size="sm"
                onClick={() => {
                  setGepostet(n)
                }}
              >
                <Check />
                {t('werbung.social.gepostet')}
              </Button>
            </div>
          </section>
        )
      })}
      {gepostet && (
        <GepostetDialog
          post={post}
          netz={gepostet}
          onSchliessen={() => {
            setGepostet(null)
            onFertig()
          }}
        />
      )}
    </>
  )
}
