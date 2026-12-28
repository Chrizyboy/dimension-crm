import { Play } from 'lucide-react'
import { istVideo } from '../lib/medien'
import type { Medium } from '../services/medien'

/**
 * Foto oder Video eines Beitrags. «gross» zeigt das ganze Bild bzw. ein abspielbares Video, so wie es gepostet wird;
 * klein ist ein Vorschaubild (Video mit Play-Zeichen, ohne Ton und ohne Bedienung).
 */
export function MediumAnsicht({
  medium,
  alt,
  gross = false,
  className = '',
}: {
  medium: Medium | undefined
  alt: string
  gross?: boolean
  className?: string
}) {
  if (!medium?.url) return <div className={`bg-muted rounded-md border ${className}`} aria-hidden="true" />
  if (istVideo(medium.mime)) {
    return gross ? (
      <video src={medium.url} controls playsInline preload="metadata" aria-label={alt} className={className} />
    ) : (
      <span className={`relative block overflow-hidden ${className}`}>
        <video src={`${medium.url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" />
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <span className="bg-background/80 rounded-full p-1">
            <Play className="size-3" />
          </span>
        </span>
        <span className="sr-only">{alt}</span>
      </span>
    )
  }
  return <img src={medium.url} alt={alt} className={className} />
}
