import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden } from './portalHilfen'

// Kundenportal: Bilder zu Offerte, Anlage und «Weitere Leistungen», die Live-Ansicht «Jetzt gerade» und das Bild der
// Ansprechperson (Chris, 1.1.2027: «wie im Herstellerportal», «auch das Bild vom Berater»).
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

const ohneQuerRollen = (page: import('@playwright/test').Page) =>
  page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth + 1')

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function lebenTests() {
  test.describe('Kundenportal: Bilder, Live-Ansicht, Ansprechperson', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: «Jetzt gerade» zeigt die Werte der Anlage, in Zahlen und in Worten`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/projekt-fertig`)
        await fetch(`${ATTRAPPE}/live`)
        await anmelden(page)
        await page.goto('/#anlage')
        const karte = page.locator('.karte.live')
        await expect(karte.getByRole('heading', { name: 'Jetzt gerade' })).toBeVisible()
        await expect(karte.locator('.live-zahl')).toHaveCount(4)
        await expect(karte.locator('.live-zahl').first()).toContainText('4.2 kW')
        await expect(karte).toContainText('Werte von Huawei FusionSolar')
        // Das Bild ist für Vorleseprogramme stumm, derselbe Inhalt steht als Satz da.
        await expect(karte.locator('.nur-vorlesen')).toHaveText(
          'Das Dach liefert 4.2 kW. Das Haus braucht 1.1 kW. Der Speicher lädt mit 2.0 kW. Er ist zu 68 % voll. Ins Netz gehen 1.1 kW.',
        )
        // Drei Leitungen führen Strom, also wandern auf drei Leitungen Punkte.
        await expect(karte.locator('.live-fluss')).toHaveCount(3)
        expect(await ohneQuerRollen(page)).toBe(true)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })
    }

    test('Ohne Werte gibt es keine Live-Karte, alte Werte stehen still und sagen, von wann sie sind', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.goto('/#anlage')
      await expect(page.getByRole('heading', { name: 'Ihre Anlage' })).toBeVisible()
      await expect(page.locator('.karte.live')).toHaveCount(0)
      // Der Weg ins Portal des Herstellers bleibt.
      await expect(page.getByRole('link', { name: /Überwachung öffnen/ })).toBeVisible()

      await fetch(`${ATTRAPPE}/live-alt`)
      await page.reload()
      const karte = page.locator('.karte.live.steht')
      await expect(karte).toContainText('Seither hat die Anlage keine neuen Werte gemeldet.')
      await expect(karte.locator('.live-punkt')).toHaveCount(0)
    })

    test('Anlage und Offerte zeigen Bilder: das Gerät des Herstellers nur, wenn er genannt ist', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.goto('/#anlage')
      // Wechselrichter, Batterie und Wallbox sind von Huawei: drei Produktbilder, dazu die Quelle.
      await expect(page.locator('.bild-kachel.produkt img')).toHaveCount(3)
      await expect(page.locator('.bild-quelle')).toContainText('Bilder: Huawei.')
      expect(await ohneQuerRollen(page)).toBe(true)

      await fetch(`${ATTRAPPE}/zuruecksetzen`)
      await fetch(`${ATTRAPPE}/offerte`)
      await page.goto('/')
      await anmelden(page)
      await page.goto('/#offerte')
      await expect(page.locator('.karte.mit-bild .bild-flaeche img')).toBeVisible()
      // Die Optionen nennen keinen Hersteller: Themenbilder, kein Produktbild, keine Quellenzeile.
      await expect(page.locator('.baustein.mit-bild').first()).toBeVisible()
      await expect(page.locator('.bild-kachel.produkt')).toHaveCount(0)
      await expect(page.locator('.bild-quelle')).toHaveCount(0)
      expect(await ohneQuerRollen(page)).toBe(true)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('«Weitere Leistungen»: Auswahl als Bildkacheln, ohne das Wort «null», mit der Tastatur wählbar', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await anmelden(page)
      await page.goto('/#anfrage/leistung')
      const kacheln = page.locator('.wahl.bilder label')
      await expect(kacheln).toHaveCount(4)
      await expect(page.locator('#inhalt')).not.toContainText('null')
      await page.getByLabel('Wärmepumpe').focus()
      await page.keyboard.press('Space')
      await expect(page.getByLabel('Wärmepumpe')).toBeChecked()
      expect(await ohneQuerRollen(page)).toBe(true)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Ansprechperson: mit hinterlegtem Bild das Foto, sonst der Anfangsbuchstabe', async ({ page }) => {
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      await expect(page.locator('.person .rund').first()).toHaveText('L')
      await expect(page.locator('.person .rund.foto')).toHaveCount(0)

      await fetch(`${ATTRAPPE}/portrait`)
      await page.reload()
      await expect(page.locator('.person .rund.foto img').first()).toBeVisible()
      await expect(page.getByText('Jonas Beispiel').first()).toBeVisible()
      await page.goto('/#hilfe')
      await expect(page.locator('.person .rund.foto img')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  })
}
