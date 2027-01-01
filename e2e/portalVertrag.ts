import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { ATTRAPPE, anmelden, unterschreibeVonHand, zustand } from './portalHilfen'

// Kundenportal: Werkvertrag aus der Auswahl (Entscheid 0079). Der Kunde wählt in der Offerte, das Portal erstellt den
// Werkvertrag und er unterschreibt ihn gleich. Danach gibt es den Vertrag mit beiden Unterschriften als PDF.
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander). Alle Namen sind erfunden.

const kasten = (page: Page, name: RegExp) => page.getByRole('checkbox', { name })

/** Wählt ein Kästchen mit der Tastatur: Am Handy läge es am unteren Rand sonst unter der festen Leiste. */
async function waehle(page: Page, name: RegExp) {
  await kasten(page, name).focus()
  await page.keyboard.press('Space')
  await expect(kasten(page, name)).toBeChecked()
}

/** Von der Anmeldung bis zum erstellten Werkvertrag mit Speicher und Ladestation. */
async function erstelle(page: Page) {
  await anmelden(page)
  await page.getByRole('link', { name: 'Offerte ansehen und zusammenstellen' }).click()
  await waehle(page, /Batteriespeicher 10 kWh/)
  await waehle(page, /Ladestation 11 kW/)
  await expect(page.locator('.neu-preis strong')).toHaveText("CHF 48'492.50")
  await page.getByRole('button', { name: 'Werkvertrag erstellen und unterschreiben' }).click()
  await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
}

/** Erklärt, unterschreibt von Hand und schliesst mit dem Code ab. */
async function unterschreibe(page: Page) {
  await page.getByLabel(/gelesen und bin damit einverstanden/).check()
  await page.getByLabel(/Ich bin berechtigt/).check()
  await unterschreibeVonHand(page)
  await page.getByRole('button', { name: 'Code anfordern' }).click()
  await page.getByLabel('Code (sechs Ziffern)').fill('654321')
  await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
  await expect(page.getByText('Vielen Dank. Sie haben den Werkvertrag verbindlich unterschrieben.')).toBeVisible()
}

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function vertragTests() {
  test.describe('Kundenportal: Werkvertrag aus der Auswahl', () => {
    // Die Attrappe steht hier bei «Offerte bereit», freigeschaltet mit «Werkvertrag gleich unterschreiben».
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/offerte-vertrag`)
    })

    test.describe('am Handy', () => {
      test.use({ viewport: { width: 390, height: 844 } })

      test('Auswählen, Werkvertrag erstellen, unterschreiben: danach gibt es den unterschriebenen Vertrag', async ({
        page,
      }) => {
        await anmelden(page)
        await page.getByRole('link', { name: 'Offerte ansehen und zusammenstellen' }).click()
        // Hier wird nichts als Wunsch gesendet: Aus der Auswahl entsteht der Vertrag, auch ganz ohne Zusätze.
        await expect(page.getByText(/Verbindlich wird es erst mit Ihrer Unterschrift\./)).toBeVisible()
        await expect(page.getByRole('button', { name: /Wunsch/ })).toHaveCount(0)
        const erstellen = page.getByRole('button', { name: 'Werkvertrag erstellen und unterschreiben' })
        await expect(erstellen).toBeEnabled()
        await expect(page.getByText('Für uns unterschreibt Max Muster.')).toBeVisible()
        await expect(page.getByLabel('Bemerkung an uns (freiwillig, steht nicht im Vertrag)')).toBeVisible()

        await waehle(page, /Batteriespeicher 10 kWh/)
        await waehle(page, /Ladestation 11 kW/)
        await expect(page.locator('.neu-preis strong')).toHaveText("CHF 48'492.50")
        // Doppelklick: Es entsteht genau ein Vertrag.
        await erstellen.dblclick()
        await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
        let z = await zustand()
        expect([z.zaehler.vertragVorbereitet, z.zaehler.vertragFassungen]).toEqual([1, 1])

        // Der Vertrag ist das echte PDF, das der Portal-Server gezeichnet hat. Unterschrieben ist noch nichts.
        await expect(page.getByText('Werkvertrag H-2027-0042')).toBeVisible()
        await expect(page.getByText('unterschreibt mit Ihnen')).toBeVisible()
        await expect(page.getByRole('link', { name: 'Unterschriebenen Werkvertrag herunterladen' })).toHaveCount(0)
        const vorher = await page.request.get(`/api/werkvertrag.pdf?f=44444444-4444-4444-8444-000000000001`)
        expect(vorher.status()).toBe(404)

        await unterschreibe(page)
        await expect(page.getByRole('heading', { name: 'Ihr Werkvertrag' })).toBeVisible()
        // Gleich nach der Unterschrift liegt der unterschriebene Vertrag bereit (für Kunde und CRM dieselbe Datei).
        z = await zustand()
        expect(z.zaehler.abschluss).toBe(1)
        expect(z.zaehler.vertragAbgelegt).toBe(2)

        const [datei] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('link', { name: 'Unterschriebenen Werkvertrag herunterladen' }).click(),
        ])
        expect(datei.suggestedFilename()).toBe('Werkvertrag-H-2027-0042-unterschrieben.pdf')
        const pdf = await readFile(await datei.path())
        expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
        expect(pdf.length).toBeGreaterThan(50_000)
        // Wer für Halora unterschrieben hat, steht jetzt mit Datum da.
        await expect(page.getByText('Max Muster')).toBeVisible()
        await expect(page.getByText(/unterschrieben am/)).toHaveCount(2)
        await expect(page.getByRole('link', { name: 'Nachweis als PDF' })).toBeVisible()

        // Alle Seiten zeigen denselben Stand; an der Auswahl lässt sich nichts mehr ändern.
        await page.getByRole('navigation').getByRole('link', { name: 'Unterlagen' }).click()
        await expect(page.getByText('unterschrieben', { exact: true })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Unterschriebener Vertrag' })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Zusammenstellen' })).toHaveCount(0)
        await page.getByRole('navigation').getByRole('link', { name: 'Offerte' }).click()
        await expect(page.getByRole('heading', { name: 'Ihr Auftrag' })).toBeVisible()
        await expect(page.getByText(/Sie haben den Werkvertrag mit dieser Auswahl unterschrieben\./)).toBeVisible()
        await expect(kasten(page, /Batteriespeicher 10 kWh/)).toBeChecked()
        for (const k of await page.getByRole('checkbox').all()) await expect(k).toBeDisabled()
        await expect(page.getByRole('button', { name: /Werkvertrag/ })).toHaveCount(0)
        await expect(page.getByRole('link', { name: 'Werkvertrag ansehen' })).toBeVisible()

        const pruefung = await new AxeBuilder({ page }).analyze()
        expect(pruefung.violations.map((v) => v.id)).toEqual([])
      })

      test('Bis zur Unterschrift lässt sich die Auswahl ändern: der Vertrag entsteht neu, der alte gilt nicht mehr', async ({
        page,
      }) => {
        await erstelle(page)
        await page.getByRole('link', { name: 'Auswahl ändern' }).click()
        await expect(
          page.getByText(
            'Ihr Werkvertrag liegt zum Unterschreiben bereit: Batteriespeicher 10 kWh und Ladestation 11 kW. Wählen Sie anders, erstellen wir ihn neu.',
          ),
        ).toBeVisible()
        // Mit derselben Auswahl führt der Knopf zur Unterschrift, erstellt wird nichts.
        await expect(page.getByRole('link', { name: 'Werkvertrag lesen und unterschreiben' })).toBeVisible()
        await expect(page.getByRole('button', { name: /Werkvertrag/ })).toHaveCount(0)

        await waehle(page, /Lastmanagement/)
        await expect(page.getByRole('link', { name: 'Werkvertrag lesen und unterschreiben' })).toHaveCount(0)
        await page.getByRole('button', { name: 'Werkvertrag mit dieser Auswahl neu erstellen' }).click()
        await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
        await expect(page).toHaveURL(/#vertrag\/44444444-4444-4444-8444-000000000002$/)
        const z = await zustand()
        expect(z.zaehler.vertragFassungen).toBe(2)

        // Die alte Fassung gibt es nicht mehr: Wer ihren Link noch hat, sieht einen Satz dazu und die Fassung, die gilt.
        await page.goto('/#vertrag/44444444-4444-4444-8444-000000000001')
        await expect(page.getByText('Die Fassung aus Ihrem Link gilt nicht mehr.')).toBeVisible()
        await expect(page).toHaveURL(/#vertrag\/44444444-4444-4444-8444-000000000002$/)
        // Ohne Kennung (Zurück-Taste, alter Link) zeigt die Seite ebenfalls den Werkvertrag, der jetzt gilt.
        await page.goto('/#vertrag')
        await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
        await expect(page).toHaveURL(/#vertrag\/44444444-4444-4444-8444-000000000002$/)
      })

      test('Start führt zum bereitliegenden Vertrag; ohne Zusätze gilt die Offerte, wie sie ist', async ({ page }) => {
        await anmelden(page)
        await page.getByRole('link', { name: 'Offerte ansehen und zusammenstellen' }).click()
        await page.getByRole('button', { name: 'Werkvertrag erstellen und unterschreiben' }).click()
        await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
        await page.getByRole('navigation').getByRole('link', { name: 'Start', exact: true }).click()
        await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
        await expect(page).toHaveURL(/#vertrag\/44444444-4444-4444-8444-000000000001$/)
        await page.getByRole('link', { name: 'Auswahl ändern' }).click()
        await expect(
          page.getByText(/Ihr Werkvertrag liegt zum Unterschreiben bereit: ohne Zusätze, so wie offeriert\./),
        ).toBeVisible()
        await expect(page.locator('.neu-preis strong')).toHaveText("CHF 38'450.00")
      })
    })

    test.describe('am PC', () => {
      test.use({ viewport: { width: 1280, height: 900 } })

      test('Der ganze Weg mit der Maus; französisch heisst es «signer»', async ({ page }) => {
        await erstelle(page)
        await unterschreibe(page)
        await expect(page.getByRole('link', { name: 'Unterschriebenen Werkvertrag herunterladen' })).toBeVisible()
        const r = await page.request.get('/api/werkvertrag.pdf?f=44444444-4444-4444-8444-000000000001')
        expect(r.status()).toBe(200)
        expect(r.headers()['content-type']).toBe('application/pdf')
        // Ohne Sitzung gibt es den Vertrag nicht.
        const fremd = await page.context().browser()?.newContext()
        const ohne = await fremd?.request.get(
          'http://localhost:8788/api/werkvertrag.pdf?f=44444444-4444-4444-8444-000000000001',
        )
        expect(ohne?.status()).toBe(401)
        await fremd?.close()

        await page.evaluate(`fetch('/api/sprache', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Mein-Halora': '1' },
          body: JSON.stringify({ sprache: 'fr' }),
        })`)
        await page.reload()
        await expect(page.getByRole('heading', { name: 'Votre contrat', exact: true })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Télécharger le contrat signé' })).toBeVisible()
      })
    })
  })
}
