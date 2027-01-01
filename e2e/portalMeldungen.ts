import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: Fragen und Meldungen. Eine Meldung ist genau ein Vorgang, auch bei Doppelklick oder Funkloch.
// Wird von portal.spec.ts aufgerufen, damit alle Portal-Tests nacheinander gegen dieselbe Attrappe laufen.

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function meldungenTests() {
  test.describe('Kundenportal: Fragen und Meldungen', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Frage zum Werkvertrag: Doppelklick ist eine Frage, die Antwort von Halora steht danach im Portal', async ({
      page,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Unterlagen', exact: true }).click()
      await page.getByRole('link', { name: 'Frage stellen' }).first().click()
      await expect(page.getByText('Ihre Frage zu: Werkvertrag H-2027-0042')).toBeVisible()
      await page.getByLabel('Ihre Nachricht').fill('Ist der Speicher im Preis inbegriffen?')
      await page.getByRole('button', { name: 'Senden' }).dblclick()
      await expect(page.locator('#a-dank')).toContainText('spätestens Donnerstag, 21. Januar')
      expect((await zustand()).zaehler).toMatchObject({ anliegen: 1, vorgaenge: 1 })
      const eintrag = page.locator('.meldungsliste li')
      await expect(eintrag).toHaveCount(1)
      await expect(eintrag).toContainText('Frage')
      await expect(eintrag).toContainText('bei uns eingegangen')
      await expect(eintrag).toContainText('Wir melden uns bis spätestens Donnerstag, 21. Januar.')
      await expect(page.getByLabel('Ihre Nachricht')).toHaveValue('')
      // Auch die Startseite zeigt denselben Vorgang.
      await page.getByRole('link', { name: 'Start', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Ihre Fragen und Meldungen' })).toBeVisible()

      await fetch(`${ATTRAPPE}/antworten`)
      await page.reload()
      // Eine Marke, nicht zwei: zuerst «neue Antwort», nach dem Lesen der Stand.
      await expect(page.locator('.meldungsliste li')).toContainText('neue Antwort')
      await expect(page.locator('.antwort')).toContainText('Antwort von Loris Pisciotta')
      await expect(page.locator('.antwort')).toContainText('Ja, der Speicher ist im Preis enthalten.')
    })

    test('Funkloch: die Antwort geht verloren, nach Neuladen und erneutem Senden gibt es trotzdem nur einen Vorgang', async ({
      page,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      // Die Meldung erreicht den Server, aber die Antwort kommt nie beim Handy an.
      await page.route('**/api/anliegen', async (weg) => {
        await weg.fetch()
        await weg.abort('connectionfailed')
      })
      await page.getByLabel('Ihre Nachricht').fill('Wann kommt der Elektriker?')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.getByText(/Noch nicht gesendet/)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Noch einmal senden' })).toBeEnabled()
      expect((await zustand()).zaehler.vorgaenge).toBe(1)

      await page.unroute('**/api/anliegen')
      await page.reload()
      await expect(page.getByLabel('Ihre Nachricht')).toHaveValue('Wann kommt der Elektriker?')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toBeVisible()
      expect((await zustand()).zaehler).toMatchObject({ anliegen: 2, vorgaenge: 1 })
      await expect(page.locator('.meldungsliste li')).toHaveCount(1)
    })

    test('Störung melden: leerer Text geht nicht, die Störung bekommt eine Nummer und steht in der Liste', async ({
      page,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Hilfe', exact: true }).click()
      await expect(page.getByText(/rufen Sie die Feuerwehr/)).toBeHidden()
      await page.getByLabel('Störung melden').check()
      await expect(page.getByText(/rufen Sie die Feuerwehr/)).toBeVisible()
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.getByText('Bitte schreiben Sie uns kurz, worum es geht.')).toBeVisible()
      expect((await zustand()).zaehler.anliegen).toBe(0)
      await page.getByLabel('Was stellen Sie fest?').fill('Der Wechselrichter blinkt rot.')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('#a-dank')).toContainText('Ihre Meldung hat die Nummer S-2027-001.')
      await expect(page.locator('.meldungsliste li')).toContainText('Störung S-2027-001')
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      const breite = await page.evaluate<number>('document.documentElement.scrollWidth - window.innerWidth')
      expect(breite).toBeLessThanOrEqual(0)
    })
  })
}
