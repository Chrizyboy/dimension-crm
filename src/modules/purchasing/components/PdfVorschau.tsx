import { useQuery } from '@tanstack/react-query'
import { Download, Printer } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogInhalt } from '@/components/ui/dialog'
import { Skelett } from '@/components/ui/diverses'
import { herunterladen } from '@/lib/datei'
import { meldeFehler } from '@/services/fehler'
import { melde } from '@/services/meldungen'
import { pdfBilder } from '../lib/pdfBilder'

/** Was die Vorschau zeigt. */
export interface PdfDokument {
  titel: string
  datei: string
  bytes: Uint8Array
  /** Jede Vorschau neu zeichnen, auch beim gleichen Dateinamen. */
  nr: number
}

/** PDF über ein unsichtbares Fenster drucken; geht das nicht, öffnet es in einem neuen Fenster. */
function druckePdf(bytes: Uint8Array) {
  const adresse = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const rahmen = document.createElement('iframe')
  rahmen.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'
  rahmen.src = adresse
  rahmen.onload = () => {
    try {
      rahmen.contentWindow?.focus()
      rahmen.contentWindow?.print()
    } catch {
      window.open(adresse, '_blank', 'noopener')
    }
  }
  document.body.appendChild(rahmen)
  setTimeout(() => {
    rahmen.remove()
    URL.revokeObjectURL(adresse)
  }, 120_000)
}

/**
 * «Drucken» öffnet zuerst diese PDF-Vorschau (Chris 08.12.2026): Seiten ansehen, dann «Drucken» oder «Speichern».
 */
export function PdfVorschau({ dokument, onSchliessen }: { dokument: PdfDokument; onSchliessen: () => void }) {
  const { t } = useTranslation()
  const bilder = useQuery({
    queryKey: ['pdf-vorschau', dokument.datei, dokument.nr],
    queryFn: () => pdfBilder(dokument.bytes),
    gcTime: 0,
  })
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onSchliessen()
      }}
    >
      <DialogInhalt
        titel={dokument.titel}
        beschreibung={t('pdfVorschau.hinweis')}
        className="max-w-3xl"
        fuss={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                herunterladen(dokument.bytes as BlobPart, dokument.datei, 'application/pdf')
              }}
            >
              <Download />
              {t('pdfVorschau.speichern')}
            </Button>
            <Button
              onClick={() => {
                druckePdf(dokument.bytes)
              }}
            >
              <Printer />
              {t('pdfVorschau.drucken')}
            </Button>
          </>
        }
      >
        {bilder.isPending ? (
          <Skelett className="h-[60vh] w-full" />
        ) : bilder.isError ? (
          <p className="text-muted-foreground text-sm">{t('pdfVorschau.fehler')}</p>
        ) : (
          <div className="bg-muted flex flex-col items-center gap-3 rounded-lg p-3">
            {bilder.data.map((src, i) => (
              <img
                key={src.length + i}
                src={src}
                alt={t('pdfVorschau.seite', { nr: i + 1 })}
                className="w-full max-w-[42rem] rounded-sm bg-white shadow-sm"
              />
            ))}
          </div>
        )}
      </DialogInhalt>
    </Dialog>
  )
}

/** Ein PDF bauen und in der Vorschau zeigen; `laeuft` solange es entsteht. */
// eslint-disable-next-line react-refresh/only-export-components -- Hook gehört zur Vorschau, eine Datei bleibt übersichtlich.
export function usePdfVorschau() {
  const [dokument, setDokument] = useState<PdfDokument | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const zeige = useCallback(async (titel: string, datei: string, bauen: () => Promise<Uint8Array>) => {
    setLaeuft(true)
    try {
      setDokument({ titel, datei, bytes: await bauen(), nr: Date.now() })
    } catch (f) {
      meldeFehler(f, 'einkauf')
      melde('kritisch', { de: 'PDF konnte nicht erstellt werden', fr: 'Le PDF n’a pas pu être créé' })
    } finally {
      setLaeuft(false)
    }
  }, [])
  const vorschau = dokument ? (
    <PdfVorschau
      dokument={dokument}
      onSchliessen={() => {
        setDokument(null)
      }}
    />
  ) : null
  return { zeige, laeuft, vorschau }
}
