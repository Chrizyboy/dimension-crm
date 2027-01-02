import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, unterschreibeVonHand } from './portalHilfen'

// Kundenportal: was die dritte unabhängige Prüfung vom 1.1.2027 gefunden hat und seither gelten muss.
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function pruefrunde3Tests() {
  test.describe('Kundenportal: Befunde der dritten unabhängigen Prüfung', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    test('Der Werklohn steht vor der Unterschrift da, auch wenn noch kein Projekt mit Zahlungsplan besteht', async ({
      page,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      const ueberblick = page.locator('.ueberblick')
      await expect(ueberblick).toContainText('Preis inkl. MWST (Werklohn)')
      await expect(ueberblick).toContainText("CHF 38'450.00")
      await expect(ueberblick).not.toContainText('Zahlungsplan')
    })

    test('Gegenstand und Raten stehen vor der Unterschrift da, auch ohne Projekt (Nachprüfung 2.1.2027)', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/vertrag-raten`)
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      const ueberblick = page.locator('.ueberblick')
      await expect(ueberblick).toContainText('Was wir für Sie bauen')
      await expect(ueberblick).toContainText('Solaranlage 12.4 kWp mit Batteriespeicher 10 kWh')
      await expect(ueberblick).toContainText("CHF 19'225.00 · Anzahlung 50 % bei Vertragsunterzeichnung")
      await expect(ueberblick).toContainText("CHF 7'690.00 · Schlusszahlung 20 % nach Inbetriebnahme")
    })

    test('Unterschreiben am Handy: was man unterschreibt und wohin der Code geht, steht vorher da; die Meldung zum falschen Code steht beim Feld; Neuladen verliert nichts', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/zahlungsplan`)
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      // Werklohn und Raten aus dem Zahlungsplan, bevor jemand das PDF öffnet.
      const ueberblick = page.locator('.ueberblick')
      await expect(ueberblick).toContainText('Preis inkl. MWST (Werklohn)')
      await expect(ueberblick).toContainText("CHF 38'450.00")
      await expect(ueberblick).toContainText("CHF 15'380.00 · 40 % bei Vertragsunterzeichnung")
      await expect(page.getByText('Den Code schicken wir per SMS an die Nummer … 67.')).toBeVisible()

      await page.getByLabel(/Ich habe den Werkvertrag/).check()
      await page.getByLabel(/Ich bin berechtigt/).check()
      await unterschreibeVonHand(page)
      await page.getByRole('button', { name: 'Code anfordern' }).click()
      const feld = page.getByLabel('Code (sechs Ziffern)')
      await feld.fill('000000')
      await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
      const meldung = page.locator('#f-meldung-code')
      await expect(meldung).toContainText('Der Code stimmt nicht oder ist abgelaufen')
      await expect(meldung).toBeInViewport()
      await expect(feld).toHaveAttribute('aria-invalid', 'true')

      // Zur SMS gewechselt, Seite lädt neu: Der Schritt mit dem Code ist noch da, mit der Unterschrift von vorhin.
      await page.reload()
      await expect(page.getByText(/Ihr Code ist unterwegs: per SMS an … 67\. Er gilt noch \d+ Minuten\./)).toBeVisible()
      await expect(page.getByText('Mit dieser Unterschrift haben Sie den Code angefordert.')).toBeVisible()
      // Ein eingefügter Code mit Leerzeichen kommt ganz an.
      await page.getByLabel('Code (sechs Ziffern)').fill('654 321')
      await expect(page.getByLabel('Code (sechs Ziffern)')).toHaveValue('654321')
      await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
      await expect(page.getByText('Vielen Dank. Sie haben den Werkvertrag verbindlich unterschrieben.')).toBeVisible()
      // Was als Erstes zu zahlen ist, steht gleich dabei.
      const weiter = page.locator('.karte.weiter')
      await expect(weiter).toContainText("Ihre Anzahlung: CHF 15'380.00")
      await expect(weiter).toContainText('40 % bei Vertragsunterzeichnung')
      await expect(weiter).toContainText('Die Rechnung dazu erhalten Sie von uns.')
    })

    test('Mit Auftrag sagt die Startseite über den Meilensteinen, dass Beratung, Offerte und Vertrag hinter uns liegen', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      await expect(page.locator('.station-vorher')).toHaveText(
        'Beratung, Offerte und Vertrag sind abgeschlossen. Das sind die Meilensteine Ihres Projekts:',
      )
    })

    test('Ohne Anlage sagt die Seite «Anlage», wann dort etwas steht', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#anlage')
      await expect(page.getByText(/Hier sehen Sie Ihre Anlage .* sobald sie in Betrieb ist\./)).toBeVisible()
    })
  })
}
