import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden } from './portalHilfen'

// Kundenportal: Bilder zu Offerte, Anlage und «Weitere Leistungen», die Live-Ansicht «Jetzt gerade» und das Bild der
// Ansprechperson (Chris, 1.1.2027: «wie im Herstellerportal», «auch das Bild vom Berater»).
// Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

const ohneQuerRollen = (page: import('@playwright/test').Page) =>
  page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth + 1')

/** Adressen der Bilder einer Liste, in der Reihenfolge der Seite. */
const bildAdressen = (page: import('@playwright/test').Page, wahl: string) =>
  page.evaluate<string[]>(`[...document.querySelectorAll(${JSON.stringify(wahl)})].map((x) => x.getAttribute('src'))`)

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
      // Jede Option hat ein Bild, auch Notstrom und Lastmanagement, und keines steht zweimal: Die zwei Speicher
      // zeigen denselben Speicher in zwei Grössen.
      const kacheln = await bildAdressen(page, '.baustein.mit-bild .bild-kachel img')
      expect(kacheln).toHaveLength(5)
      expect(new Set(kacheln).size).toBe(5)
      expect(kacheln.slice(0, 3)).toEqual([
        '/bild/thema/speicher-2-k.webp',
        '/bild/thema/speicher-3-k.webp',
        '/bild/thema/notstrom-k.webp',
      ])
      expect(kacheln[4]).toBe('/bild/thema/lastmanagement-k.webp')
      expect(await ohneQuerRollen(page)).toBe(true)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    test('Das Hausbild der Offerte folgt der Auswahl: mit Speicher und Ladestation stehen sie im Bild', async ({
      page,
    }) => {
      await fetch(`${ATTRAPPE}/offerte`)
      await anmelden(page)
      await page.goto('/#offerte')
      const bild = page.locator('.bild-flaeche.szene img')
      await expect(bild).toHaveAttribute('src', '/bild/haus/solar.webp')
      await page.getByRole('checkbox', { name: /Batteriespeicher 10 kWh/ }).check({ force: true })
      await expect(bild.last()).toHaveAttribute('src', '/bild/haus/solar-speicher.webp')
      await page.getByRole('checkbox', { name: /Ladestation 11 kW/ }).check({ force: true })
      await expect(bild.last()).toHaveAttribute('src', '/bild/haus/solar-speicher-laden.webp')
      // Nach dem Überblenden bleibt ein einziges Bild stehen.
      await expect(bild).toHaveCount(1)
      // Notstrom ändert das Haus nicht, abwählen nimmt den Speicher wieder aus dem Bild.
      await page.getByRole('checkbox', { name: /Batteriespeicher 10 kWh/ }).uncheck({ force: true })
      await expect(bild.last()).toHaveAttribute('src', '/bild/haus/solar-laden.webp')
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })

    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: Varianten zeigen dasselbe Haus je anders ausgestattet, kein Bild zweimal`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/offerte`)
        await fetch(`${ATTRAPPE}/varianten`)
        await anmelden(page)
        await page.goto('/#unterlagen')
        await expect(page.locator('.variante.bild-oben')).toHaveCount(3)
        // A nur Solar, B mit Speicher («ohne Speicher» bei A zählt nicht als Speicher), C mehr Module.
        expect(await bildAdressen(page, '.variante .variante-bild img')).toEqual([
          '/bild/haus/solar.webp',
          '/bild/haus/solar-speicher.webp',
          '/bild/haus/gross.webp',
        ])
        await expect(page.locator('.varianten-karte .bild-quelle')).toContainText('dasselbe Haus')
        if (geraet === 'PC') {
          // Nebeneinander, und die Preise stehen auf einer Höhe (auch wenn eine Variante kein PDF hat).
          const oben = await page.evaluate<number[]>(
            "[...document.querySelectorAll('.variante .variante-preis')].map((x) => Math.round(x.getBoundingClientRect().top))",
          )
          expect(new Set(oben).size).toBe(1)
        }
        expect(await ohneQuerRollen(page)).toBe(true)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })
    }

    // Wärmepumpe, Klima, Dach: jede Variante mit dem Bild ihrer Bauart, jede Option mit ihrem eigenen Bild.
    for (const [gewerk, varianten, optionen] of [
      ['wp', ['wp-aussen', 'wp-innen', 'wp-erdsonde'], ['warmwasser', 'puffer', 'rueckbau', 'regelung']],
      ['klima', ['klima-wand', 'klima-multi', 'klima-truhe'], ['klima-wand', 'klima-truhe', 'klima-kassette']],
      [
        'dach',
        ['dach-ziegel', 'dach-daemmung', 'dach-fenster'],
        ['dach-fenster', 'dach-daemmung', 'dach-spengler', 'dach-geruest'],
      ],
    ] as const) {
      test(`Offerte als «${gewerk}»: Varianten und Optionen je mit eigenem Bild, am Handy und am PC`, async ({
        page,
      }) => {
        await fetch(`${ATTRAPPE}/offerte`)
        await fetch(`${ATTRAPPE}/varianten`)
        await fetch(`${ATTRAPPE}/gewerk-${gewerk}`)
        await anmelden(page)
        for (const viewport of [
          { width: 390, height: 844 },
          { width: 1440, height: 900 },
        ]) {
          await page.setViewportSize(viewport)
          await page.goto('/#unterlagen')
          await expect(page.locator('.variante.bild-oben')).toHaveCount(3)
          expect(await bildAdressen(page, '.variante .variante-bild img')).toEqual(
            varianten.map((name) => `/bild/thema/${name}.webp`),
          )
          // Kein Hausbild: der Satz «dasselbe Haus» steht nur bei der Solaranlage.
          await expect(page.locator('.varianten-karte .bild-quelle')).toHaveCount(0)
          // Jedes Bild ist wirklich geladen.
          expect(
            await page.evaluate<boolean>(
              "[...document.querySelectorAll('.variante .variante-bild img')].every((b) => b.complete && b.naturalWidth > 0)",
            ),
          ).toBe(true)
          expect(await ohneQuerRollen(page)).toBe(true)
        }
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

        // Variante A wählen, dann zusammenstellen: die Optionen dieses Gewerks mit ihren Bildern.
        await page.locator('.variante').first().getByRole('button', { name: 'Variante A wählen' }).click()
        await page.goto('/#offerte')
        await expect(page.locator('.baustein.mit-bild').first()).toBeVisible()
        const kacheln = await bildAdressen(page, '.baustein.mit-bild .bild-kachel img')
        expect(kacheln).toEqual(optionen.map((name) => `/bild/thema/${name}-k.webp`))
        // Oben das Bild des Gewerks, nicht das Solarhaus.
        await expect(page.locator('.bild-flaeche.szene')).toHaveCount(0)
        await expect(page.locator('.karte.mit-bild .bild-flaeche img').first()).toHaveAttribute(
          'src',
          /\/bild\/thema\//,
        )
        expect(await ohneQuerRollen(page)).toBe(true)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })
    }

    test('Alle Bilder der Gewerke liegen gross und klein vor', async ({ request }) => {
      const namen = [
        ...['waermepumpe', 'wp-aussen', 'wp-innen', 'wp-erdsonde', 'warmwasser', 'puffer', 'rueckbau', 'regelung'],
        ...['klima-wand', 'klima-truhe', 'klima-kassette', 'klima-multi', 'klima-aussen'],
        ...['dach-ziegel', 'dach-fenster', 'dach-daemmung', 'dach-spengler', 'dach-geruest', 'dach-flach'],
        ...['solar', 'speicher', 'laden', 'module'],
      ]
      for (const name of namen)
        for (const art of ['', '-k']) {
          const antwort = await request.get(`/bild/thema/${name}${art}.webp`)
          expect(antwort.status(), name + art).toBe(200)
          expect(antwort.headers()['content-type'], name + art).toContain('image/webp')
        }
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
