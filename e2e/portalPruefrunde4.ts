import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, unterschreibeVonHand } from './portalHilfen'

// Kundenportal: was die vierte unabhängige Prüfung vom 1.1.2027 gefunden hat und seither gelten muss.
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function pruefrunde4Tests() {
  test.describe('Kundenportal: Befunde der vierten unabhängigen Prüfung', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    test('Unterschreiben: unter dem gesperrten Knopf steht, was fehlt; ein Code, der nicht mehr gilt, führt zurück zum Anfordern', async ({
      page,
    }) => {
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      const fehlt = page.locator('#f-fehlt')
      await expect(fehlt).toHaveText('Es fehlt noch: die beiden Bestätigungen und Ihre Unterschrift im Feld.')
      await page.getByLabel(/Ich habe den Werkvertrag/).check()
      await page.getByLabel(/Ich bin berechtigt/).check()
      await expect(fehlt).toHaveText('Es fehlt noch: Ihre Unterschrift im Feld.')
      await unterschreibeVonHand(page)
      await expect(fehlt).toBeHidden()
      await page.getByRole('button', { name: 'Code anfordern' }).click()
      // «999999» steht in der Attrappe für einen abgelaufenen oder gesperrten Code.
      await page.getByLabel('Code (sechs Ziffern)').fill('999999')
      await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
      await expect(page.locator('#f-meldung-anfordern')).toContainText('Dieser Code gilt nicht mehr')
      await expect(page.getByLabel('Code (sechs Ziffern)')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Code anfordern' })).toBeVisible()
    })

    test('Zwei Personen unterschreiben: nach der eigenen Unterschrift steht da, wessen Unterschrift noch fehlt, auch auf der Startseite', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/zweite-person`)
      await anmelden(page)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      await page.getByLabel(/Ich habe den Werkvertrag/).check()
      await page.getByLabel(/Ich bin berechtigt/).check()
      await unterschreibeVonHand(page)
      await page.getByRole('button', { name: 'Code anfordern' }).click()
      await page.getByLabel('Code (sechs Ziffern)').fill('654321')
      await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
      const satz = 'Sie haben unterschrieben. Es fehlt noch die Unterschrift von Petra Meier.'
      await expect(page.locator('.karte.weiter')).toContainText(satz)
      await expect(page.locator('.karte.weiter')).not.toContainText('Ihr Werkvertrag ist bereit')
      await page.goto('/#start')
      await expect(page.locator('.karte.gold .satz')).toContainText(satz)
    })

    test('Wer nur mitunterschreibt, sieht auf der Startseite den Vertrag, der auf die Unterschrift wartet', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/nur-zeichner`)
      await anmelden(page)
      await expect(page.getByRole('heading', { name: 'Ein Werkvertrag wartet auf Ihre Unterschrift' })).toBeVisible()
      await expect(page.getByText('Im Moment läuft bei uns kein Vorhaben')).toHaveCount(0)
      await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
      await expect(page).toHaveURL(/#vertrag\//)
    })
  })
}
