import { PenLine, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skelett } from '@/components/ui/diverses'
import { Karte, KarteInhalt, KarteKopf, KarteTitel } from '@/components/ui/karte'
import { Checkbox } from '@/components/ui/schalter'
import { fachFehlerSchluessel, zweisprachig } from '@/services/fachfehler'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import {
  bildAlsUnterschrift,
  entferneUnterschrift,
  ladeUnterschrift,
  ladeUnterschriftPortal,
  setzeUnterschriftPortal,
  speichereUnterschrift,
  type UnterschriftPortal,
} from '@/services/unterschrift'
import { UnterschriftZeichnen } from './UnterschriftZeichnen'

/**
 * «Meine Unterschrift» in Mein Konto: Bild hochladen (Foto oder Scan) oder direkt zeichnen. Sie wird nur in
 * Dokumente gesetzt, die die Person selbst aus dem CRM unterschreibt (z. B. Werkvertrag beim Senden). Wer für
 * Werkverträge aus dem Kundenportal unterschreiben kann, gibt sie dafür hier selbst frei (Entscheid 0079); ohne
 * dieses Häkchen setzt sie niemand in einen solchen Vertrag.
 */
export function UnterschriftKarte({ personId }: { personId: string }) {
  const { t } = useTranslation()
  const datei = useRef<HTMLInputElement>(null)
  const [bild, setBild] = useState<string | null | undefined>(undefined)
  const [zeichnen, setZeichnen] = useState(false)
  const [laeuft, setLaeuft] = useState(false)
  const [portal, setPortal] = useState<UnterschriftPortal | null>(null)

  const ladePortal = () => {
    ladeUnterschriftPortal()
      .then(setPortal)
      .catch((f: unknown) => {
        meldeFehler(f, 'unterschrift.portal')
      })
  }

  async function erlauben(an: boolean) {
    setLaeuft(true)
    try {
      setPortal(await setzeUnterschriftPortal(an))
      melde('ok', zweisprachig(an ? 'konto.unterschrift.portal.an' : 'konto.unterschrift.portal.aus'))
    } catch (f) {
      meldeFehler(f, 'unterschrift.portal')
      melde('kritisch', zweisprachig(fachFehlerSchluessel(f) ?? 'fachfehler.allgemein'))
    } finally {
      setLaeuft(false)
    }
  }

  const zeigen = (bytes: Uint8Array | null) => {
    setBild((alt) => {
      if (alt) URL.revokeObjectURL(alt)
      return bytes ? URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/png' })) : null
    })
  }

  useEffect(() => {
    ladeUnterschrift(personId)
      .then(zeigen)
      .catch((f: unknown) => {
        meldeFehler(f, 'unterschrift.laden')
        setBild(null)
      })
    ladePortal()
  }, [personId])

  async function ablegen(png: Blob) {
    setLaeuft(true)
    try {
      await speichereUnterschrift(personId, png)
      zeigen(new Uint8Array(await png.arrayBuffer()))
      ladePortal()
      melde('ok', { de: 'Unterschrift gespeichert', fr: 'Signature enregistrée' })
    } catch (f) {
      meldeFehler(f, 'unterschrift.speichern')
      melde('kritisch', { de: 'Unterschrift nicht gespeichert', fr: 'Signature non enregistrée' })
    } finally {
      setLaeuft(false)
    }
  }

  async function entfernen() {
    setLaeuft(true)
    try {
      // Ohne Unterschrift gilt auch die Freigabe fürs Kundenportal nicht mehr: zuerst zurücknehmen.
      if (portal?.erlaubt) await setzeUnterschriftPortal(false)
      await entferneUnterschrift(personId)
      zeigen(null)
      ladePortal()
      melde('ok', { de: 'Unterschrift entfernt', fr: 'Signature supprimée' })
    } catch (f) {
      meldeFehler(f, 'unterschrift.entfernen')
    } finally {
      setLaeuft(false)
    }
  }

  return (
    <Karte>
      <KarteKopf>
        <KarteTitel>{t('konto.unterschrift.titel')}</KarteTitel>
      </KarteKopf>
      <KarteInhalt className="flex flex-col gap-4 text-sm">
        <p className="text-muted-foreground">{t('konto.unterschrift.text')}</p>
        {bild === undefined ? (
          <Skelett className="h-20" />
        ) : bild ? (
          // Weisser Grund wie Papier, damit die Tinte in beiden Darstellungen gleich aussieht.
          <div className="border-border flex justify-center rounded-md border bg-white p-2">
            <img src={bild} alt={t('konto.unterschrift.bild')} className="h-16 w-auto" />
          </div>
        ) : (
          <p className="text-muted-foreground">{t('konto.unterschrift.keine')}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            laedt={laeuft}
            onClick={() => {
              setZeichnen(true)
            }}
          >
            <PenLine />
            {t('konto.unterschrift.zeichnen')}
          </Button>
          <Button variant="secondary" disabled={laeuft} onClick={() => datei.current?.click()}>
            <Upload />
            {t('konto.unterschrift.hochladen')}
          </Button>
          {bild && (
            <Button variant="ghost" disabled={laeuft} onClick={() => void entfernen()}>
              <Trash2 />
              {t('konto.unterschrift.entfernen')}
            </Button>
          )}
          <input
            ref={datei}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            aria-label={t('konto.unterschrift.hochladen')}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              bildAlsUnterschrift(f)
                .then(ablegen)
                .catch((x: unknown) => {
                  meldeFehler(x, 'unterschrift.bild')
                  melde('kritisch', { de: 'Bild nicht lesbar', fr: 'Image illisible' })
                })
            }}
          />
        </div>
        {portal?.vorgesehen && (
          <div className="border-border flex flex-col gap-1 border-t pt-3">
            <label className="flex items-start gap-2 font-medium">
              <Checkbox
                className="mt-0.5"
                checked={portal.erlaubt}
                disabled={laeuft || !bild}
                onCheckedChange={(an) => void erlauben(an === true)}
              />
              {t('konto.unterschrift.portal.schalter')}
            </label>
            <p className="text-muted-foreground text-xs">
              {t(bild ? 'konto.unterschrift.portal.text' : 'konto.unterschrift.portal.zuerst')}
            </p>
          </div>
        )}
      </KarteInhalt>
      {zeichnen && (
        <UnterschriftZeichnen
          onSchliessen={() => {
            setZeichnen(false)
          }}
          onFertig={(png) => {
            setZeichnen(false)
            void ablegen(png)
          }}
        />
      )}
    </Karte>
  )
}
