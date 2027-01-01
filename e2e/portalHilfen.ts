import { expect, type Page } from '@playwright/test'

// Gemeinsames der Portal-Tests: Adresse der Attrappe, Anmelden der erfundenen Testperson, Zähler lesen.

export const ATTRAPPE = 'http://127.0.0.1:8799'
export const EMAIL = 'hans.meier@test.local'

export interface Zustand {
  sitzungen: number
  zaehler: {
    unterschreiben: number
    beleg: number
    abschluss: number
    code: number
    anliegen: number
    vorgaenge: number
    uploads: number
    abgelegt: number
    dokumente: number
    terminBestaetigen: number
    terminBestaetigt: number
    terminWunsch: number
    wunsch: number
    wunschGeaendert: number
    vertragVorbereitet: number
    vertragAbgelegt: number
    vertragFassungen: number
    vertragPdf: number
    rechnungGeoeffnet: number
    anfrage: number
    uploadGeoeffnet: number
    protokollGeoeffnet: number
    zurueckgezogen: number
    anhaenge: number
    rueckfrage: number
    varianteGewaehlt: number
    varianteGeoeffnet: number
  }
}

/** Liest, was die Attrappe gezählt hat. */
export const zustand = async (): Promise<Zustand> => (await (await fetch(`${ATTRAPPE}/zustand`)).json()) as Zustand

/** Meldet die erfundene Testperson an (Code aus der Attrappe). */
export async function anmelden(page: Page) {
  await page.goto('/')
  await page.getByLabel('Ihre E-Mail-Adresse').fill(EMAIL)
  await page.getByRole('button', { name: 'Code senden' }).click()
  await page.getByLabel(/Code aus der E-Mail/).fill('123456')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await expect(page.getByText('Wo wir stehen')).toBeVisible()
}

/**
 * Unterschreibt von Hand im Feld auf der Seite «Werkvertrag unterschreiben»: zwei Striche mit der Maus (am Handy zählt
 * sie als Finger). Erst danach lässt sich der Code anfordern.
 */
export async function unterschreibeVonHand(page: Page) {
  const feld = page.getByRole('img', { name: /Feld für Ihre Unterschrift/ })
  // In die Mitte holen: am unteren Rand läge das Feld am Handy unter der festen Leiste der Bereiche.
  await page.evaluate("document.querySelector('.unterschrift-leinwand')?.scrollIntoView({ block: 'center' })")
  const r = await feld.boundingBox()
  if (!r) throw new Error('Das Feld für die Unterschrift fehlt.')
  // Zwei Striche als Punkte in Anteilen des Felds.
  const striche: [number, number][][] = [
    [
      [0.12, 0.7],
      [0.2, 0.3],
      [0.28, 0.72],
      [0.36, 0.35],
      [0.46, 0.68],
      [0.58, 0.42],
    ],
    [
      [0.62, 0.55],
      [0.72, 0.5],
      [0.84, 0.58],
    ],
  ]
  for (const strich of striche) {
    let erster = true
    for (const [x, y] of strich) {
      await page.mouse.move(r.x + r.width * x, r.y + r.height * y, { steps: erster ? 1 : 6 })
      if (erster) await page.mouse.down()
      erster = false
    }
    await page.mouse.up()
  }
}
