import { createPortal } from 'react-dom'
import { formatDatum } from '@/lib/format'
import { druckFirma } from '@/services/druckFirma'

/** Ein Brief zum Drucken: Empfänger-Adresse, Betreff und der volle Text (mit Signatur und PS). */
export interface Brief {
  id: string
  sprache: 'de' | 'fr'
  adresse: string
  betreff: string
  text: string
}

/** Absenderzeile und Ort aus dem Briefkopf der Firma (Dimension: Deutsch Muri, Französisch Bulle; Halora: Muri). */
function absender(sprache: 'de' | 'fr'): { zeile: string; ort: string } {
  const adresse = druckFirma().adresse(sprache)
  return { zeile: adresse.join(' · '), ort: (adresse.at(-1) ?? '').replace(/^\d+\s+/, '') }
}

/**
 * Briefe mit Briefkopf (Logo, Absenderzeile), Adresse im Fenster, Ort und Datum, Betreff fett und Text.
 * Jeder Brief auf eine eigene Seite. Papier ist weiss, darum feste Farben.
 */
export function BriefDruck({ briefe }: { briefe: Brief[] }) {
  return createPortal(
    <div className="druckbereich" style={{ fontFamily: 'Arial, sans-serif', fontSize: 11, color: '#10263f' }}>
      {briefe.map((b, i) => (
        <section key={b.id} style={{ breakAfter: i < briefe.length - 1 ? 'page' : 'auto', padding: '0 4mm' }}>
          <img src={druckFirma().logo(b.sprache)} alt={druckFirma().name} style={{ height: 40 }} />
          <hr style={{ border: 0, borderTop: '2px solid #f7931e', margin: '10px 0 6px' }} />
          <p style={{ fontSize: 8, color: '#5a6473', margin: '22mm 0 2mm' }}>{absender(b.sprache).zeile}</p>
          <p style={{ whiteSpace: 'pre-line', minHeight: '28mm', lineHeight: 1.4 }}>
            {b.adresse.split(', ').join('\n')}
          </p>
          <p style={{ margin: '10mm 0 6mm' }}>
            {absender(b.sprache).ort}, {formatDatum(new Date())}
          </p>
          <p style={{ fontWeight: 700, marginBottom: '6mm' }}>{b.betreff}</p>
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{b.text}</div>
        </section>
      ))}
    </div>,
    document.body,
  )
}
