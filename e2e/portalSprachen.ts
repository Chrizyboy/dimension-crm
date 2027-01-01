import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden } from './portalHilfen'

// Kundenportal: Halora bietet nur Deutsch an (Chris, 01.01.2027). Die französische Fassung bleibt im Portal und
// lässt sich über die Einstellung im CRM wieder einschalten. Wird von portal.spec.ts aufgerufen.

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function sprachenTests() {
  test.describe('Kundenportal: nur Deutsch', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/nur-deutsch`)
    })

    for (const [name, viewport] of [
      ['PC', { width: 1280, height: 800 }],
      ['Handy', { width: 390, height: 844 }],
    ] as const) {
      test.describe(name, () => {
        test.use({ viewport, locale: 'fr-CH' })

        test('Anmeldeseite: Deutsch, auch wenn das Gerät auf Französisch steht, und kein Umschalter', async ({
          page,
        }) => {
          await page.goto('/')
          await expect(page.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
          await expect(page.getByRole('button', { name: 'Code senden' })).toBeVisible()
          await expect(page.getByRole('button', { name: 'Français' })).toHaveCount(0)
          await expect(page.getByText(/Adresse e-mail|Envoyer le code/)).toHaveCount(0)
          expect(await page.evaluate<string>('document.documentElement.lang')).toBe('de')
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        })
      })
    }

    test('Ein Gerät, das sich Französisch gemerkt hat, sieht trotzdem Deutsch', async ({ page }) => {
      await page.addInitScript(`localStorage.setItem('mh_sprache', 'fr')`)
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Code senden' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Français' })).toHaveCount(0)
    })

    test('Ihr Zugang: keine Sprachwahl, und der Server nimmt Französisch nicht an', async ({ page }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      await page.getByRole('link', { name: 'Zugang verwalten' }).click()
      await expect(page.getByRole('heading', { name: 'Ihr Zugang', level: 1 })).toBeVisible()
      await expect(page.getByText('Sie melden sich mit hans.meier@test.local an.')).toBeVisible()
      await expect(page.getByLabel('Français')).toHaveCount(0)
      await expect(page.getByRole('group', { name: 'Sprache' })).toHaveCount(0)
      const status = await page.evaluate<number>(`fetch('/api/sprache', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mein-halora': '1' },
        body: JSON.stringify({ sprache: 'fr' }),
      }).then((r) => r.status)`)
      expect(status).toBe(400)
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Ihr Zugang', level: 1 })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  })

  test.describe('Kundenportal: Französisch wieder eingeschaltet', () => {
    test.use({ locale: 'fr-CH' })

    test('Bietet das Mandat beide Sprachen an, erscheint die Anmeldeseite wie bisher in der Sprache des Geräts', async ({
      page,
    }) => {
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Deutsch' })).toBeVisible()
      expect(await page.evaluate<string>('document.documentElement.lang')).toBe('fr')
    })
  })
}
