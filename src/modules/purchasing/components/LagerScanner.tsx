import { Camera } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface Erkannt {
  rawValue: string
}
interface Detektor {
  detect: (bild: HTMLVideoElement) => Promise<Erkannt[]>
}

/**
 * Strichcode-Leser: am Android-Handy der eingebaute `BarcodeDetector`, sonst (iPhone, Windows) zxing als WebAssembly
 * aus dem eigenen Paket, ohne Internet-Dienst. Erst beim Öffnen geladen.
 */
async function ladeDetektor(): Promise<Detektor> {
  const eigen = (window as unknown as { BarcodeDetector?: new () => Detektor }).BarcodeDetector
  if (eigen) return new eigen()
  const [{ BarcodeDetector, prepareZXingModule }, wasm] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  prepareZXingModule({
    overrides: { locateFile: (pfad: string, vorne: string) => (pfad.endsWith('.wasm') ? wasm.default : vorne + pfad) },
  })
  return new BarcodeDetector({
    formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'data_matrix', 'upc_a', 'itf'],
  })
}

/**
 * Kamera öffnen und den ersten Code lesen (Chris 08.12.2026: «mit dem Handy scannen»): QR-Code auf dem
 * Platz-Etikett, Strichcode (EAN) auf der Packung oder die Artikelnummer. Ohne Kamera oder Erlaubnis tippt man den
 * Code ein. Das Handy vibriert kurz, sobald etwas erkannt ist.
 */
export function LagerScanner({ onCode, onSchliessen }: { onCode: (roh: string) => void; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const video = useRef<HTMLVideoElement>(null)
  const [fehler, setFehler] = useState(false)
  const [getippt, setGetippt] = useState('')
  const gemeldet = useRef(onCode)
  useEffect(() => {
    gemeldet.current = onCode
  }, [onCode])

  useEffect(() => {
    // Objekt statt Variable: das Aufräumen setzt es, während die Schleife noch läuft.
    const zu = { aus: false }
    let strom: MediaStream | null = null
    let uhr = 0
    void (async () => {
      try {
        strom = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 } },
          audio: false,
        })
        const v = video.current
        if (zu.aus || !v) return
        v.srcObject = strom
        await v.play()
        const leser = await ladeDetektor()
        const schauen = async () => {
          if (zu.aus) return
          const treffer = v.readyState >= 2 ? await leser.detect(v).catch(() => []) : []
          const roh = treffer.find((x) => x.rawValue.trim())?.rawValue
          if (roh) {
            zu.aus = true
            if ('vibrate' in navigator) navigator.vibrate(60)
            gemeldet.current(roh.trim())
            return
          }
          uhr = window.setTimeout(() => void schauen(), 200)
        }
        void schauen()
      } catch {
        if (!zu.aus) setFehler(true)
      }
    })()
    return () => {
      zu.aus = true
      window.clearTimeout(uhr)
      for (const s of strom?.getTracks() ?? []) s.stop()
    }
  }, [])

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt art="seite" titel={t('lagerHandy.kameraTitel')} beschreibung={t('lagerHandy.kameraHinweis')}>
        <div className="flex flex-col gap-3">
          {fehler ? (
            <p className="bg-surface-2 text-muted-foreground flex items-center gap-2 rounded-lg p-4 text-sm">
              <Camera className="size-4 shrink-0" />
              {t('lagerHandy.keineKamera')}
            </p>
          ) : (
            <div className="relative overflow-hidden rounded-xl bg-black">
              <video ref={video} className="aspect-[3/4] w-full object-cover" muted playsInline />
              {/* Zielrahmen, damit man weiss, wohin der Code gehört. */}
              <div
                className="pointer-events-none absolute inset-x-[12%] top-1/3 h-1/3 rounded-xl border-4 shadow-[0_0_0_999px_rgb(0_0_0/0.35)]"
                style={{ borderColor: '#ffd400' }}
              />
            </div>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (getippt.trim()) onCode(getippt.trim())
            }}
          >
            <Input
              value={getippt}
              onChange={(e) => {
                setGetippt(e.target.value)
              }}
              placeholder={t('lagerHandy.tippen')}
              aria-label={t('lagerHandy.tippen')}
              inputMode="text"
              autoCapitalize="characters"
            />
            <Button type="submit" variant="secondary" disabled={!getippt.trim()}>
              {t('lagerHandy.suchen')}
            </Button>
          </form>
        </div>
      </DialogInhalt>
    </Dialog>
  )
}
