import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank, waehleReiter } from './hilfen'

// Phase 9: Projekte & Montage, Service & Garantie, Wartungsverträge. Reiter des Projekt-Boards und die
// Projekt-Akte ohne Verstösse; einen Service-Fall mit Notiz erfassen und erledigen; einen Wartungsvertrag
// anlegen und eine Wartung eintragen. Kunde ist der Testkunde aus kunden.spec.

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

const lauf = Date.now().toString().slice(-6)

/** WCAG 2.1 AA; Meldungen ausgenommen. */
async function verstoesse(page: Page): Promise<string[]> {
  // Erst prüfen, wenn Dialoge fertig eingeblendet sind; mitten im Einblenden misst axe zu wenig Kontrast.
  await page.evaluate(
    'Promise.all(document.getAnimations().filter((a) => !(a.timeline && "source" in a.timeline)).map((a) => a.finished.catch(() => null)))',
  )
  const ergebnis = await new AxeBuilder({ page })
    .exclude('[data-sonner-toaster]')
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

/** Testkunden in der Kundenwahl suchen und den ersten Treffer nehmen. */
async function testkunde(page: Page) {
  await page.getByPlaceholder('Name, Firma oder Ort suchen').fill('Testkunde')
  await page.getByRole('option').first().click()
}

test('Projekte: Leitstand, Meine Woche, Zeitplan, Bewilligungen und Akte', async ({ page }) => {
  // Mehrere Prüfungen auf Barrierefreiheit über grosse Tabellen (mit Importdaten mehrere hundert Projekte).
  test.slow()
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/projects')
  await expect(page.getByRole('heading', { name: 'Projekte & Montage', level: 1 })).toBeVisible()
  // Zuerst «Muri · Bulle» (Bauplanung wie V234), dann nach Phase.
  await expect(page.getByRole('region', { name: 'Muri' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: 'Nach Phase' }).click()
  await expect(page.getByRole('region', { name: 'Bewilligungen' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  // Reiter wie V234 (Entscheid 0067): Bauplanung · Zeitplanung · Bewilligungen.
  for (const reiter of ['Zeitplanung', 'Bewilligungen', 'Bauplanung']) {
    await waehleReiter(page, reiter)
    await expect(page.getByRole('tab', { name: reiter })).toHaveAttribute('aria-selected', 'true')
    expect(await verstoesse(page), reiter).toEqual([])
  }
  // Ausgeblendete Ansichten gehen über die Adresse auf und stehen dann hinten in der Leiste.
  for (const [wert, name] of [
    ['woche', 'Meine Woche'],
    ['subunternehmer', 'Subunternehmer'],
    ['abwesenheiten', 'Abwesenheiten'],
    ['alle', 'Alle Projekte'],
  ] as const) {
    await page.goto(`/#/projects?reiter=${wert}`)
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true')
    expect(await verstoesse(page), name).toEqual([])
  }
  // Gibt es Projekte (aus dem Verkauf), geht die Akte als ganze Seite auf; Notiz im Verlauf, dann Fahrplan.
  const zeile = page.locator('table tbody tr').first()
  if ((await zeile.getByRole('cell').count()) > 1) {
    await zeile.click()
    await expect(page.getByRole('heading', { name: 'Jetzt zu tun' })).toBeVisible()
    await page.getByLabel('Was ist passiert? Mit wem gesprochen, was vereinbart?').fill(`Gerüst bestellt ${lauf}`)
    await page.getByRole('button', { name: 'Im Verlauf festhalten' }).click()
    await expect(page.getByText(`Gerüst bestellt ${lauf}`)).toBeVisible()
    expect(await verstoesse(page)).toEqual([])
    await waehleReiter(page, 'Fahrplan')
    await expect(page.getByText('Bewilligungen').first()).toBeVisible()
    expect(await verstoesse(page)).toEqual([])
    await page.getByRole('button', { name: /Projekte & Montage/ }).click()
    await expect(page.getByRole('tab', { name: 'Alle Projekte' })).toHaveAttribute('aria-selected', 'true')
  }
})

test('Service-Fall erfassen, Notiz, erledigen', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/aftersales')
  await expect(page.getByRole('heading', { name: 'Aftersales', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Neuer Fall' }).click()
  await testkunde(page)
  await page.getByLabel('Worum geht es?').fill(`Wechselrichter meldet Fehler ${lauf}`)
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: 'Speichern' }).click()

  // Die Fall-Akte füllt die ganze Seite: Nummer und Titel als Überschrift, Arbeitsschritte, Verlauf.
  const kopf = page.getByRole('heading', {
    level: 1,
    name: new RegExp(`S\\d{3,}.*Wechselrichter meldet Fehler ${lauf}`),
  })
  await expect(kopf).toBeVisible()
  await expect(page.getByRole('list', { name: 'Arbeitsschritte' })).toBeVisible()
  await page.getByRole('button', { name: 'Anruf' }).click()
  await page.getByLabel('Eintrag im Verlauf').fill('Fernzugriff geprüft')
  await page.getByRole('button', { name: 'Festhalten' }).click()
  await expect(page.getByText('Fernzugriff geprüft')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: 'Erledigt', exact: true }).click()
  // «Erledigt» will wissen, was gemacht wurde; das steht danach im Verlauf.
  const erledigen = page.getByRole('dialog', { name: /erledigen$/ })
  await erledigen.getByLabel('Was wurde gemacht?').fill('Wechselrichter neu gestartet')
  await erledigen.getByRole('button', { name: 'Erledigt', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Wieder öffnen' })).toBeVisible()
  await expect(page.getByText('Erledigt: Wechselrichter neu gestartet')).toBeVisible()

  await page.getByRole('button', { name: 'Zurück zum Leitstand' }).click()
  // Aftersales wie V234: Liste mit Filtern nach Stand und Kategorie (Entscheid 0067).
  await expect(page.getByRole('group', { name: 'Kategorie' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  // Service-Fälle ohne Reiterleiste wie V234 (Entscheid 0067); Anlagen gehen über die Adresse auf.
  await page.goto('/#/aftersales?reiter=anlagen')
  expect(await verstoesse(page)).toEqual([])
  // Anlage-Akte als ganze Seite (nur wenn die Testdatenbank schon eine Anlage hat, z. B. aus der IBN).
  const zeile = page.getByRole('row').nth(1)
  if (
    await zeile
      .getByRole('cell')
      .first()
      .isVisible()
      .catch(() => false)
  ) {
    await zeile.click()
    await expect(page.getByRole('button', { name: 'Zurück zu den Anlagen' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Komponenten' })).toBeVisible()
    expect(await verstoesse(page)).toEqual([])
    await page.getByRole('button', { name: 'Zurück zu den Anlagen' }).click()
  }
})

test('Wartungsvertrag anlegen und Wartung eintragen', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/contracts')
  await expect(page.getByRole('heading', { name: 'Wartungsverträge', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Neuer Vertrag' }).click()
  await testkunde(page)
  await page.getByLabel('Vertragsbeginn').fill('2026-01-15')
  // Pakete der Website: Premium bei 42 kWp kostet CHF 690.00 exkl. MWST; tiefer = Rabatt.
  await page.getByLabel('Leistung (kWp)').fill('42')
  await page.getByRole('button', { name: /Premium/ }).click()
  const preis = page.getByLabel('Jahrespreis exkl. MWST (CHF)')
  await expect(preis).toHaveValue('690.00')
  await preis.fill('621.00')
  await expect(page.getByRole('dialog').getByText('10 % Rabatt', { exact: true })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: 'Speichern' }).click()

  const akte = page.getByRole('dialog')
  await expect(akte.getByText('Nächste Wartung 15.01.2027')).toBeVisible()
  await expect(akte.getByText(/CHF 621\.00/)).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await akte.getByRole('button', { name: 'Wartung erledigt' }).click()
  const erledigt = page.getByRole('dialog', { name: 'Wartung erledigt' })
  await erledigt.getByLabel('Durchgeführt am').fill('2026-10-01')
  await erledigt.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByRole('dialog').getByText('Nächste Wartung 01.10.2027')).toBeVisible()
  await page.keyboard.press('Escape')

  // Wartung Teil 2: Knopf «Inspektionen» oben (wie V234, Entscheid 0067), «Ohne Vertrag» über die Adresse
  await page.getByRole('button', { name: /^Inspektionen/ }).click()
  await expect(page.getByRole('button', { name: 'Ohne Termin' })).toBeVisible()
  await page.goto('/#/contracts?reiter=ohne')
  await expect(page.getByRole('button', { name: 'Noch nie angeboten' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})
