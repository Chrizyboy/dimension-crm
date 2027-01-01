import { expect, test } from '@playwright/test'
import { ATTRAPPE, EMAIL, anmelden, zustand } from './portalHilfen'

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
      // Die Adresse zeigt danach keine Seite mehr, die es ohne Anmeldung nicht gibt.
      await expect(page).not.toHaveURL(/#/)
    })
  })

  // Befunde der zweiten Runde (1.1.2027, vier frische Prüfer).
  test.describe('Kundenportal: Befunde der zweiten unabhängigen Prüfung', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('Abmelden gilt in jedem Fenster, ohne dass das andere neu lädt', async ({ page, context }) => {
      await anmelden(page)
      const zweites = await context.newPage()
      await zweites.goto('/#unterlagen')
      await expect(zweites.getByRole('heading', { name: 'Ihre Unterlagen' })).toBeVisible()
      await page.goto('/#zugang')
      await page.getByRole('button', { name: 'Abmelden', exact: true }).click()
      await expect(page.getByText('Sie sind abgemeldet.')).toBeVisible()
      // Das zweite Fenster zeigt von selbst die Anmeldung, nicht mehr die Unterlagen.
      await expect(zweites.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
      await expect(zweites.getByRole('heading', { name: 'Ihre Unterlagen' })).toHaveCount(0)
    })

    test('Antwortet der Server nicht, steht da, was los ist, und «Noch einmal versuchen» führt weiter', async ({
      page,
    }) => {
      let kaputt = true
      await page.route('**/api/sicht', (weg) =>
        kaputt ? weg.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }) : weg.continue(),
      )
      await page.goto('/')
      await expect(page.getByRole('heading', { name: 'Mein Halora ist gerade nicht erreichbar' })).toBeVisible()
      // Keine Anmeldung: Ein Fehler des Servers ist keine Abmeldung.
      await expect(page.getByLabel('Ihre E-Mail-Adresse')).toHaveCount(0)
      kaputt = false
      await page.getByRole('button', { name: 'Noch einmal versuchen' }).click()
      await expect(page.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
    })

    test('Frage zu genau dieser Rechnung und zu genau diesem Projekt: der Bezug steht im Formular und in der Meldung', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      await page.goto('/#rechnungen')
      const raten = page.locator('.zahlungsplan .zahlung')
      await raten.nth(1).getByRole('link', { name: 'Frage zu dieser Rechnung' }).click()
      await expect(page.getByText('Ihre Frage zur Rechnung RE-2027-0031')).toBeVisible()
      await page.getByLabel('Ihre Nachricht').fill('Kann ich in zwei Teilen zahlen?')
      await page.getByRole('button', { name: 'Senden' }).click()
      await expect(page.locator('.meldungsliste li').first()).toContainText('Frage zur Rechnung RE-2027-0031')
      await page.goto('/#projekt')
      await page.getByRole('link', { name: 'Frage zum Projekt stellen' }).click()
      await expect(page.getByText('Ihre Frage zum Projekt: Solaranlage mit Speicher')).toBeVisible()
      // Wer doch etwas anderes schreiben will, kommt mit einem Klick zum Formular ohne Bezug.
      await page.getByRole('link', { name: 'Ohne diesen Bezug schreiben' }).click()
      await expect(page.getByText('Ihre Frage zum Projekt')).toHaveCount(0)
    })

    test('Einladen: die eigene Adresse wird abgelehnt, bevor etwas gesendet ist', async ({ page }) => {
      await anmelden(page)
      await page.goto('/#zugang')
      await page.getByText('Weitere Person einladen').click()
      await page.getByLabel('Vorname und Name').fill('Petra Meier')
      await page.getByLabel('E-Mail-Adresse der Person').fill(EMAIL.toUpperCase())
      const vorher = (await zustand()).zaehler.anliegen
      await page.getByRole('button', { name: 'Einladung wünschen' }).click()
      await expect(page.getByText('Das ist Ihre eigene E-Mail-Adresse.')).toBeVisible()
      expect((await zustand()).zaehler.anliegen).toBe(vorher)
      // Was das Recht «unterschreiben» bedeutet, steht dabei.
      await expect(
        page.getByText(/Ein Werkvertrag gilt dann erst, wenn Sie beide unterschrieben haben\./),
      ).toBeVisible()
    })

    test('Dieselbe Datei zweimal: das Portal fragt nach, statt sie still doppelt abzulegen', async ({ page }) => {
      const datei = {
        name: 'Plan Haus.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.7 Plan erfunden'),
      }
      await anmelden(page)
      await page.goto('/#unterlagen')
      await page.getByLabel('Anderes Dokument').check()
      await page.getByLabel('Datei wählen').setInputFiles(datei)
      await expect(page.locator('#u-dank')).toBeVisible()
      const vorher = (await zustand()).zaehler.uploads
      await page.getByLabel('Anderes Dokument').check()
      await page.getByLabel('Datei wählen').setInputFiles(datei)
      await expect(page.getByText('Eine Datei mit dieser Grösse haben Sie uns schon geschickt.')).toBeVisible()
      // Der Dank von vorhin steht nicht mehr neben der neuen Meldung.
      await expect(page.locator('#u-dank')).toHaveCount(0)
      expect((await zustand()).zaehler.uploads).toBe(vorher)
      await expect(page.getByRole('button', { name: 'Trotzdem hochladen' })).toBeVisible()
    })
  })
}
