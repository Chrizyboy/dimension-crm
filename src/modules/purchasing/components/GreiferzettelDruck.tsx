import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { formatDatum } from '@/lib/format'
import { formatMenge } from '../lib/anzeige'
import type { GreiferZeile } from '../types'

/**
 * Greiferzettel auf Papier: nach Lagerplatz, damit man einmal durchs Lager geht; Kästchen «Gegriffen» und
 * «Stimmt nicht» zum Abhaken. Papier ist weiss, darum feste Farben wie bei den anderen Druckblättern.
 */
export function GreiferzettelDruck({ titel, zeilen }: { titel: string; zeilen: GreiferZeile[] }) {
  const { t, i18n } = useTranslation()
  const zelle = { borderBottom: '1px solid #c9ced6', padding: '6px 4px', textAlign: 'left' as const }
  const rechts = { ...zelle, textAlign: 'right' as const }
  return createPortal(
    <div className="druckbereich" style={{ fontFamily: 'Arial, sans-serif', fontSize: 11, color: '#10263f' }}>
      <img
        src={`./logo/logo-hell-${i18n.language === 'fr' ? 'fr' : 'de'}.png`}
        alt="Dimension Solaire"
        style={{ height: 36 }}
      />
      <hr style={{ border: 0, borderTop: '2px solid #f7931e', margin: '10px 0 14px' }} />
      <h1 style={{ fontSize: 17, fontWeight: 700 }}>{t('greifer.titel')}</h1>
      <p style={{ color: '#5a6473', margin: '4px 0 14px' }}>
        {titel} · {formatDatum(new Date())}
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={zelle}>{t('greifer.platz')}</th>
            <th style={zelle}>{t('greifer.nummer')}</th>
            <th style={zelle}>{t('greifer.artikel')}</th>
            <th style={rechts}>{t('greifer.menge')}</th>
            <th style={rechts}>{t('greifer.frei')}</th>
            <th style={rechts}>{t('greifer.bestellen')}</th>
            <th style={{ ...zelle, width: 60 }}>{t('greifer.gegriffen')}</th>
            <th style={{ ...zelle, width: 60 }}>{t('greifer.stimmtNicht')}</th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z) => (
            <tr key={z.nr}>
              <td style={{ ...zelle, fontFamily: 'monospace', fontWeight: 700 }}>{z.lagerplatz ?? '–'}</td>
              <td style={{ ...zelle, fontFamily: 'monospace' }}>{z.artikelnummer ?? '–'}</td>
              <td style={zelle}>{z.artikel ?? z.bezeichnung}</td>
              <td style={{ ...rechts, fontWeight: 700 }}>
                {formatMenge(z.menge)} {z.einheit}
              </td>
              <td style={rechts}>{z.artikel_id ? formatMenge(z.frei + z.reserviert) : '–'}</td>
              <td style={{ ...rechts, fontWeight: z.zu_bestellen > 0 ? 700 : 400 }}>
                {z.zu_bestellen > 0 ? formatMenge(z.zu_bestellen) : '–'}
              </td>
              <td style={zelle}>☐</td>
              <td style={zelle}>☐</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: 28 }}>{t('greifer.visum')} ______________________</p>
    </div>,
    document.body,
  )
}
