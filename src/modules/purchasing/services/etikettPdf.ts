import qrcode from 'qrcode-generator'
import { sicher } from './listePdf'
import { druckFirma } from '@/services/druckFirma'

const MM = 72 / 25.4

/** Was auf dem Etikett eines Lagerplatzes steht. */
export interface EtikettDaten {
  platz: string
  bereich: string | null
  artikel: string
  artikelnummer: string | null
  fuss: string
  /** Link im QR-Code (öffnet das Fach am Handy); ohne Platz kein Code. */
  link: string | null
}

/**
 * Etikett eines Lagerplatzes als PDF, eine Seite 90 × 50 mm (Platz gross, Bereich, Artikel, Nummer, QR-Code). So zeigt
 * «Drucken» zuerst die Vorschau und druckt danach in genau dieser Grösse (Chris 08.12.2026).
 */
export async function etikettPdf(e: EtikettDaten): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  doc.setTitle(sicher(`Etikett ${e.platz}`))
  doc.setAuthor(druckFirma().name)
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const fett = await doc.embedFont(StandardFonts.HelveticaBold)
  const mono = await doc.embedFont(StandardFonts.Courier)
  const b = 90 * MM
  const h = 50 * MM
  const seite = doc.addPage([b, h])
  const navy = rgb(0.063, 0.149, 0.247)
  const grau = rgb(0.353, 0.392, 0.451)
  const rand = 5 * MM
  const qr = e.link ? 22 * MM : 0
  const textBreite = b - 2 * rand - (qr ? qr + 3 * MM : 0)

  const passend = (s: string, font: typeof normal, groesse: number) => {
    let r = sicher(s)
    if (font.widthOfTextAtSize(r, groesse) <= textBreite) return r
    while (r.length > 1 && font.widthOfTextAtSize(`${r}…`, groesse) > textBreite) r = r.slice(0, -1)
    return `${r.trimEnd()}…`
  }

  seite.drawText(passend(e.platz || '-', fett, 30), { x: rand, y: h - rand - 26, size: 30, font: fett, color: navy })
  if (e.bereich) {
    seite.drawText(passend(e.bereich, normal, 9), { x: rand, y: h - rand - 38, size: 9, font: normal, color: grau })
  }
  seite.drawText(passend(e.artikel, fett, 11), { x: rand, y: 17 * MM, size: 11, font: fett, color: navy })
  if (e.artikelnummer) {
    seite.drawText(passend(e.artikelnummer, mono, 10), { x: rand, y: 12 * MM, size: 10, font: mono, color: navy })
  }
  seite.drawText(passend(e.fuss, normal, 6.5), { x: rand, y: rand - 1, size: 6.5, font: normal, color: grau })

  if (e.link) {
    const q = qrcode(0, 'M')
    q.addData(e.link)
    q.make()
    const n = q.getModuleCount()
    const zelle = qr / n
    const x0 = b - rand - qr
    const y0 = (h - qr) / 2
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (q.isDark(r, c))
          seite.drawRectangle({
            x: x0 + c * zelle,
            y: y0 + (n - 1 - r) * zelle,
            width: zelle,
            height: zelle,
            color: rgb(0, 0, 0),
          })
  }
  return doc.save()
}
