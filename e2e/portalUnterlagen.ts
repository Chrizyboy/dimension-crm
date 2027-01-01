import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { anmelden, zustand } from './portalHilfen'

// Kundenportal: «Unterlagen für uns» (Stromrechnung, Fotos hochladen). Wird von portal.spec.ts aufgerufen
// (gleiche Attrappe, nacheinander).

const PDF = { name: 'Strom März 2026.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 erfunden') }
const foto = (name: string) => ({
  name,
  mimeType: 'image/jpeg',
  buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]),
})

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function unterlagenTests() {
  test.describe('Kundenportal: Unterlagen für uns', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Stromrechnung hochladen: sie kommt genau einmal an und steht danach in der Liste', async ({ page }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Unterlagen', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Unterlagen für uns' })).toBeVisible()
      await expect(page.getByText('PDF oder Foto, höchstens 15 MB je Datei.')).toBeVisible()
      await page.getByLabel('Stromrechnung wählen').setInputFiles(PDF)
      await expect(page.locator('#u-dank')).toHaveText('Vielen Dank. Ihre Datei ist bei uns angekommen.')
      const zeile = page.locator('.angekommen li')
      await expect(zeile).toHaveCount(1)
      await expect(zeile).toContainText('Strom März 2026.pdf')
      await expect(zeile).toContainText(/Stromrechnung · \d\d\.\d\d\.\d{4} · 1 KB/)
      await expect(zeile).toContainText('angekommen')
      expect((await zustand()).zaehler).toMatchObject({ uploads: 1, abgelegt: 1, dokumente: 1 })
      // Nach dem Neuladen steht sie immer noch da, und nichts ist doppelt.
      await page.reload()
      await expect(page.locator('.angekommen li')).toHaveCount(1)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
    })

    test('Funkloch nach dem Hochladen: der zweite Versuch legt kein zweites Dokument an', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#unterlagen')
      let erste = true
      await page.route('**/api/hochladen', async (weg) => {
        if (!erste) return weg.continue()
        erste = false
        // Die Datei kommt beim Server an, aber die Antwort geht unterwegs verloren.
        await weg.fetch()
        await weg.abort('connectionfailed')
      })
      await page.getByLabel('Stromrechnung wählen').setInputFiles(PDF)
      await expect(page.getByText('Noch nicht hochgeladen: Es besteht keine Verbindung.')).toBeVisible()
      expect((await zustand()).zaehler.dokumente).toBe(1)
      await page.getByRole('button', { name: 'Noch einmal versuchen' }).click()
      await expect(page.locator('#u-dank')).toBeVisible()
      await expect(page.locator('.angekommen li')).toHaveCount(1)
      expect((await zustand()).zaehler).toMatchObject({ uploads: 2, abgelegt: 1, dokumente: 1 })
    })

    test('Mehrere Fotos auf einmal, falsches Format und zu grosse Datei werden sauber getrennt', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#unterlagen')
      await page.getByLabel('Fotos', { exact: true }).check()
      await expect(page.getByText(/Zum Beispiel vom Dach, vom Zählerkasten/)).toBeVisible()
      await page
        .getByLabel('Fotos wählen')
        .setInputFiles([
          foto('Dach.jpg'),
          foto('Zähler.jpg'),
          { name: 'Notiz.txt', mimeType: 'text/plain', buffer: Buffer.from('Hallo') },
          { name: 'Riesig.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(15 * 1024 * 1024 + 1, 1) },
        ])
      await expect(page.locator('#u-dank')).toHaveText('Vielen Dank. 2 Dateien sind bei uns angekommen.')
      await expect(page.locator('.angekommen li')).toHaveCount(2)
      await expect(page.locator('.angekommen')).toContainText('Zähler.jpg')
      const offen = page.locator('.dateien li')
      await expect(offen).toHaveCount(2)
      await expect(offen.filter({ hasText: 'Notiz.txt' })).toContainText('Dieses Format können wir nicht annehmen.')
      await expect(offen.filter({ hasText: 'Riesig.jpg' })).toContainText('Diese Datei ist grösser als 15 MB.')
      // Was sicher abgelehnt würde, geht gar nicht erst auf die Reise.
      expect((await zustand()).zaehler).toMatchObject({ uploads: 2, abgelegt: 2, dokumente: 2 })
      await offen.filter({ hasText: 'Notiz.txt' }).getByRole('button', { name: 'Entfernen' }).click()
      await expect(offen).toHaveCount(1)
    })

    test('Eine Datei, die sich nur als Foto ausgibt, weist der Portal-Server ab', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#unterlagen')
      await page.getByLabel('Anderes Dokument').check()
      await page
        .getByLabel('Datei wählen')
        .setInputFiles({ name: 'bild.png', mimeType: 'image/png', buffer: Buffer.from('<html>kein Bild</html>') })
      await expect(page.locator('.dateien li')).toContainText('Dieses Format können wir nicht annehmen.')
      expect((await zustand()).zaehler).toMatchObject({ uploads: 0, dokumente: 0 })
    })
  })

  test.describe('Kundenportal am PC: Unterlagen für uns', () => {
    test.use({ viewport: { width: 1280, height: 800 } })

    test('Die Karte ist auch am PC bedienbar, auf Französisch übersetzt', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#zugang')
      await page.getByLabel('Français').check()
      await page.goto('/#unterlagen')
      await expect(page.getByRole('heading', { name: 'Documents pour nous' })).toBeVisible()
      await page.getByLabel('Choisir la facture').setInputFiles(PDF)
      await expect(page.locator('#u-dank')).toHaveText('Merci. Nous avons bien reçu votre fichier.')
      await expect(page.locator('.angekommen li')).toContainText(/Facture d’électricité · .* · 1 Ko/)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  })
}
