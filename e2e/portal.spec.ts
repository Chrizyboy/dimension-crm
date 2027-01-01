import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { belegTests } from './portalBeleg'
import { kontaktTests } from './portalKontakt'
import { lebenTests } from './portalLeben'
import { meldungenTests } from './portalMeldungen'
import { offerteTests } from './portalOfferte'
import { anlageTests } from './portalAnlage'
import { projektTests } from './portalProjekt'
import { pruefrundeTests } from './portalPruefrunde'
import { pruefrunde3Tests } from './portalPruefrunde3'
import { anfrageTests } from './portalAnfrage'
import { ergaenzungenTests } from './portalErgaenzungen'
import { pruefrunde4Tests } from './portalPruefrunde4'
import { rechnungenTests } from './portalRechnungen'
import { sprachenTests } from './portalSprachen'
import { terminTests } from './portalTermin'
import { unterlagenTests } from './portalUnterlagen'
import { variantenTests } from './portalVarianten'
import { vertragTests } from './portalVertrag'
import { zugangTests } from './portalZugang'
import { ATTRAPPE, EMAIL, anmelden, unterschreibeVonHand, zustand } from './portalHilfen'

// Kundenportal «Mein Halora» (Ordner portal/): Oberfläche und Portal-Server gegen die Attrappe der Edge Function
// (portal/pruefung/attrappe.mjs, erfundene Daten). Die Regeln der Datenbank prüfen die pgTAP-Tests portal_*.
// Die Attrappe hat einen gemeinsamen Zustand, darum laufen diese Tests nacheinander.
test.describe.configure({ mode: 'serial' })

/** Geht bis zum Feld für den Bestätigungscode des Werkvertrags. */
async function bisZumCode(page: Page) {
  await page.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
  await page.getByLabel(/Ich habe den Werkvertrag/).check()
  await page.getByLabel(/Ich bin berechtigt/).check()
  // Ohne Unterschrift von Hand bleibt der Knopf gesperrt.
  await expect(page.getByRole('button', { name: 'Code anfordern' })).toBeDisabled()
  await unterschreibeVonHand(page)
  await page.getByRole('button', { name: 'Code anfordern' }).click()
  await expect(page.getByLabel('Code (sechs Ziffern)')).toBeVisible()
}

test.beforeEach(async () => {
  await fetch(`${ATTRAPPE}/zuruecksetzen`)
})

test.describe('Kundenportal am Handy', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('Anmeldung mit Code: falscher Code bleibt draussen, das Token liegt nur im geschützten Cookie', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByLabel('Ihre E-Mail-Adresse').fill(EMAIL)
    await page.getByRole('button', { name: 'Code senden' }).click()
    await expect(page.getByText(/Wenn diese Adresse bei uns hinterlegt ist/)).toBeVisible()
    await page.getByLabel(/Code aus der E-Mail/).fill('000000')
    await page.getByRole('button', { name: 'Anmelden' }).click()
    await expect(page.getByText(/Der Code stimmt nicht oder ist abgelaufen/)).toBeVisible()
    expect(await page.context().cookies()).toHaveLength(0)

    await page.getByLabel(/Code aus der E-Mail/).fill('123456')
    await page.getByRole('button', { name: 'Anmelden' }).click()
    await expect(page.getByText('Guten Tag, Herr Meier.')).toBeVisible()
    const [cookie] = await page.context().cookies()
    expect(cookie).toMatchObject({ name: '__Host-mh_sitzung', httpOnly: true, secure: true, sameSite: 'Lax' })
    // Als Text ausgewertet, weil die Tests ohne Browser-Typen übersetzt werden.
    expect(await page.evaluate<string>('document.cookie')).toBe('')
  })

  test('Start zeigt Stand, Rückmeldetag und wer zuständig ist', async ({ page }) => {
    await anmelden(page)
    await expect(page.getByText('Ihr Werkvertrag ist bereit.')).toBeVisible()
    await expect(page.getByText('Schritt 3 von 6: Vertrag')).toBeVisible()
    await expect(page.getByText(/spätestens Donnerstag, 21\. Januar/)).toBeVisible()
    // Die zuständige Person ist dieselbe wie die Ansprechperson darunter: Sie steht nur einmal da.
    await expect(page.getByText('Für Sie zuständig:')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Ihre Ansprechperson' })).toBeVisible()
    await expect(page.getByText('Loris Pisciotta').first()).toBeVisible()
    await expect(page.getByText('Das haben wir bereits für Sie erledigt')).toBeVisible()
    const ergebnis = await new AxeBuilder({ page }).analyze()
    expect(ergebnis.violations).toEqual([])
  })

  test('Werkvertrag unterschreiben: Doppelklick schliesst genau einmal ab, danach zeigen alle Seiten denselben Stand', async ({
    page,
  }) => {
    await anmelden(page)
    await bisZumCode(page)
    // Der Code gilt für genau diese Unterschrift: Sie steht jetzt fest. «Neu unterschreiben» beginnt von vorn.
    await expect(page.getByText('Mit dieser Unterschrift haben Sie den Code angefordert.')).toBeVisible()
    await page.getByRole('button', { name: 'Neu unterschreiben' }).click()
    await expect(page.getByLabel('Code (sechs Ziffern)')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Code anfordern' })).toBeDisabled()
    await unterschreibeVonHand(page)
    await page.getByRole('button', { name: 'Code anfordern' }).click()
    const bestaetigen = page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' })
    await expect(bestaetigen).toBeDisabled()
    await page.getByLabel('Code (sechs Ziffern)').fill('000000')
    await bestaetigen.click()
    await expect(page.getByText(/Der Code stimmt nicht oder ist abgelaufen/)).toBeVisible()
    await page.getByLabel('Code (sechs Ziffern)').fill('654321')
    await bestaetigen.dblclick()
    await expect(page.getByText('Vielen Dank. Sie haben den Werkvertrag verbindlich unterschrieben.')).toBeVisible()
    // Kein Knopf mehr, mit dem sich der Entscheid wiederholen liesse.
    await expect(page.getByRole('button', { name: 'Code anfordern' })).toHaveCount(0)
    await expect(bestaetigen).toHaveCount(0)
    // Zwei Anfragen: der falsche Code und genau eine für den Doppelklick.
    expect((await zustand()).zaehler).toMatchObject({ unterschreiben: 2, abschluss: 1 })

    // Nach dem Neuladen bleibt der Entscheid, und Start wie Unterlagen zeigen ihn.
    await page.reload()
    await expect(page.getByText('Sie haben diesen Werkvertrag bereits unterschrieben.')).toBeVisible()
    // Die eigene Unterschrift steht bei der Person, als Zeichnung.
    await expect(page.getByRole('img', { name: 'Unterschrift von Hans Meier' })).toBeVisible()
    // Nach der Unterschrift steht da, wie es weitergeht, in den Worten aus der Planung.
    const weiter = page.locator('section', { has: page.getByRole('heading', { name: 'So geht es weiter' }) })
    await expect(weiter).toContainText('Ihr Auftrag ist bestätigt. Wir bereiten die Montage vor.')
    await page.getByRole('link', { name: 'Start', exact: true }).click()
    await expect(page.getByText('Ihr Auftrag ist bestätigt. Wir bereiten die Montage vor.')).toBeVisible()
    await expect(page.getByRole('link', { name: /unterschreiben/ })).toHaveCount(0)
    await page.getByRole('link', { name: 'Unterlagen', exact: true }).click()
    await expect(page.getByText('unterschrieben', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ansehen und unterschreiben' })).toHaveCount(0)
  })

  test('Zwei Geräte: Wer zu spät unterschreibt, sieht den geltenden Stand, abgeschlossen wird nur einmal', async ({
    page,
    browser,
  }) => {
    await anmelden(page)
    await bisZumCode(page)
    const zweites = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
    await anmelden(zweites)
    // Auf dem zweiten Gerät ist der Code schon unterwegs: Es geht dort direkt beim Code weiter.
    await zweites.getByRole('link', { name: 'Werkvertrag ansehen und unterschreiben' }).click()
    await expect(zweites.getByText(/Ihr Code ist unterwegs/)).toBeVisible()

    await page.getByLabel('Code (sechs Ziffern)').fill('654321')
    await page.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
    await expect(page.getByText('Vielen Dank. Sie haben den Werkvertrag verbindlich unterschrieben.')).toBeVisible()

    await zweites.getByLabel('Code (sechs Ziffern)').fill('654321')
    await zweites.getByRole('button', { name: 'Werkvertrag verbindlich unterschreiben' }).click()
    await expect(zweites.getByText(/verbindlich unterschrieben|bereits unterschrieben/)).toBeVisible()
    await expect(zweites.getByRole('button', { name: 'Code anfordern' })).toHaveCount(0)
    expect((await zustand()).zaehler.abschluss).toBe(1)
    await zweites.context().close()
  })

  test('Entzogener Zugang: die offene Sitzung endet beim nächsten Schritt, das Cookie verschwindet', async ({
    page,
  }) => {
    await anmelden(page)
    await fetch(`${ATTRAPPE}/sperren`)
    await page.getByRole('link', { name: 'Unterlagen', exact: true }).click()
    await page.getByRole('button', { name: 'Öffnen' }).first().click()
    await expect(page.getByText('Bitte melden Sie sich neu an.', { exact: false })).toBeVisible()
    await expect(page.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
    expect(await page.context().cookies()).toHaveLength(0)
  })

  test('Abmelden beendet die Sitzung auch auf dem Server', async ({ page }) => {
    await anmelden(page)
    expect((await zustand()).sitzungen).toBe(1)
    await page.getByRole('link', { name: 'Hilfe' }).click()
    await page.getByRole('button', { name: 'Abmelden' }).click()
    await expect(page.getByLabel('Ihre E-Mail-Adresse')).toBeVisible()
    expect((await zustand()).sitzungen).toBe(0)
    expect(await page.context().cookies()).toHaveLength(0)
  })

  test('Bei 320 Pixeln nichts abgeschnitten, Französisch vor der Anmeldung wählbar', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Français' }).click()
    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await page.getByRole('button', { name: 'Deutsch' }).click()
    await anmelden(page)
    for (const name of ['Start', 'Unterlagen', 'Hilfe']) {
      await page.getByRole('link', { name, exact: true }).click()
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= innerWidth + 1')).toBe(true)
    }
  })

  test('Die Leiste der Bereiche liegt am Handy unten und verdeckt die Kopfzeile nicht', async ({ page }) => {
    await anmelden(page)
    const leiste = await page.locator('#reiter').boundingBox()
    const logo = await page.locator('#logo').boundingBox()
    expect(Math.round((leiste?.y ?? 0) + (leiste?.height ?? 0))).toBe(844)
    expect(leiste?.y ?? 0).toBeGreaterThan((logo?.y ?? 0) + (logo?.height ?? 0))
    await expect(page.locator('#logo')).toBeInViewport()
  })

  test('Im Querformat verdecken feste Leisten höchstens einen Viertel der Höhe', async ({ page }) => {
    await page.setViewportSize({ width: 747, height: 325 })
    await anmelden(page)
    for (const name of ['Start', 'Unterlagen', 'Hilfe']) {
      await page.getByRole('link', { name, exact: true }).click()
      const fest = await page.evaluate<number>(
        "[...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed').reduce((s, e) => s + e.getBoundingClientRect().height, 0)",
      )
      expect(fest).toBeLessThanOrEqual(325 / 4)
      expect(await page.evaluate<boolean>('document.documentElement.scrollWidth <= innerWidth + 1')).toBe(true)
    }
  })
})

test.describe('Kundenportal am PC', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('Seiten ohne Befund der Barrieren-Prüfung, Sicherheits-Köpfe gesetzt', async ({ page }) => {
    const antwort = await page.goto('/')
    const kopf = antwort?.headers() ?? {}
    expect(kopf['content-security-policy']).toContain("default-src 'self'")
    expect(kopf['x-frame-options']).toBe('DENY')
    expect(kopf['referrer-policy']).toBe('no-referrer')
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await anmelden(page)
    for (const name of ['Unterlagen', 'Hilfe']) {
      await page.getByRole('link', { name, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }
    await page.goto('/#unterlagen')
    await page.getByRole('link', { name: 'Ansehen und unterschreiben' }).click()
    await expect(page.getByRole('heading', { name: 'Werkvertrag unterschreiben' })).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })

  test('Eine fremde Seite kann nichts auslösen: ohne eigenen Kopf lehnt der Server ab', async ({ page }) => {
    await anmelden(page)
    const status = await page.evaluate(async () => {
      const r = await fetch('/api/abmelden', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      return r.status
    })
    expect(status).toBe(403)
    expect((await zustand()).sitzungen).toBe(1)
  })
})

meldungenTests()
kontaktTests()
zugangTests()
sprachenTests()
unterlagenTests()

terminTests()
belegTests()
offerteTests()
vertragTests()
projektTests()
rechnungenTests()
anlageTests()
pruefrundeTests()
pruefrunde3Tests()
pruefrunde4Tests()
anfrageTests()
ergaenzungenTests()
variantenTests()
lebenTests()
