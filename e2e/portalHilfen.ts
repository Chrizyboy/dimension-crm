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
