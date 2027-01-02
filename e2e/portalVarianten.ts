import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: Varianten A/B/C einer Offerte (Chris, 1.1.2027). Die Kundin vergleicht, öffnet das PDF, wählt eine
// Variante und stellt danach genau diese zusammen. Bei der Richtofferte sind es Richtpreise ohne Wahl.
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function variantenTests() {
  test.describe('Kundenportal: Varianten einer Offerte', () => {
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/zuruecksetzen`)
    })

    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: Varianten vergleichen, PDF öffnen, eine wählen und genau diese zusammenstellen`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/offerte`)
        await fetch(`${ATTRAPPE}/varianten`)
        await anmelden(page)
        await page.goto('/#unterlagen')
        const karte = page.locator('.varianten-karte')
        await expect(karte.getByRole('heading', { name: 'Ihre Varianten' })).toBeVisible()
        await expect(karte.getByText('Wir haben Ihnen 3 Varianten offeriert.')).toBeVisible()
        const felder = karte.locator('.variante')
        await expect(felder).toHaveCount(3)
        await expect(felder.nth(1)).toContainText('Solaranlage mit Speicher')
        await expect(felder.nth(1)).toContainText('10.8 kWp · Batterie 10 kWh')
        await expect(felder.nth(1)).toContainText("CHF 45'908.90")
        await expect(felder.nth(1)).toContainText('inkl. 8.1 % MWST')
        // Ohne gewählte Variante gibt es noch nichts zusammenzustellen.
        await expect(page.getByRole('link', { name: 'Zusammenstellen' })).toHaveCount(0)
        // PDF nur, wo eines hinterlegt ist.
        await expect(felder.nth(2).getByRole('button', { name: /PDF/ })).toHaveCount(0)
        const [fenster, datei] = await Promise.all([
          page.waitForEvent('popup'),
          page.context().waitForEvent('request', (r) => /\/datei\/variante-b\.pdf/.test(r.url())),
          felder.nth(1).getByRole('button', { name: 'PDF der Variante B öffnen' }).click(),
        ])
        expect(datei.url()).toContain('/datei/variante-b.pdf')
        await fenster.close()
        expect((await zustand()).zaehler.varianteGeoeffnet).toBe(1)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
        const [a, b] = [await felder.nth(0).boundingBox(), await felder.nth(1).boundingBox()]
        if (!a || !b) throw new Error('Varianten nicht sichtbar')
        // Am PC nebeneinander auf gleicher Höhe (zum Vergleichen), am Handy untereinander; das Bild steht oben,
        // der Preis unter dem Titel.
        if (geraet === 'PC') {
          expect(b.x).toBeGreaterThan(a.x + a.width - 1)
          expect(Math.abs(b.y - a.y)).toBeLessThan(2)
        } else expect(b.y).toBeGreaterThan(a.y + a.height - 1)
        const [bild, titel, preis] = [
          await felder.nth(0).locator('.variante-bild').boundingBox(),
          await felder.nth(0).locator('.variante-titel').boundingBox(),
          await felder.nth(0).locator('.variante-preis').boundingBox(),
        ]
        if (!bild || !titel || !preis) throw new Error('Bild oder Preis nicht sichtbar')
        expect(titel.y).toBeGreaterThan(bild.y + bild.height - 1)
        expect(preis.y).toBeGreaterThan(titel.y + titel.height - 1)

        // Wählen: Die Variante ist markiert, der Satz sagt es, und «Zusammenstellen» erscheint.
        await felder.nth(1).getByRole('button', { name: 'Variante B wählen' }).click()
        await expect(page.locator('#v-dank')).toHaveText('Variante B ist gewählt.')
        // Und es steht da, wie es weitergeht.
        await expect(page.locator('.varianten-karte')).toContainText('Als Nächstes stellen Sie Ihre Offerte zusammen.')
        await expect(felder.nth(1)).toHaveClass(/gewaehlt/)
        await expect(felder.nth(1).getByText('Gewählt', { exact: true })).toBeVisible()
        await expect(felder.nth(1).getByRole('button', { name: 'Variante B wählen' })).toHaveCount(0)
        await expect(felder.nth(0).getByRole('button', { name: 'Variante A wählen' })).toBeVisible()
        expect((await zustand()).zaehler.varianteGewaehlt).toBe(1)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        await karte.getByRole('link', { name: 'Zusammenstellen' }).click()
        // Grundlage und Komponenten sind die der Variante B: kein zweiter Speicher, der Preis von B.
        const grund = page.locator('.baustein.fest')
        await expect(grund).toContainText('Variante B · Solaranlage mit Speicher · fest dabei')
        await expect(grund).toContainText("CHF 45'908.90")
        await expect(page.getByText('Batteriespeicher 15 kWh')).toHaveCount(0)
        await expect(page.getByText('Notstrom-Umschaltung')).toBeVisible()
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)

        // Umentscheiden geht, solange nichts bestellt ist.
        await page.goto('/#unterlagen')
        await felder.nth(2).getByRole('button', { name: 'Variante C wählen' }).click()
        await expect(page.locator('#v-dank')).toHaveText('Variante C ist gewählt.')
        await expect(felder.nth(2)).toHaveClass(/gewaehlt/)
        await expect(felder.nth(1)).not.toHaveClass(/gewaehlt/)
        expect((await zustand()).zaehler.varianteGewaehlt).toBe(2)
        // Nach dem Neuladen steht die Wahl noch da, der Dank nicht mehr.
        await page.reload()
        await expect(felder.nth(2)).toHaveClass(/gewaehlt/)
        await expect(page.locator('#v-dank')).toHaveCount(0)
      })
    }

    test('Offener Wunsch: Die Variante bleibt fest, und das Portal sagt, warum', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/offerte`)
      await fetch(`${ATTRAPPE}/varianten`)
      await anmelden(page)
      await page.goto('/#unterlagen')
      const felder = page.locator('.varianten-karte .variante')
      await felder.nth(0).getByRole('button', { name: 'Variante A wählen' }).click()
      await page.locator('.varianten-karte').getByRole('link', { name: 'Zusammenstellen' }).click()
      await page.getByText('Ladestation 11 kW', { exact: true }).click()
      await page.getByRole('button', { name: 'Auswahl als Wunsch senden' }).first().click()
      await expect(page.getByText('Danke. Ihr Wunsch ist bei uns angekommen.')).toBeVisible()
      await page.goto('/#unterlagen')
      await expect(
        page.getByText(
          'Ihre Auswahl zu dieser Offerte ist bei uns. Solange wir sie bearbeiten, bleibt die Variante fest.',
        ),
      ).toBeVisible()
      await expect(felder.nth(0)).toHaveClass(/gewaehlt/)
      await expect(page.getByRole('button', { name: /Variante . wählen/ })).toHaveCount(0)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Richtofferte: Varianten als Richtpreise zum Vergleichen, ohne Wahl, auf Französisch', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/richtpreis`)
      await fetch(`${ATTRAPPE}/varianten`)
      await anmelden(page)
      await page.goto('/#unterlagen')
      const karte = page.locator('.varianten-karte')
      await expect(karte.getByText('Diese Varianten sind Richtpreise zum Vergleichen.')).toBeVisible()
      await expect(karte.locator('.variante')).toHaveCount(3)
      await expect(karte.locator('.variante').nth(2)).toContainText("CHF 37'835.00")
      await expect(karte.locator('.variante').nth(2)).toContainText('Richtpreis, inkl. 8.1 % MWST')
      // Trägt die Variante die Zahlen des PDF, stehen genau diese da: ganze Franken und die Bandbreite.
      await expect(karte.locator('.variante').nth(1)).toContainText("CHF 32'844")
      await expect(karte.locator('.variante').nth(1)).not.toContainText("32'844.00")
      await expect(karte.locator('.variante').nth(1)).toContainText("Bandbreite CHF 30'000 bis CHF 36'000")
      await expect(karte.getByRole('button')).toHaveCount(0)
      // Der nächste Schritt steht gleich bei den Varianten: der Termin vor Ort.
      await expect(karte.getByRole('link', { name: 'Termin anfragen' })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      await page.goto('/#zugang')
      await page.getByLabel('Français').check()
      await page.goto('/#unterlagen')
      await expect(karte.getByRole('heading', { name: 'Vos variantes' })).toBeVisible()
      await expect(karte.getByText('Ces variantes sont des prix indicatifs pour comparer.')).toBeVisible()
      await expect(karte.locator('.variante').nth(2)).toContainText('Toit entier avec batterie')
      await expect(karte.locator('.variante').nth(2)).toContainText('10.8 kWc · Batterie 10 kWh')
      await expect(karte.locator('.variante').nth(2)).toContainText('Prix indicatif, TVA de 8.1 % incluse')
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  })
}
