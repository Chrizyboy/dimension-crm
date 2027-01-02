import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { anmelden, zustand } from './portalHilfen'

// Kundenportal: Seite «Ihr Zugang». Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function zugangTests() {
  test.describe('Kundenportal: Ihr Zugang', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Sprache wählen: das Portal wechselt sofort und bleibt nach dem Neuladen französisch', async ({ page }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      await page.getByRole('link', { name: 'Zugang verwalten' }).click()
      await expect(page.getByRole('heading', { name: 'Ihr Zugang', level: 1 })).toBeVisible()
      await expect(page.getByText('Sie melden sich mit hans.meier@test.local an.')).toBeVisible()
      await page.getByLabel('Français').check()
      await expect(page.getByRole('heading', { name: 'Votre accès', level: 1 })).toBeVisible()
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Votre accès', level: 1 })).toBeVisible()
      await expect(page.getByText('Cohabitant')).toBeVisible()
      expect(await page.evaluate<string>('document.documentElement.lang')).toBe('fr')
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Wer Zugang hat: weitere Person einladen ist ein Wunsch an Halora, kein Versand aus dem Portal', async ({
      page,
    }) => {
      await anmelden(page)
      await page.goto('/#zugang')
      await expect(page.getByText('Hans Meier (Sie)')).toBeVisible()
      await expect(page.getByText(/Mitbewohnerin oder Mitbewohner · eingeladen, noch nicht angemeldet/)).toBeVisible()
      await page.getByText('Weitere Person einladen').click()
      await page.getByRole('button', { name: 'Einladung wünschen' }).click()
      await expect(page.getByText('Bitte geben Sie den Namen und eine gültige E-Mail-Adresse an.')).toBeVisible()
      expect((await zustand()).zaehler.anliegen).toBe(0)
      await page.getByLabel('Vorname und Name').fill('Petra Meier')
      await page.getByLabel('E-Mail-Adresse der Person').fill('petra.meier@test.local')
      await page.getByLabel('Mitlesen und Verträge mit mir unterschreiben').check()
      await page.getByRole('button', { name: 'Einladung wünschen' }).dblclick()
      await expect(page.locator('#z-dank')).toContainText('Ihr Wunsch ist bei uns angekommen. Wir prüfen ihn')
      expect((await zustand()).zaehler).toMatchObject({ anliegen: 1, vorgaenge: 1 })
      // Die Bestätigung steht im Bild, und derselbe Wunsch geht kein zweites Mal hinaus (Nachprüfung 2.1.2027).
      await expect(page.locator('#z-dank')).toBeInViewport()
      await page.getByText('Weitere Person einladen').click()
      await page.getByLabel('Vorname und Name').fill('Petra Meier')
      await page.getByLabel('E-Mail-Adresse der Person').fill('Petra.Meier@test.local')
      await page.getByRole('button', { name: 'Einladung wünschen' }).click()
      await expect(page.getByText('Diesen Wunsch haben Sie uns schon geschickt.')).toBeVisible()
      expect((await zustand()).zaehler.anliegen).toBe(1)
      await page.goto('/#hilfe')
      await expect(page.locator('.meldungsliste li')).toContainText(
        'Petra Meier, petra.meier@test.local. Gebäude: Sonnenweg 8, 5630 Muri. Recht: Mitlesen und Verträge mit mir unterschreiben.',
      )
    })

    test('Auf allen Geräten abmelden: beide Geräte sind draussen', async ({ page, browser }) => {
      await anmelden(page)
      const zweites = await browser.newContext({ viewport: { width: 390, height: 844 } })
      const handy = await zweites.newPage()
      await anmelden(handy)
      await page.goto('/#zugang')
      await page.reload()
      await expect(page.getByText('Sie sind im Moment auf 2 Geräten angemeldet.')).toBeVisible()
      // Erst die Rückfrage, dann wirklich abmelden.
      await page.getByRole('button', { name: 'Auf allen Geräten abmelden' }).click()
      await expect(page.getByText('Sie werden auf allen Geräten abgemeldet, auch auf diesem.')).toBeVisible()
      expect((await zustand()).sitzungen).toBe(2)
      // Neben der Rückfrage steht «Abbrechen», nicht das einfache «Abmelden»; abbrechen stellt alles zurück.
      await expect(page.getByRole('button', { name: 'Abmelden', exact: true })).toBeHidden()
      await page.getByRole('button', { name: 'Abbrechen' }).click()
      await expect(page.getByText('Sie werden auf allen Geräten abgemeldet, auch auf diesem.')).toBeHidden()
      await expect(page.getByRole('button', { name: 'Abmelden', exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Auf allen Geräten abmelden' }).click()
      await page.getByRole('button', { name: 'Ja, überall abmelden' }).click()
      await expect(page.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
      expect((await zustand()).sitzungen).toBe(0)
      expect(await page.context().cookies()).toEqual([])
      await handy.reload()
      await expect(handy.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
      await zweites.close()
    })
  })
}
