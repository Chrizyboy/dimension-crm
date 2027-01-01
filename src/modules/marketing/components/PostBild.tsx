import { Download, ImagePlus, Palette, X } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Auswahl } from '@/components/ui/auswahl'
import { Button } from '@/components/ui/button'
import { useAktion } from '../hooks/useAktion'
import { useVerbindungen } from '../hooks/useMarketing'
import { useMedien } from '../hooks/useMedien'
import { MEDIEN_ANNEHMEN } from '../lib/medien'
import { medienHochladen } from '../services/medien'
import { canvaHolen, canvaNeu } from '../services/social'
import { FORMATE, type Format, type SocialPost } from '../types'
import { MediumAnsicht } from './MediumAnsicht'
import { druckFirma } from '@/services/druckFirma'

/**
 * Bild oder Video zum Post (V233 «Bild über Canva»): Format wählen, eigenes Foto oder Video hochladen oder in Canva
 * mit dem Markenkit gestalten und als PNG zurückholen. Das erste wird gepostet und gross gezeigt, damit man beim
 * Freigeben sieht, was rausgeht (Chris 28.12.2026). braucheId legt den Entwurf an, falls nötig.
 */
export function PostBild({
  post,
  fest,
  braucheId,
  onAenderung,
}: {
  post: Pick<SocialPost, 'bilder' | 'format' | 'details' | 'thema'>
  fest: boolean
  braucheId: () => Promise<string | undefined>
  onAenderung: (a: Partial<Pick<SocialPost, 'bilder' | 'format' | 'details'>>) => void
}) {
  const { t } = useTranslation()
  const { laeuft, aus } = useAktion()
  const datei = useRef<HTMLInputElement>(null)
  const verbindungen = useVerbindungen()
  const canva = verbindungen.data?.find((v) => v.dienst === 'canva')
  const canvaBereit = Boolean(canva?.verbunden && !canva.fehler)
  const medien = useMedien(post.bilder)
  const erstes = post.bilder[0]
  const format: Format = post.format ?? 'quadrat'

  async function hochladen(f: File) {
    const id = await braucheId()
    if (!id) return
    const dok = await aus(() => medienHochladen(id, f))
    if (dok) onAenderung({ bilder: [...post.bilder, dok] })
  }
  async function inCanva() {
    const r = await aus(() => canvaNeu(format, post.thema ?? druckFirma().name))
    if (r) onAenderung({ details: { ...post.details, canva: r } })
  }
  async function ausCanva() {
    const id = await braucheId()
    const design = post.details.canva?.id
    if (!id || !design) return
    const dok = await aus(() => canvaHolen(id, design), {
      de: 'Bild aus Canva übernommen',
      fr: 'Image reprise de Canva',
    })
    if (dok) onAenderung({ bilder: [dok, ...post.bilder] })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Auswahl
          aria-label={t('marketing.post.format')}
          className="w-auto min-w-44"
          value={format}
          disabled={fest}
          onValueChange={(f) => {
            onAenderung({ format: f as Format })
          }}
          optionen={FORMATE.map((f) => ({ wert: f, text: t(`marketing.format.${f}`) }))}
        />
        {!fest && (
          <>
            <Button size="sm" variant="secondary" disabled={laeuft} onClick={() => datei.current?.click()}>
              <ImagePlus />
              {t('marketing.post.foto')}
            </Button>
            <Button size="sm" variant="secondary" disabled={!canvaBereit || laeuft} onClick={() => void inCanva()}>
              <Palette />
              {t('marketing.post.inCanva')}
            </Button>
            {post.details.canva && (
              <Button size="sm" disabled={!canvaBereit || laeuft} laedt={laeuft} onClick={() => void ausCanva()}>
                <Download />
                {t('marketing.post.ausCanva')}
              </Button>
            )}
          </>
        )}
        <input
          ref={datei}
          type="file"
          accept={MEDIEN_ANNEHMEN}
          className="hidden"
          aria-label={t('marketing.post.foto')}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void hochladen(f)
          }}
        />
      </div>
      {!canvaBereit && !fest && (
        <p className="text-muted-foreground text-xs">{t('marketing.post.canvaNichtVerbunden')}</p>
      )}
      {erstes && (
        <figure className="flex w-full max-w-md min-w-0 flex-col gap-1">
          <MediumAnsicht
            gross
            medium={medien.data?.[erstes]}
            alt={t('marketing.post.bildNr', { nr: 1 })}
            className="bg-muted max-h-[28rem] w-full rounded-lg border object-contain"
          />
          <figcaption className="text-muted-foreground text-xs">{t('marketing.post.wirdGepostet')}</figcaption>
        </figure>
      )}
      {post.bilder.length > 1 || (post.bilder.length === 1 && !fest) ? (
        <ul className="flex flex-wrap gap-2">
          {post.bilder.map((b, i) => (
            <li key={b} className="relative">
              <MediumAnsicht
                medium={medien.data?.[b]}
                alt={t('marketing.post.bildNr', { nr: i + 1 })}
                className={`size-16 rounded-md border object-cover ${i === 0 ? 'ring-primary ring-2' : ''}`}
              />
              {!fest && (
                <button
                  type="button"
                  aria-label={t('marketing.post.bildEntfernen')}
                  className="bg-surface absolute -top-2 -right-2 rounded-full border p-0.5"
                  onClick={() => {
                    onAenderung({ bilder: post.bilder.filter((x) => x !== b) })
                  }}
                >
                  <X className="size-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
