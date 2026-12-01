import { Printer } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useDrucken } from '@/hooks/useDrucken'

/** Was auf dem Etikett eines Lagerplatzes steht. */
export interface EtikettInhalt {
  platz: string
  bereich: string | null
  artikel: string
  artikelnummer: string | null
}

/**
 * Drucksymbol beim Lagerplatz (Chris 01.12.2026: «damit wir die Beschriftung hinzufügen können»): druckt ein Etikett
 * 90 × 50 mm mit Platz gross, Bereich, Artikel und Artikelnummer zum Ausschneiden. Papier ist weiss, darum feste Farben.
 */
export function LagerEtikettKnopf({ inhalt, deaktiviert = false }: { inhalt: EtikettInhalt; deaktiviert?: boolean }) {
  const { t } = useTranslation()
  const druck = useDrucken()
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={deaktiviert}
        aria-label={t('einkauf.lager.etikett', { platz: inhalt.platz || inhalt.artikel })}
        title={t('einkauf.lager.etikett', { platz: inhalt.platz || inhalt.artikel })}
        onClick={(e) => {
          e.stopPropagation()
          druck.drucke()
        }}
      >
        <Printer />
      </Button>
      {druck.aktiv &&
        createPortal(
          <div className="druckbereich" style={{ fontFamily: 'Arial, sans-serif', color: '#10263f' }}>
            <div
              style={{
                width: '90mm',
                height: '50mm',
                border: '1px dashed #9aa3ad',
                padding: '4mm 5mm',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '3mm' }}>
                <span style={{ fontSize: 38, fontWeight: 700, lineHeight: 1 }}>{inhalt.platz || '–'}</span>
                {inhalt.bereich && <span style={{ fontSize: 12, color: '#5a6473' }}>{inhalt.bereich}</span>}
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>{inhalt.artikel}</div>
                {inhalt.artikelnummer && (
                  <div style={{ fontSize: 13, fontFamily: 'monospace', marginTop: '1mm' }}>{inhalt.artikelnummer}</div>
                )}
              </div>
              <div style={{ fontSize: 9, color: '#5a6473' }}>{t('einkauf.lager.etikettFuss')}</div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
