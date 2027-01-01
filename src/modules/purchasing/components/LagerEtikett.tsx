import { Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { platzLink } from '../lib/lagerCode'
import { dateiname } from '../lib/druckBlaetter'
import { etikettPdf } from '../services/etikettPdf'
import { usePdfVorschau } from './PdfVorschau'
import { druckFirma } from '@/services/druckFirma'

/** Was auf dem Etikett eines Lagerplatzes steht. */
export interface EtikettInhalt {
  platz: string
  bereich: string | null
  artikel: string
  artikelnummer: string | null
}

/**
 * Drucksymbol beim Lagerplatz (Chris 01.12.2026: «damit wir die Beschriftung hinzufügen können»): Etikett 90 × 50 mm
 * mit Platz gross, Bereich, Artikel, Artikelnummer und QR-Code (am Handy scannen öffnet das Fach). Seit 08.12.2026
 * öffnet es zuerst die PDF-Vorschau in Etikettengrösse.
 */
export function LagerEtikettKnopf({ inhalt, deaktiviert = false }: { inhalt: EtikettInhalt; deaktiviert?: boolean }) {
  const { t } = useTranslation()
  const pdf = usePdfVorschau()
  const text = t('einkauf.lager.etikett', { platz: inhalt.platz || inhalt.artikel })
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={deaktiviert}
        laedt={pdf.laeuft}
        aria-label={text}
        title={text}
        onClick={(e) => {
          e.stopPropagation()
          void pdf.zeige(text, dateiname('Etikett', inhalt.platz || inhalt.artikel), () =>
            etikettPdf({
              ...inhalt,
              fuss: t('einkauf.lager.etikettFuss', { firma: druckFirma().name }),
              link: inhalt.platz ? platzLink(inhalt.platz) : null,
            }),
          )
        }}
      >
        <Printer />
      </Button>
      {pdf.vorschau}
    </>
  )
}
