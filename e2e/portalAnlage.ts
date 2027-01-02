import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden } from './portalHilfen'

// Kundenportal: «Anlage» (Komponenten, Garantie-Fristen, Monitoring-Link, Wartungsvertrag, Service-Fälle). Wird von
// portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function anlageTests() {
  test.describe('Kundenportal: Ihre Anlage', () => {
    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: Komponenten mit Garantie, Monitoring, Wartung und Service-Fälle`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/projekt-fertig`)
        await anmelden(page)
        const bereiche = page.getByRole('navigation', { name: 'Bereiche' })
        await bereiche.getByRole('link', { name: 'Anlage' }).click()
        await expect(page.getByRole('heading', { name: 'Ihre Anlage', level: 1 })).toBeVisible()
        await expect(bereiche.getByRole('link', { name: 'Anlage' })).toHaveAttribute('aria-current', 'page')

        await expect(page.getByRole('heading', { name: 'Anlage mit 10 kWp', exact: true })).toBeVisible()
        await expect(page.getByText('In Betrieb seit 24.03.2027')).toBeVisible()
        await expect(page.getByText('Garantie auf die Anlage bis 24.03.2032')).toBeVisible()

        const teile = page.locator('section', { has: page.getByRole('heading', { name: 'Komponenten' }) })
        await expect(teile.getByRole('listitem')).toHaveCount(4)
        await expect(teile).toContainText('LONGi Hi-MO 6, 440 W · 30 Stück')
        await expect(teile).toContainText('Seriennummer HV2270012345')
        await expect(teile).toContainText('Garantie bis 24.03.2037')
        // Ohne eingetragenes Datum steht keine Frist da.
        await expect(teile.getByRole('listitem').nth(3)).not.toContainText('Garantie')

        const monitoring = page.getByRole('link', { name: /Überwachung öffnen/ })
        await expect(monitoring).toHaveAttribute('href', 'https://eu5.fusionsolar.huawei.com/')
        await expect(monitoring).toHaveAttribute('target', '_blank')
        await expect(monitoring).toHaveAttribute('rel', /noopener/)
        await expect(page.getByText('Paket Comfort')).toBeVisible()
        await expect(page.getByText('Nächste Wartung: 01.03.2028')).toBeVisible()

        const service = page.locator('section', { has: page.getByRole('heading', { name: 'Service und Reparaturen' }) })
        await expect(service.getByRole('listitem')).toHaveCount(2)
        await expect(service.getByRole('listitem').nth(0)).toContainText('Störung · S-2027-0031')
        await expect(service.getByRole('listitem').nth(0)).toContainText('Termin vereinbart')
        await expect(service.getByRole('listitem').nth(0)).toContainText('Einsatz: Freitag, 14. Mai, 9.30 Uhr')
        await expect(service.getByRole('listitem').nth(0)).toContainText('Garantiefall')
        await expect(service.getByRole('listitem').nth(1)).toContainText('Erledigt am 03.04.2027')

        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
        await page.getByRole('link', { name: 'Störung melden' }).click()
        await expect(page).toHaveURL(/#hilfe/)
      })
    }

    test('Auf Französisch', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.evaluate(`fetch('/api/sprache', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mein-halora': '1' },
        body: JSON.stringify({ sprache: 'fr' }),
      })`)
      await page.goto('/#anlage')
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Votre installation', level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Installation de 10 kWc', exact: true })).toBeVisible()
      await expect(page.getByText('Onduleur')).toBeVisible()
      await expect(page.getByText('Rendez-vous fixé')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Vor der Inbetriebnahme gibt es den Bereich «Anlage» nicht', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      await expect(
        page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name: 'Projekt' }),
      ).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name: 'Anlage' }),
      ).toHaveCount(0)
    })
  })
}
