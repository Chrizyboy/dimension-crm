import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { anmelden } from './portalHilfen'

// Kundenportal: Telefon und E-Mail der Firma auf der Anmeldeseite und unter «Hilfe». Wird von portal.spec.ts
// aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function kontaktTests() {
  test.describe('Kundenportal: Halora erreichen', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Anmeldeseite: Telefon und E-Mail stehen da, bevor jemand angemeldet ist, auch französisch', async ({
      page,
    }) => {
      await page.goto('/')
      await expect(page.getByText('So erreichen Sie uns')).toBeVisible()
      const telefon = page.getByRole('link', { name: 'Telefon: +41 56 555 01 23' })
      await expect(telefon).toHaveAttribute('href', 'tel:+41565550123')
      await expect(page.getByRole('link', { name: 'E-Mail: info@test.local' })).toHaveAttribute(
        'href',
        'mailto:info@test.local',
      )
      // Gross genug für den Daumen.
      expect((await telefon.boundingBox())?.height).toBeGreaterThanOrEqual(44)
      expect(await page.context().cookies()).toHaveLength(0)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

      await page.getByRole('button', { name: 'Français' }).click()
      await expect(page.getByText('Pour nous joindre')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Téléphone : +41 56 555 01 23' })).toBeVisible()
      // Auch nach «Code senden» bleibt die Nummer stehen: genau dann braucht man sie.
      await page.getByRole('button', { name: 'Deutsch' }).click()
      await page.getByLabel('Ihre E-Mail-Adresse').fill('niemand@test.local')
      await page.getByRole('button', { name: 'Code senden' }).click()
      await expect(page.getByLabel(/Code aus der E-Mail/)).toBeVisible()
      await expect(page.getByRole('link', { name: 'Telefon: +41 56 555 01 23' })).toBeVisible()
    })

    test('Ohne hinterlegte Angaben steht nichts da, und was kein Telefon ist, wird kein Link', async ({ page }) => {
      await page.route('**/api/kontakt', (weg) =>
        weg.fulfill({ json: { ok: true, kontakt: { telefon: 'javascript:alert(1)', email: 'kein mail' } } }),
      )
      await page.goto('/')
      await expect(page.getByText(/Kein Code angekommen/)).toBeVisible()
      await expect(page.getByText('So erreichen Sie uns')).toHaveCount(0)
      await expect(page.locator('.kontaktlink')).toHaveCount(0)
    })

    test('Hilfe: «direkt erreichen» zeigt dieselbe Nummer neben der Ansprechperson', async ({ page }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Halora Energie AG direkt erreichen' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Telefon: +41 56 555 01 23' })).toHaveAttribute(
        'href',
        'tel:+41565550123',
      )
      await expect(page.getByRole('link', { name: 'E-Mail: info@test.local' })).toBeVisible()
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= innerWidth + 1')).toBe(true)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  })
}
