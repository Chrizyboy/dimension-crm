import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { ATTRAPPE, anmelden } from './portalHilfen'

// Kundenportal: Seite «Projekt» mit Meilensteinen (nach der Unterschrift, bis zur Übergabe). Wird von portal.spec.ts
// aufgerufen (gleiche Attrappe, nacheinander).

/** Meldet die Tests an (Aufruf beim Laden von portal.spec.ts). */
export function projektTests() {
  test.describe('Kundenportal: Ihr Projekt', () => {
    for (const [geraet, viewport] of [
      ['Handy', { width: 390, height: 844 }],
      ['PC', { width: 1440, height: 900 }],
    ] as const) {
      test(`${geraet}: Meilensteine zeigen, wo das Projekt steht, ohne Internes`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await fetch(`${ATTRAPPE}/projekt`)
        await anmelden(page)
        // Die Startseite führt mit einem Knopf zum Projekt, und der Bereich steht in der Leiste.
        const bereiche = page.getByRole('navigation', { name: 'Bereiche' })
        await expect(bereiche.getByRole('link', { name: 'Projekt' })).toBeVisible()
        await page.getByRole('link', { name: 'Projekt im Detail ansehen' }).click()
        await expect(page.getByRole('heading', { name: 'Ihr Projekt', level: 1 })).toBeVisible()
        await expect(bereiche.getByRole('link', { name: 'Projekt' })).toHaveAttribute('aria-current', 'page')

        await expect(page.getByText('Ihr Auftrag ist bestätigt. Der Montagetermin steht fest.')).toBeVisible()
        await expect(page.getByText('1 von 6 Meilensteinen abgeschlossen')).toBeVisible()
        await expect(page.getByText('Montagebeginn: Montag, 8. März')).toHaveCount(1)

        const weg = page.locator('.meilensteine > li')
        await expect(weg).toHaveCount(6)
        await expect(weg.locator('h3')).toHaveText([
          'Auftrag',
          'Bewilligungen und Förderung',
          'Vorbereitung',
          'Montage',
          'Inbetriebnahme und Abnahme',
          'Abschluss',
        ])
        // Jeder Stand steht als Wort da, nicht nur als Farbe.
        await expect(weg.nth(0)).toContainText('Abgeschlossen')
        // «Hier stehen wir» ist dort, wo am weitesten gearbeitet wird. Was davor noch läuft, bleibt «In Arbeit»,
        // und was davor noch fehlt, heisst «noch offen» (nicht «folgt»).
        await expect(weg.nth(1)).toContainText('In Arbeit')
        await expect(weg.nth(1)).toContainText('Förderung bei Kanton oder Gemeinde beantragt' + 'noch offen')
        await expect(weg.nth(2)).toContainText('Hier stehen wir')
        await expect(weg.nth(2)).toHaveAttribute('aria-current', 'step')
        await expect(page.locator('.meilensteine > li[aria-current]')).toHaveCount(1)
        await expect(weg.nth(2)).toContainText('Gerüst und Absturzsicherung organisiert' + 'folgt')
        await expect(weg.nth(3)).toContainText('Folgt')
        await expect(weg.nth(1)).toContainText('Meldung oder Baugesuch bei der Gemeinde' + 'erledigt am 03.02.2027')
        await expect(weg.nth(1)).toContainText('Anschlussgesuch beim Netzbetreiber' + 'eingereicht am 28.01.2027')
        // Abgeschlossenes ist zugeklappt und lässt sich öffnen.
        await expect(weg.nth(0).getByText('Anzahlung eingegangen')).toBeHidden()
        await weg.nth(0).getByText('Die 2 Schritte ansehen').click()
        await expect(weg.nth(0).getByText('Anzahlung eingegangen')).toBeVisible()
        // Interne Schritte der Projektleitung gibt es hier nicht.
        await expect(page.getByText(/Installationsanzeige|Kontrollorgan|Beglaubigung/)).toHaveCount(0)

        await expect(page.getByRole('heading', { name: 'Ihre Projektleitung' })).toBeVisible()
        await expect(page.getByText('Andreas Meyer')).toBeVisible()
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true)

        await page.getByRole('link', { name: 'Frage zum Projekt stellen' }).click()
        await expect(page.getByRole('heading', { name: 'Hilfe und Kontakt', level: 1 })).toBeVisible()
      })
    }

    test('Französisch, und am Ende ist alles abgeschlossen', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await fetch(`${ATTRAPPE}/projekt`)
      await anmelden(page)
      await page.evaluate(`fetch('/api/sprache', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mein-halora': '1' },
        body: JSON.stringify({ sprache: 'fr' }),
      })`)
      await page.goto('/#projekt')
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Votre projet', level: 1 })).toBeVisible()
      await expect(page.getByText('Étapes clés terminées : 1 sur 6')).toBeVisible()
      const weg = page.locator('.meilensteine > li')
      await expect(weg.nth(1)).toContainText('En cours')
      await expect(weg.nth(1)).toContainText('déposé le 28.01.2027')
      await expect(weg.nth(1)).toContainText('reste à faire')
      await expect(weg.nth(2)).toContainText('Nous en sommes ici')
      await expect(page.getByText('Début du montage\u00a0: lundi 8 mars')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

      await fetch(`${ATTRAPPE}/projekt-fertig`)
      await page.reload()
      await expect(page.getByText('Toutes les étapes clés sont terminées.')).toBeVisible()
      await expect(page.locator('.meilenstein.jetzt')).toHaveCount(0)
      await expect(weg.nth(5)).toContainText('Terminé')
    })

    test('Ohne Projekt gibt es den Bereich nicht, und die Adresse zeigt einen ruhigen Satz', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await anmelden(page)
      await expect(
        page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name: 'Projekt' }),
      ).toHaveCount(0)
      await page.goto('/#projekt')
      await expect(page.getByText(/Sobald Ihr Auftrag bestätigt ist/)).toBeVisible()
    })
  })
}
