import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: «Ihr Termin» vor der Offerte (sehen, bestätigen, «passt nicht», Kalender, Vorbereitung). Wird von
// portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

const PDF = { name: 'Strom 2026.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 erfunden') }

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function terminTests() {
  test.describe('Kundenportal: Ihr Termin', () => {
    test.use({ viewport: { width: 390, height: 844 } })
    // Die Attrappe steht hier vor dem ersten Termin: noch keine Offerte, kein Vertrag.
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/termin`)
    })

    test('Termin sehen und bestätigen: Doppelklick und zweites Gerät ergeben eine Bestätigung', async ({
      page,
      browser,
    }) => {
      await anmelden(page)
      const karte = page.locator('.termin')
      await expect(karte.getByRole('heading', { name: 'Dienstag, 12. Januar, 14.00 Uhr' })).toBeVisible()
      await expect(karte).toContainText('Dauer etwa 90 Minuten')
      await expect(karte).toContainText('Bei Ihnen: Sonnenweg 8, 5630 Muri')
      await expect(karte).toContainText('Es kommt Loris Pisciotta')
      await expect(karte.getByRole('heading', { name: 'So läuft der Termin ab' })).toBeVisible()
      await expect(karte.getByText('Zugang zum Zählerkasten und zum Estrich')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)

      // Ein zweites Gerät hat dieselbe Seite offen.
      const zweites = await (await browser.newContext({ baseURL: new URL(page.url()).origin })).newPage()
      await anmelden(zweites)
      await karte.getByRole('button', { name: 'Termin bestätigen' }).dblclick()
      await expect(karte.getByText('Von Ihnen bestätigt')).toBeVisible()
      await expect(karte.getByRole('button', { name: 'Termin bestätigen' })).toHaveCount(0)
      await zweites.getByRole('button', { name: 'Termin bestätigen' }).click()
      await expect(zweites.locator('.termin').getByText('Von Ihnen bestätigt')).toBeVisible()
      expect((await zustand()).zaehler.terminBestaetigt).toBe(1)
      await page.reload()
      await expect(karte.getByText('Von Ihnen bestätigt')).toBeVisible()
      await zweites.context().close()
    })

    test('Termin passt nicht: ein Wunsch, auch nach einem Funkloch, und er steht bei den Meldungen', async ({
      page,
    }) => {
      await anmelden(page)
      const karte = page.locator('.termin')
      await karte.getByText('Der Termin passt Ihnen nicht?').click()
      await karte.getByRole('button', { name: 'Wunsch senden' }).click()
      await expect(karte.getByText('Bitte schreiben Sie uns kurz, wann es Ihnen besser passt.')).toBeVisible()
      expect((await zustand()).zaehler.terminWunsch).toBe(0)

      let erste = true
      await page.route('**/api/termin-verschieben', async (weg) => {
        if (!erste) return weg.continue()
        erste = false
        // Der Wunsch kommt beim Server an, aber die Antwort geht unterwegs verloren.
        await weg.fetch()
        await weg.abort('connectionfailed')
      })
      await karte.getByLabel('Wann passt es Ihnen besser?').fill('Am Freitag ab 16 Uhr')
      await karte.getByRole('button', { name: 'Wunsch senden' }).click()
      await expect(karte.getByText(/Keine Verbindung/)).toBeVisible()
      await karte.getByRole('button', { name: 'Noch einmal senden' }).click()
      await expect(
        karte.getByText(/Ihr Wunsch ist bei uns angekommen. Wir melden uns bis spätestens Montag, 4. Januar/),
      ).toBeVisible()
      // Der Termin bleibt stehen, bestätigen und nochmals wünschen geht jetzt nicht.
      await expect(karte.getByRole('heading', { name: 'Dienstag, 12. Januar, 14.00 Uhr' })).toBeVisible()
      await expect(karte.getByRole('button', { name: 'Termin bestätigen' })).toHaveCount(0)
      await expect(karte.getByText('Der Termin passt Ihnen nicht?')).toHaveCount(0)
      expect((await zustand()).zaehler).toMatchObject({ terminWunsch: 2, vorgaenge: 1 })
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      await expect(
        page.getByText(
          /Bitte verschieben Sie meinen Termin vom 12.01.2027, 14.00 Uhr. Mir passt besser: Am Freitag ab 16 Uhr/,
        ),
      ).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Termin schon bald: statt eines Datums nach dem Termin bittet die Seite um einen Anruf', async ({ page }) => {
      await fetch(`${ATTRAPPE}/termin-bald`)
      await anmelden(page)
      const karte = page.locator('.termin')
      await karte.getByText('Der Termin passt Ihnen nicht?').click()
      await karte.getByLabel('Wann passt es Ihnen besser?').fill('Am Freitag ab 16 Uhr')
      await karte.getByRole('button', { name: 'Wunsch senden' }).click()
      await expect(karte.getByText(/Ihr Termin ist schon bald: Rufen Sie uns bitte an/)).toBeVisible()
      await expect(karte).not.toContainText('Wir melden uns bis spätestens')
      await expect(karte.locator('.erreichen a[href^="tel:"]')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Halora hat den Termin inzwischen verschoben: der alte lässt sich nicht mehr bestätigen', async ({ page }) => {
      await anmelden(page)
      const karte = page.locator('.termin')
      await expect(karte.getByRole('heading', { name: 'Dienstag, 12. Januar, 14.00 Uhr' })).toBeVisible()
      await fetch(`${ATTRAPPE}/termin-neu`)
      await karte.getByRole('button', { name: 'Termin bestätigen' }).click()
      await expect(karte.getByRole('heading', { name: 'Freitag, 15. Januar, 9.30 Uhr' })).toBeVisible()
      await expect(
        karte.getByText('Der Termin wurde in der Zwischenzeit geändert. Oben steht jetzt der neue Termin.'),
      ).toBeVisible()
      expect((await zustand()).zaehler).toMatchObject({ terminBestaetigen: 1, terminBestaetigt: 0 })
      // Der neue Termin lässt sich bestätigen.
      await karte.getByRole('button', { name: 'Termin bestätigen' }).click()
      await expect(karte.getByText('Von Ihnen bestätigt')).toBeVisible()
      expect((await zustand()).zaehler.terminBestaetigt).toBe(1)
    })

    test('Kalender-Datei und Vorbereitung: die Stromrechnung ist nach dem Hochladen abgehakt', async ({ page }) => {
      await anmelden(page)
      const karte = page.locator('.termin')
      const [datei] = await Promise.all([
        page.waitForEvent('download'),
        karte.getByRole('link', { name: 'In den Kalender eintragen' }).click(),
      ])
      expect(datei.suggestedFilename()).toBe('halora-termin.ics')
      const inhalt = (
        await (await page.request.get('/api/termin.ics?t=44444444-4444-4444-8444-444444444444')).text()
      ).split('\r\n')
      expect(inhalt).toContain('DTSTART:20270112T130000Z')
      expect(inhalt).toContain('DTEND:20270112T143000Z')
      expect(inhalt).toContain('SUMMARY:Termin mit Halora Energie')
      expect(inhalt).toContain('LOCATION:Sonnenweg 8\\, 5630 Muri')

      const zeile = karte.locator('.termin-liste li').filter({ hasText: 'Ihre letzte Stromrechnung' })
      await zeile.getByRole('link', { name: 'Jetzt schon hochladen' }).click()
      await page.getByLabel('Stromrechnung wählen').setInputFiles(PDF)
      await expect(page.locator('#u-dank')).toBeVisible()
      await page.getByRole('link', { name: 'Start', exact: true }).click()
      await expect(zeile).toContainText('bei uns angekommen')
      await expect(zeile.getByRole('link')).toHaveCount(0)
    })

    test('Am PC und auf Französisch', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await anmelden(page)
      await page.goto('/#zugang')
      await page.getByLabel('Français').check()
      await page.getByRole('link', { name: 'Accueil', exact: true }).click()
      const karte = page.locator('.termin')
      await expect(karte.getByRole('heading', { name: 'mardi 12 janvier à 14 h 00' })).toBeVisible()
      await expect(karte).toContainText('Durée : environ 90 minutes')
      await expect(karte.getByRole('button', { name: 'Confirmer le rendez-vous' })).toBeVisible()
      await expect(karte.getByRole('link', { name: 'Ajouter au calendrier' })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
    })
  })
}
