import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank } from './hilfen'

// Phase 6, «Fertig, wenn»: Lead mit N anlegen (Ort und Standort aus der PLZ), Kontakt mit Ergebnis
// erfassen, Lead über die Nummer in Ctrl K finden, Leads, Route, Kalender und Monatsbericht ohne Verstösse.
// Jeder Lauf legt einen eigenen Lead an (eindeutiger Name und Telefon).

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

const lauf = Date.now().toString().slice(-6)
const nachname = `Testlead${lauf}`
const telefon = `076 8${lauf.slice(0, 2)} ${lauf.slice(2, 4)} ${lauf.slice(4, 6)}`
let nummer = ''

/** WCAG 2.1 AA; Karte (Kacheln von aussen) und Meldungen ausgenommen. */
async function verstoesse(page: Page): Promise<string[]> {
  // Erst prüfen, wenn Dialoge fertig eingeblendet sind; mitten im Einblenden misst axe zu wenig Kontrast.
  await page.evaluate(
    'Promise.all(document.getAnimations().filter((a) => !(a.timeline && "source" in a.timeline)).map((a) => a.finished.catch(() => null)))',
  )
  const ergebnis = await new AxeBuilder({ page })
    .exclude('[data-sonner-toaster]')
    .exclude('.leaflet-container')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return ergebnis.violations.map(
    (v) =>
      `${v.id}: ${v.nodes
        .map((n) => n.target.join(' '))
        .slice(0, 3)
        .join(' | ')}`,
  )
}

test('Lead anlegen und Kontakt erfassen', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/sales')
  await expect(page.getByRole('heading', { name: 'Leads', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.keyboard.press('n')
  const dialog = page.getByRole('dialog', { name: 'Neuer Lead' })
  await dialog.getByLabel('Vorname').fill('Lena')
  await dialog.getByLabel('Nachname').fill(nachname)
  await dialog.getByLabel('Telefon').fill(telefon)
  await dialog.getByLabel('PLZ').fill('1630')
  // Ort, Standort und Sprache kommen aus dem PLZ-Verzeichnis.
  await expect(dialog.getByLabel('Ort')).toHaveValue('Bulle')
  await expect(dialog.getByText(/Standort Bulle/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Speichern' }).click()

  // Die Lead-Akte ist eine ganze Seite (02.11.2026): Nummer und Name im Titel, darunter die sechs Schritte.
  const titel = page.getByRole('heading', { level: 1, name: new RegExp(`Lena ${nachname}`) })
  await expect(titel).toBeVisible()
  const akte = page.locator('main')
  await expect(akte.getByRole('list', { name: 'Verkaufsschritte' })).toBeVisible()
  await expect(akte.getByText(/Richtpreis/).first()).toBeVisible()
  nummer = /L\d+/.exec((await titel.textContent()) ?? '')?.[0] ?? ''
  expect(nummer).toMatch(/^L\d+$/)
  await expect(akte.getByText('Lead neu').first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  // Eine gemeinsame Liste vom Termin bis zum Vertrag (Chris 1.1.2027), die Besichtigung kommt aus «Vor Ort».
  const weg = akte.getByRole('list', { name: 'Bis zum Vertrag' })
  await expect(weg.getByRole('listitem').filter({ hasText: 'Termin vor Ort' }).first()).toBeVisible()
  await expect(weg.getByText('Termin vereinbaren')).toBeVisible()
  await akte.getByRole('button', { name: /^Besichtigung/ }).click()
  await expect(akte.getByText(/Noch nichts vor Ort erfasst/)).toBeVisible()

  // Termin-Link (03.11.2026): ohne «Termin bei» sagt das CRM, was fehlt (mit Person: pgTAP termin_link.test.sql).
  await akte.getByRole('button', { name: /Termin-Link senden/ }).click()
  await page.getByRole('menuitem', { name: 'Per SMS' }).click()
  await expect(page.getByText('Bitte angeben, wer den Termin macht.').first()).toBeVisible()

  await akte.getByRole('button', { name: 'Kontakt erfassen' }).click()
  const gespraech = page.getByRole('dialog', { name: 'Kontakt erfassen' })
  await gespraech.getByRole('radio', { name: 'Anruf' }).click()
  await gespraech.getByRole('radio', { name: 'Kein Interesse' }).click()
  await expect(gespraech.getByText(/Wieder vorlegen in 12 Monaten/)).toBeVisible()
  await gespraech.getByLabel(/^Grund/).fill('Hat schon eine Anlage')
  await gespraech.getByLabel('Was wurde besprochen?').fill('Nachbar hat schon gebaut')
  await gespraech.getByRole('button', { name: 'Speichern' }).click()
  await expect(gespraech).toBeHidden()
  await expect(akte.getByText('Kein Interesse').first()).toBeVisible()
  await expect(akte.getByText('Nachbar hat schon gebaut')).toBeVisible()
})

test('Ctrl K findet den Lead über die Nummer', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.keyboard.press('Control+k')
  await page.keyboard.type(nummer)
  await page.getByRole('option', { name: new RegExp(`${nummer} · Lena ${nachname}`) }).click()
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(`Lena ${nachname}`) })).toBeVisible()
  await expect(page).toHaveURL(/#\/sales\?.*lead=/)
})

// Der Monatsbericht öffnet den laufenden Monat nach der Uhr des Browsers, die Datenbank zählt nach Schweizer Zeit.
// Ohne feste Zeitzone zeigt der Test in der Stunde vor Mitternacht UTC am Monatsende den alten, leeren Monat.
test.describe('Reiter in Schweizer Zeit', () => {
  test.use({ timezoneId: 'Europe/Zurich' })

  test('Reiter wie im alten CRM: Leads, Route, Kalender, Monatsbericht ohne Verstösse, hell und dunkel', async ({
    page,
  }) => {
    await anmelden(page, 'verkauf@test.local')
    for (const [ansicht, text, schema] of [
      ['liste', 'Nach Stand', 'dark'],
      ['tour', 'Adressen einfügen', 'light'],
      ['bericht', 'Leads in Halora Work', 'light'],
      ['kalender', 'Kalender laden', 'dark'],
    ] as const) {
      await page.emulateMedia({ colorScheme: schema })
      await page.goto(`/#/sales?ansicht=${ansicht}`)
      await expect(page.getByText(text).first()).toBeVisible()
      expect(await verstoesse(page), `${ansicht} (${schema})`).toEqual([])
    }

    // Genau vier Reiter; eine alte Adresse (Pipeline) zeigt keine Pipeline mehr.
    const reiter = page.getByRole('navigation', { name: 'Ansichten' }).getByRole('button')
    await expect(reiter).toHaveText(['Leads', 'Route', 'Kalender', 'Monatsbericht'])
    await page.goto('/#/sales?ansicht=pipeline')
    await expect(reiter).toHaveText(['Leads', 'Route', 'Kalender', 'Monatsbericht'])
    await expect(page.getByText('Abgeschlossene zeigen')).toHaveCount(0)
    await reiter.filter({ hasText: 'Leads' }).click()
    await expect(page.getByText('Nach Stand').first()).toBeVisible()
    // Gekauft und gefunden als Knöpfe mit Zahl, hinter «Filter» (Chris 3.12.2026: nur Hauptfilter offen).
    await page.getByRole('button', { name: /^Filter( \d+)?$/ }).click()
    await expect(
      page.getByRole('group', { name: 'Herkunft' }).getByRole('button', { name: /^Gekauft \d/ }),
    ).toBeVisible()
  })
})
