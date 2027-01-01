import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: Richtofferte als Richtpreis (nicht bestellbar, Termin vor Ort anfragen) und «Weitere Leistungen»
// für bestehende Kunden (Entscheid 0086). Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function anfrageTests() {
  test.describe('Kundenportal: Richtpreis und weitere Leistungen', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    test('Richtpreis: Start und Unterlagen nennen ihn beim Namen, bestellen lässt er sich nicht, der Termin lässt sich einmal anfragen', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/richtpreis`)
      await anmelden(page)
      await expect(
        page.getByText('Ihr Richtpreis liegt bereit. Er ist eine erste Schätzung ohne Besichtigung.'),
      ).toBeVisible()
      await expect(page.getByRole('link', { name: 'Offerte zusammenstellen' })).toHaveCount(0)
      await expect(page.getByRole('link', { name: 'Ansehen und unterschreiben' })).toHaveCount(0)
      await page.getByRole('link', { name: 'Richtpreis ansehen' }).click()
      const karte = page.locator('section.karte', {
        has: page.getByRole('heading', { name: 'Richtpreis', exact: true }),
      })
      await expect(karte.getByText('Richtofferte H-2027-0050')).toBeVisible()
      await expect(
        karte.getByText('Die verbindliche Offerte erhalten Sie nach dem Termin bei Ihnen vor Ort.'),
      ).toBeVisible()
      // Keine Frist: Ein Richtpreis wird nicht angenommen.
      await expect(karte.getByText(/gültig bis/)).toHaveCount(0)
      await karte.getByRole('link', { name: 'Termin anfragen' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Termin bei Ihnen vor Ort anfragen' })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      await page.getByLabel('Wann passt es Ihnen? (freiwillig)').fill('Werktags ab 17 Uhr')
      await page.getByRole('button', { name: 'Termin anfragen' }).click()
      await expect(page.locator('#n-dank')).toContainText(
        'Ihre Terminanfrage ist bei uns angekommen. Wir melden uns bis spätestens',
      )
      // Kein zweites Formular: Die Anfrage läuft, das steht auch nach dem Neuladen und bei den Unterlagen.
      await expect(page.getByRole('button', { name: 'Termin anfragen' })).toHaveCount(0)
      await page.reload()
      await expect(page.locator('#n-dank')).toBeVisible()
      await page.getByRole('link', { name: 'Zurück zu den Unterlagen' }).click()
      await expect(page.getByText(/Termin angefragt am/)).toBeVisible()
      await expect(page.getByRole('link', { name: 'Termin anfragen' })).toHaveCount(0)
      const z = await zustand()
      expect(z.zaehler.vorgaenge).toBe(1)
      // Die Anfrage steht bei den eigenen Meldungen, mit dem Wunsch der Kundin.
      await page.goto('/#hilfe')
      await expect(
        page.getByText(/Terminanfrage zur Richtofferte H-2027-0050.*Mir passt: Werktags ab 17 Uhr/),
      ).toBeVisible()
    })

    test('Weitere Leistungen: ohne Auswahl geht nichts, mit Auswahl kommt die Anfrage einmal an', async ({ page }) => {
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.goto('/#anlage')
      await page.getByRole('link', { name: 'Weitere Leistungen anfragen' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Weitere Leistungen anfragen' })).toBeVisible()
      await page.getByRole('button', { name: 'Anfrage senden' }).click()
      await expect(page.getByText('Bitte wählen Sie mindestens eine Leistung.')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      await page.getByLabel('Batteriespeicher').check()
      await expect(page.getByText('Bitte wählen Sie mindestens eine Leistung.')).toHaveCount(0)
      await page.getByLabel('Wartungsvertrag').check()
      await page.getByLabel('Bemerkung (freiwillig)').fill('Gern im Frühling')
      await page.getByRole('button', { name: 'Anfrage senden' }).click()
      await expect(page.locator('#n-dank')).toContainText(
        'Ihre Anfrage ist bei uns angekommen. Wir melden uns bis spätestens',
      )
      // Die Bestätigung steht allein da; das leere Formular klappt nur auf Wunsch wieder auf.
      await expect(page.getByRole('button', { name: 'Anfrage senden' })).toBeHidden()
      await expect(page.getByText('Noch eine Leistung anfragen')).toBeVisible()
      await expect(
        page.getByText(
          'Anfrage für eine weitere Leistung: Batteriespeicher, Wartungsvertrag. Bemerkung: Gern im Frühling',
        ),
      ).toBeVisible()
      const z = await zustand()
      expect(z.zaehler.vorgaenge).toBe(1)
      // Das Formular ist wieder leer: Die nächste Anfrage wäre eine neue.
      await expect(page.getByLabel('Batteriespeicher')).not.toBeChecked()
    })

    test('Französisch: Richtpreis und Terminanfrage in der Sprache der Kundin', async ({ page }) => {
      await fetch(`${ATTRAPPE}/richtpreis`)
      await anmelden(page)
      await page.goto('/#zugang')
      await page.getByLabel('Français').check()
      await page.getByRole('link', { name: 'Accueil', exact: true }).click()
      await expect(page.getByText('Votre prix indicatif est prêt.')).toBeVisible()
      await page.getByRole('link', { name: 'Demander un rendez-vous' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Demander un rendez-vous chez vous' })).toBeVisible()
      await page.getByRole('button', { name: 'Demander un rendez-vous' }).click()
      await expect(page.locator('#n-dank')).toContainText('Votre demande de rendez-vous nous est bien parvenue.')
    })
  })
}
