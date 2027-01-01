import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: «Zahlungen und Rechnungen» (Zahlungsplan mit Raten, übrige Rechnungen, PDF öffnen). Wird von
// portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function rechnungenTests() {
  test.describe('Kundenportal: Zahlungen und Rechnungen', () => {
    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: Zahlungsplan mit Stand je Rate, Rechnung öffnen`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/projekt`)
        await anmelden(page)
        await page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name: 'Unterlagen' }).click()
        // Die Unterlagen sagen kurz, was offen ist, und führen hin.
        const kurz = page.locator('section', { has: page.getByRole('heading', { name: 'Zahlungen und Rechnungen' }) })
        await expect(kurz).toContainText('30 % bei Montagebeginn')
        await expect(kurz).toContainText('Offen, zahlbar bis 01.03.2027')
        await expect(kurz.getByRole('button', { name: 'Rechnung öffnen' })).toHaveCount(0)
        await kurz.getByRole('link', { name: 'Alle Zahlungen ansehen' }).click()
        await expect(page.getByRole('heading', { name: 'Zahlungen und Rechnungen', level: 1 })).toBeVisible()
        await expect(
          page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name: 'Unterlagen' }),
        ).toHaveAttribute('aria-current', 'page')

        await expect(page.getByText("CHF 15'380.00 von CHF 38'450.00 bezahlt")).toBeVisible()
        const raten = page.locator('.zahlungsplan .zahlung')
        await expect(raten).toHaveCount(3)
        await expect(raten.nth(0)).toContainText('40 % bei Vertragsunterzeichnung')
        await expect(raten.nth(0)).toContainText('Bezahlt am 26.01.2027')
        await expect(raten.nth(0)).toContainText('Rechnung RE-2027-0012 vom 19.01.2027')
        await expect(raten.nth(0)).toContainText("CHF 15'380.00")
        await expect(raten.nth(1)).toContainText('Offen, zahlbar bis 01.03.2027')
        await expect(raten.nth(2)).toContainText('Wird später verrechnet')
        await expect(raten.nth(2).getByRole('button', { name: 'Rechnung öffnen' })).toHaveCount(0)
        // Die Seite mahnt nicht.
        await expect(page.getByText(/überfällig|Mahnung/i)).toHaveCount(0)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)

        // Das PDF kommt über einen Link vom Server.
        // Die Rechnung öffnet in einem neuen Fenster: Das Portal bleibt offen, «Zurück» führt nie auf einen toten Link.
        // Geprüft wird die Anfrage nach dem PDF, nicht was das Fenster zeigt: je nach Browser zeigt es das PDF an oder
        // lädt es herunter (so in der automatischen Prüfung), und dann lädt die Adresse im Fenster nie fertig.
        const [fenster, datei] = await Promise.all([
          page.waitForEvent('popup'),
          page.context().waitForEvent('request', (r) => /\/datei\/.*\.pdf/.test(r.url())),
          raten.nth(1).getByRole('button', { name: 'Rechnung öffnen' }).click(),
        ])
        expect(datei.url()).toMatch(/\/datei\/.*\.pdf/)
        await fenster.close()
        await expect(page.getByRole('heading', { name: 'Zahlungen und Rechnungen' })).toBeVisible()
        expect((await zustand()).zaehler.rechnungGeoeffnet).toBe(1)
      })
    }

    test('Alles bezahlt, eine Wartungsrechnung offen, auf Französisch', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.evaluate(`fetch('/api/sprache', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mein-halora': '1' },
        body: JSON.stringify({ sprache: 'fr' }),
      })`)
      await page.goto('/#rechnungen')
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Paiements et factures', level: 1 })).toBeVisible()
      await expect(page.getByText("CHF 38'450.00 payés sur CHF 38'450.00")).toBeVisible()
      const weitere = page.locator('section', { has: page.getByRole('heading', { name: 'Autres factures' }) })
      await expect(weitere).toContainText('Contrat d’entretien Comfort 2027')
      await expect(weitere).toContainText('À payer jusqu’au 02.05.2027')
      // Ohne PDF im Portal steht da, wo die Rechnung zu finden ist, statt nur ein Betrag ohne Weg zum Bezahlen.
      await expect(weitere).toContainText('Vous avez reçu cette facture par e-mail ou par la poste')
      await expect(weitere.getByRole('button', { name: 'Ouvrir la facture' })).toHaveCount(0)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Ohne Auftrag: kein Hinweis bei den Unterlagen, die Seite sagt, wann etwas erscheint', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await anmelden(page)
      await page.goto('/#unterlagen')
      await expect(page.getByRole('heading', { name: 'Zahlungen und Rechnungen' })).toHaveCount(0)
      await page.goto('/#rechnungen')
      await expect(page.getByText(/Hier erscheinen Ihr Zahlungsplan und Ihre Rechnungen/)).toBeVisible()
    })
  })
}
