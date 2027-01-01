import { expect, test } from '@playwright/test'
import { ATTRAPPE, EMAIL, anmelden } from './portalHilfen'

// Kundenportal: was die unabhängige Prüfung vom 1.1.2027 gefunden hat und seither gelten muss (Anmeldung mit
// eingefügtem Code, klare Meldungen, Start und «Projekt» mit denselben Meilensteinen, was ansteht, Fusszeile).
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function pruefrundeTests() {
  test.describe('Kundenportal: Befunde der unabhängigen Prüfung', () => {
    test('Anmeldung: leere und halbe Adresse bekommen einen klaren Satz, der Code aus der Mail lässt sich einfügen', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt`)
      // Wer einen Link auf eine Seite des Portals öffnet, landet nach der Anmeldung dort.
      await page.goto('/#rechnungen')
      await page.getByRole('button', { name: 'Code senden' }).click()
      await expect(page.getByText('Bitte geben Sie Ihre E-Mail-Adresse ein.')).toBeVisible()
      await page.getByLabel('Ihre E-Mail-Adresse').fill('hans.meier@test')
      await page.getByRole('button', { name: 'Code senden' }).click()
      await expect(page.getByText(/Diese E-Mail-Adresse ist nicht vollständig/)).toBeVisible()
      await page.getByLabel('Ihre E-Mail-Adresse').fill(EMAIL)
      await page.getByRole('button', { name: 'Code senden' }).click()
      await expect(page.getByText(`Code für ${EMAIL}`)).toBeVisible()
      // Neu laden (z. B. beim Wechsel in die Mail-App): Das Feld für den Code steht noch da.
      await page.reload()
      const feld = page.getByLabel(/Code aus der E-Mail/)
      await expect(feld).toBeVisible()
      // In der Mail steht der Code mit Abstand: eingefügt bleiben alle sechs Ziffern.
      await feld.fill('123 456')
      await expect(feld).toHaveValue(/^123 ?456$/)
      await page.getByRole('button', { name: 'Anmelden' }).click()
      await expect(page.getByRole('heading', { name: 'Zahlungen und Rechnungen', level: 1 })).toBeVisible()
      await expect(page).toHaveURL(/#rechnungen$/)
    })

    test('Start und «Projekt» zeigen denselben Stand, und was ansteht, steht zuoberst', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      // Dieselben sechs Meilensteine wie auf der Seite «Projekt», mit demselben Satz.
      const leiter = page.locator('.stationen > li')
      await expect(leiter).toHaveCount(6)
      await expect(page.getByText('1 von 6 Meilensteinen abgeschlossen. Hier stehen wir: Vorbereitung.')).toBeVisible()
      // Ist für das Vorhaben jemand anderes zuständig als die Ansprechperson, steht diese Person dabei.
      await expect(page.getByText('Für Sie zuständig: Andreas Meyer')).toBeVisible()
      // Offene Zahlung mit Betrag und Tag, mit dem Weg zu allen Zahlungen.
      const ansteht = page.locator('section', { has: page.getByRole('heading', { name: 'Das steht für Sie an' }) })
      await expect(ansteht).toContainText('Offene Zahlung')
      await expect(ansteht).toContainText(/CHF [0-9’' ]+\.\d\d/)
      await expect(ansteht).toContainText(/zahlbar bis \d\d\.\d\d\.\d{4}/)
      await ansteht.getByRole('link', { name: 'Alle Zahlungen ansehen' }).click()
      await expect(page.getByRole('heading', { name: 'Zahlungen und Rechnungen', level: 1 })).toBeVisible()
      // Eine Adresse, die es nicht gibt, führt ruhig zum Start statt auf eine leere Seite.
      await page.goto('/#gibt-es-nicht')
      await expect(page.getByText('Wo wir stehen')).toBeVisible()
      await expect(page).toHaveURL(/#start$/)
    })

    test('Fusszeile: Firma mit Adresse, Impressum und Datenschutz, vor und nach der Anmeldung', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/')
      const fuss = page.getByRole('contentinfo')
      await expect(fuss).toContainText('Halora Energie AG')
      await expect(fuss).toContainText('Beispielweg 1, 5000 Probe')
      await expect(fuss.getByRole('link', { name: 'Impressum' })).toHaveAttribute(
        'href',
        'https://www.halora.test/impressum/',
      )
      await expect(fuss.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute('rel', /noopener/)
      await anmelden(page)
      await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Datenschutz' })).toBeVisible()
      // Abmelden sagt, dass es geklappt hat.
      await page.goto('/#zugang')
      await page.getByRole('button', { name: 'Abmelden', exact: true }).click()
      await expect(page.getByText('Sie sind abgemeldet.')).toBeVisible()
    })
  })
}
