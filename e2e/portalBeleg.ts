import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { anmelden, unterschreibeVonHand, zustand } from './portalHilfen'

// Kundenportal: Nachweis nach der Unterschrift des Werkvertrags («Nachweis als PDF»). Wird von portal.spec.ts
// aufgerufen (gleiche Attrappe, nacheinander).

const BELEG = '/api/beleg.pdf?f=11111111-1111-4111-8111-111111111111'

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function belegTests() {
  test.describe('Kundenportal: Nachweis der Unterschrift', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Erst nach der Unterschrift gibt es den Nachweis, als PDF zum Herunterladen und nur mit Sitzung', async ({
      page,
      browser,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      // Vorher: kein Knopf, und auch die Adresse direkt gibt nichts her.
      await expect(page.getByRole('link', { name: 'Nachweis als PDF' })).toHaveCount(0)
      const vorher = await page.request.get(BELEG)
      expect(vorher.status()).toBe(404)
      expect(await vorher.json()).toEqual({ ok: false, fehler: 'beleg' })

      await page.getByLabel(/Ich habe den Werkvertrag/).check()
      await page.getByLabel(/Ich bin berechtigt/).check()
      await unterschreibeVonHand(page)
      await page.getByRole('button', { name: 'Code anfordern' }).click()
      await page.getByLabel('Code (sechs Ziffern)').fill('654321')
      await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
      await expect(page.getByText('Vielen Dank. Sie haben den Werkvertrag verbindlich unterschrieben.')).toBeVisible()

      const knopf = page.getByRole('link', { name: 'Nachweis als PDF' })
      await expect(page.getByRole('heading', { name: 'Nachweis der Unterschrift' })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      const [datei] = await Promise.all([page.waitForEvent('download'), knopf.click()])
      expect(datei.suggestedFilename()).toBe('halora-nachweis-unterschrift-H-2027-0042.pdf')

      const antwort = await page.request.get(BELEG)
      expect(antwort.status()).toBe(200)
      expect(antwort.headers()['content-type']).toBe('application/pdf')
      expect(antwort.headers()['cache-control']).toBe('no-store')
      expect((await antwort.body()).subarray(0, 5).toString()).toBe('%PDF-')
      // Zweimal geholt (Klick und Abruf), zweimal dieselbe Datei: Der Beleg ändert nichts am Vertrag.
      expect((await zustand()).zaehler).toMatchObject({ beleg: 2, abschluss: 1 })

      // Auch ein Vertrag aus dem CRM (ohne Felder im PDF) bekommt die Unterschrift: auf einer angehängten Seite.
      const fertig = await page.request.get(BELEG.replace('beleg.pdf', 'werkvertrag.pdf'))
      expect(fertig.status()).toBe(200)
      expect((await fertig.body()).subarray(0, 5).toString()).toBe('%PDF-')

      // Nach dem Neuladen bleibt der Knopf; ohne Anmeldung gibt es den Beleg nicht.
      await page.reload()
      await expect(knopf).toBeVisible()
      const fremd = await browser.newContext({ baseURL: new URL(page.url()).origin })
      expect((await fremd.request.get(BELEG)).status()).toBe(401)
      await fremd.close()
    })
  })
}
