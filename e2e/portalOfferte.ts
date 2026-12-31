import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { ATTRAPPE, anmelden, zustand } from './portalHilfen'

// Kundenportal: Offerte zum Zusammenstellen (Entscheid 0077). Wählbar ist nur, was zusammengeht; die Auswahl geht
// als ein Wunsch an Halora. Wird von portal.spec.ts aufgerufen (gleiche Attrappe, nacheinander).

const kasten = (page: Page, name: RegExp) => page.getByRole('checkbox', { name })

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function offerteTests() {
  test.describe('Kundenportal: Offerte zusammenstellen', () => {
    // Die Attrappe steht hier bei «Offerte bereit», die Auswahl ist freigeschaltet.
    test.beforeEach(async () => {
      await fetch(`${ATTRAPPE}/offerte`)
    })

    test.describe('am Handy', () => {
      test.use({ viewport: { width: 390, height: 844 } })

      test('Was nicht zusammengeht, lässt sich nicht wählen; der Preis zählt mit', async ({ page }) => {
        await anmelden(page)
        await page.getByRole('link', { name: 'Offerte ansehen und zusammenstellen' }).click()
        await expect(page.getByRole('heading', { name: 'Ihre Offerte zusammenstellen' })).toBeVisible()
        await expect(page.getByRole('navigation').getByRole('link', { name: 'Offerte' })).toHaveAttribute(
          'aria-current',
          'page',
        )
        const summe = page.locator('.neu-preis strong')
        await expect(summe).toHaveText("CHF 38\'450.00")
        await expect(page.getByRole('button', { name: 'Auswahl als Wunsch senden' })).toBeDisabled()

        // Notstrom geht nur mit einem Speicher: gesperrt, mit dem Grund daneben.
        await expect(kasten(page, /Notstrom/)).toBeDisabled()
        await expect(
          page.getByText('Geht nur zusammen mit Batteriespeicher 10 kWh oder Batteriespeicher 15 kWh.'),
        ).toBeVisible()
        await kasten(page, /Batteriespeicher 10 kWh/).check({ force: true })
        await expect(kasten(page, /Notstrom/)).toBeEnabled()
        // Mit der Tastatur: Leertaste wählt das Kästchen, auf dem man steht.
        await kasten(page, /Notstrom/).focus()
        await page.keyboard.press('Space')
        await expect(kasten(page, /Notstrom/)).toBeChecked()
        await expect(summe).toHaveText("CHF 47\'368.25")

        // Zwei Speicher gehen nicht zusammen: der neue ersetzt den alten, Notstrom bleibt (ein Speicher ist da).
        await expect(page.getByText('Ersetzt Batteriespeicher 10 kWh.')).toBeVisible()
        await kasten(page, /Batteriespeicher 15 kWh/).check({ force: true })
        await expect(kasten(page, /Batteriespeicher 10 kWh/)).not.toBeChecked()
        await expect(page.getByRole('status').filter({ hasText: 'ersetzt' })).toHaveText(
          'Batteriespeicher 15 kWh ersetzt Batteriespeicher 10 kWh.',
        )
        await expect(kasten(page, /Notstrom/)).toBeChecked()
        await expect(summe).toHaveText("CHF 50\'286.95")

        // Ohne Speicher fällt Notstrom weg, und die Seite sagt es.
        await kasten(page, /Batteriespeicher 15 kWh/).uncheck({ force: true })
        await expect(page.getByText('Notstrom-Umschaltung fällt damit weg.')).toBeVisible()
        await expect(kasten(page, /Notstrom/)).toBeDisabled()
        await expect(summe).toHaveText("CHF 38\'450.00")

        // Am Handy bleibt der Preis in der Leiste sichtbar.
        await kasten(page, /Ladestation 11 kW/).check({ force: true })
        await expect(page.locator('.preisleiste')).toContainText("CHF 41\'033.60")
        await expect(page.locator('.preisleiste')).toBeInViewport()
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
        // Nichts davon ist gesendet.
        expect((await zustand()).zaehler.wunsch).toBe(0)
      })

      test('Senden ergibt einen Wunsch, auch nach einem Funkloch; ändern ändert ihn; die Antwort steht dabei', async ({
        page,
      }) => {
        await anmelden(page)
        await page.goto('/#offerte')
        await kasten(page, /Batteriespeicher 10 kWh/).check({ force: true })
        await kasten(page, /Ladestation 11 kW/).check({ force: true })
        await page.getByLabel('Bemerkung (freiwillig)').fill('Bitte vor dem Sommer.')
        // Neu geladen, bevor gesendet ist: Auswahl und Bemerkung stehen noch da.
        await page.reload()
        await expect(kasten(page, /Ladestation 11 kW/)).toBeChecked()
        await expect(page.getByLabel('Bemerkung (freiwillig)')).toHaveValue('Bitte vor dem Sommer.')

        let erste = true
        await page.route('**/api/offerte-wunsch', async (weg) => {
          if (!erste) return weg.continue()
          erste = false
          // Der Wunsch kommt beim Server an, aber die Antwort geht unterwegs verloren.
          await weg.fetch()
          await weg.abort('connectionfailed')
        })
        await page.getByRole('button', { name: 'Auswahl als Wunsch senden' }).click()
        await expect(page.getByText(/Keine Verbindung/)).toBeVisible()
        await page.getByRole('button', { name: 'Auswahl als Wunsch senden' }).click()
        await expect(page.getByText('Danke. Ihr Wunsch ist bei uns angekommen.')).toBeVisible()
        await expect(
          page.getByText(/Ihr Wunsch vom .* ist bei uns\. Wir melden uns spätestens am Montag, 18\. Januar\./),
        ).toBeVisible()
        await expect(page.getByText('Gewünscht: Batteriespeicher 10 kWh und Ladestation 11 kW.')).toBeVisible()
        let z = await zustand()
        expect([z.zaehler.wunsch, z.zaehler.vorgaenge]).toEqual([2, 1])

        // Dieselbe Auswahl nochmals senden geht nicht; eine andere ändert den offenen Wunsch.
        await expect(page.getByRole('button', { name: 'Wunsch ändern' })).toBeDisabled()
        await kasten(page, /Lastmanagement/).check({ force: true })
        await page.getByRole('button', { name: 'Wunsch ändern' }).click()
        await expect(
          page.getByText(/Gewünscht: Batteriespeicher 10 kWh, Ladestation 11 kW und Lastmanagement/),
        ).toBeVisible()
        z = await zustand()
        expect([z.zaehler.vorgaenge, z.zaehler.wunschGeaendert]).toEqual([1, 1])

        // Halora antwortet: die Antwort steht bei der Auswahl, ein neuer Wunsch ist wieder möglich.
        await fetch(`${ATTRAPPE}/antworten`)
        await page.reload()
        await expect(page.getByText(/Antwort von Loris Pisciotta am/)).toBeVisible()
        await expect(page.getByText('Gerne. Die angepasste Offerte finden Sie morgen hier im Portal.')).toBeVisible()
        await expect(page.getByRole('button', { name: 'Auswahl als Wunsch senden' })).toBeDisabled()
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })

      test('Der Server nimmt keine Auswahl an, die nicht zusammengeht, auch wenn die Seite sie schickte', async ({
        page,
      }) => {
        await anmelden(page)
        const sende = (auswahl: string[]) =>
          page.evaluate<number>(`fetch('/api/offerte-wunsch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Mein-Halora': '1' },
            body: JSON.stringify({ id: crypto.randomUUID(), fassung: '22222222-2222-4222-8222-222222222222', auswahl: ${JSON.stringify(auswahl)} }),
          }).then((r) => r.status)`)
        expect(await sende(['a000000003'])).toBe(400) // Notstrom ohne Speicher
        expect(await sende(['a000000001', 'a000000002'])).toBe(400) // zwei Speicher
        expect(await sende(['Speicher gratis'])).toBe(400) // erfunden
        expect(await sende([])).toBe(400) // nichts
        expect((await zustand()).zaehler.vorgaenge).toBe(0)
      })

      test('Auf Französisch', async ({ page }) => {
        await anmelden(page)
        await page.evaluate(`fetch('/api/sprache', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Mein-Halora': '1' },
          body: JSON.stringify({ sprache: 'fr' }),
        })`)
        await page.goto('/#offerte')
        await page.reload()
        await expect(page.getByRole('heading', { name: 'Composer votre offre' })).toBeVisible()
        await expect(
          page.getByText('Possible uniquement avec Batterie de stockage 10 kWh ou Batterie de stockage 15 kWh.'),
        ).toBeVisible()
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)
      })
    })

    test.describe('am PC', () => {
      test.use({ viewport: { width: 1440, height: 900 } })

      test('Bausteine links, die Auswahl mit dem Preis bleibt rechts daneben stehen', async ({ page }) => {
        await anmelden(page)
        await page.getByRole('navigation').getByRole('link', { name: 'Offerte' }).click()
        await kasten(page, /Batteriespeicher 10 kWh/).check({ force: true })
        const [links, rechts] = [page.locator('.bausteine'), page.locator('.offerte-summe')]
        const [l, r] = [await links.boundingBox(), await rechts.boundingBox()]
        expect(r && l && r.x > l.x + l.width).toBe(true)
        await expect(page.locator('.preisleiste')).toBeHidden()
        await page.mouse.wheel(0, 600)
        await expect(rechts.locator('.neu-preis')).toBeInViewport()
        // Bei den Unterlagen führt ein Knopf zur selben Seite.
        await page.getByRole('navigation').getByRole('link', { name: 'Unterlagen' }).click()
        await page.getByRole('link', { name: 'Zusammenstellen' }).click()
        await expect(kasten(page, /Batteriespeicher 10 kWh/)).toBeChecked()
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      })
    })
  })

  test('Kundenportal: ohne freigeschaltete Auswahl gibt es keinen Bereich «Offerte»', async ({ page }) => {
    await anmelden(page)
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Offerte' })).toHaveCount(0)
    await page.goto('/#offerte')
    await expect(page.getByText(/Zu Ihrer Offerte gibt es im Moment nichts auszuwählen/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Zu den Unterlagen' })).toBeVisible()
  })
}
