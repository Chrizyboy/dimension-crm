import { Printer } from 'lucide-react'
import qrcode from 'qrcode-generator'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useDrucken } from '@/hooks/useDrucken'
import { platzLink } from '../lib/lagerCode'

/** Was auf dem Etikett eines Lagerplatzes steht. */
export interface EtikettInhalt {
  platz: string
  bereich: string | null
  artikel: string
  artikelnummer: string | null
}

/** QR-Code als SVG (scharf im Druck), schwarz auf weiss. */
function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'M')
  q.addData(text)
  q.make()
  const n = q.getModuleCount()
  const felder: string[] = []
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) if (q.isDark(r, c)) felder.push(`M${String(c)} ${String(r)}h1v1h-1z`)
  return (
    <svg
      viewBox={`-1 -1 ${String(n + 2)} ${String(n + 2)}`}
      style={{ width: '22mm', height: '22mm' }}
      shapeRendering="crispEdges"
    >
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="#fff" />
      <path d={felder.join('')} fill="#000" />
    </svg>
  )
}

/**
 * Drucksymbol beim Lagerplatz (Chris 01.12.2026: «damit wir die Beschriftung hinzufügen können»): druckt ein Etikett
 * 90 × 50 mm mit Platz gross, Bereich, Artikel und Artikelnummer zum Ausschneiden. Papier ist weiss, darum feste Farben.
 * Seit 08.12.2026 mit QR-Code: am Handy scannen (in der App oder mit der Kamera) öffnet das Fach im Lager.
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
                gap: '3mm',
              }}
            >
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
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
                    <div style={{ fontSize: 13, fontFamily: 'monospace', marginTop: '1mm' }}>
                      {inhalt.artikelnummer}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 9, color: '#5a6473' }}>{t('einkauf.lager.etikettFuss')}</div>
              </div>
              {inhalt.platz && (
                <div style={{ alignSelf: 'center' }}>
                  <Qr text={platzLink(inhalt.platz)} />
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
