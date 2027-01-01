import { Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { zweisprachig } from '@/services/fachfehler'
import { bildAlsPortrait, ladePortrait, setzePortrait } from '@/services/portrait'

/**
 * «Mein Foto» in Mein Konto: erscheint im Kundenportal und in Kundenmails neben dem eigenen Namen. Nur die Person
 * selbst lädt es hoch; ohne Foto zeigt das Portal den Anfangsbuchstaben.
 */
export function PortraitKarte({ personId }: { personId: string }) {
  const { t } = useTranslation()
  const datei = useRef<HTMLInputElement>(null)
  const [bild, setBild] = useState<string | null | undefined>(undefined)
  const [laeuft, setLaeuft] = useState(false)

  useEffect(() => {
    ladePortrait(personId)
      .then(setBild)
      .catch((f: unknown) => {
        meldeFehler(f, 'portrait.laden')
        setBild(null)
      })
  }, [personId])

  async function ablegen(quelle: Blob | null) {
    setLaeuft(true)
    try {
      const neu = quelle ? await bildAlsPortrait(quelle) : null
      await setzePortrait(neu)
      setBild(neu)
      melde('ok', zweisprachig(neu ? 'konto.portrait.gespeichert' : 'konto.portrait.entfernt'))
    } catch (f) {
      meldeFehler(f, 'portrait.speichern')
      melde('kritisch', zweisprachig('konto.portrait.fehler'))
    } finally {
      setLaeuft(false)
    }
  }

  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('konto.portrait.titel')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-4 text-sm">
        <p className="text-muted-foreground">{t('konto.portrait.text')}</p>
        <div className="flex flex-wrap items-center gap-4">
          {bild === undefined ? (
            <Skelett className="size-20 rounded-full" />
          ) : bild ? (
            <img
              src={bild}
              alt={t('konto.portrait.bild')}
              className="border-border size-20 rounded-full border object-cover"
            />
          ) : (
            <p className="text-muted-foreground">{t('konto.portrait.keines')}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" laedt={laeuft} onClick={() => datei.current?.click()}>
              <Upload />
              {t(bild ? 'konto.portrait.ersetzen' : 'konto.portrait.hochladen')}
            </Button>
            {bild && (
              <Button variant="ghost" disabled={laeuft} onClick={() => void ablegen(null)}>
                <Trash2 />
                {t('konto.portrait.entfernen')}
              </Button>
            )}
          </div>
          <input
            ref={datei}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            aria-label={t('konto.portrait.hochladen')}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void ablegen(f)
            }}
          />
        </div>
      </KarteInhalt>
    </Karte>
  )
}
