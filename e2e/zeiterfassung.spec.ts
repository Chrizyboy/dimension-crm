import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank, waehleReiter } from './hilfen'

// Zeiterfassung (Entscheid 0059): Mitarbeiterin stempelt Büro-Zeit und beantragt Ferien, die Zeit-Leitung
// (lokal die Test-Administration) sieht den Antrag, bewilligt ihn und sieht das Team. Ohne Verstösse (WCAG 2.1 AA).
// Rechte, Feiertage, Saldo und Ferienkonto prüft supabase/tests/zeiterfassung.test.sql.

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

/** Ein Tag im Dezember dieses Jahres (die Liste zeigt das laufende Jahr); der Test räumt ihn am Ende weg. */
const tag = `${new Date().getFullYear().toString()}-12-${String(1 + (Date.now() % 20)).padStart(2, '0')}`

async function verstoesse(page: Page): Promise<string[]> {
  await page.evaluate(
    'Promise.all(document.getAnimations().filter((a) => !(a.timeline && "source" in a.timeline)).map((a) => a.finished.catch(() => null)))',
  )
  const ergebnis = await new AxeBuilder({ page })
    .exclude('[data-sonner-toaster]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return ergebnis.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
}

test('Mitarbeiterin stempelt und beantragt Ferien', async ({ page }) => {
  test.slow()
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/time')
  await expect(page.getByRole('heading', { name: 'Zeiterfassung', level: 1 })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Team' })).toHaveCount(0)

  // Kommen, Pause, Weiter arbeiten, Gehen.
  const uhr = page
    .getByRole('heading', { name: 'Stempeluhr' })
    .locator('xpath=ancestor::div[contains(@class,"rounded")][1]')
  await expect(uhr).toBeVisible()
  const gehen = page.getByRole('button', { name: 'Gehen' })
  if (await gehen.isVisible()) await gehen.click()
  await page.getByRole('button', { name: 'Kommen' }).click()
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Weiter arbeiten' })).toBeVisible()
  await page.getByRole('button', { name: 'Weiter arbeiten' }).click()
  await expect(page.getByText(/^Pause \d\d:\d\d–\d\d:\d\d/)).toBeVisible()
  await gehen.click()
  await expect(page.getByRole('button', { name: 'Kommen' })).toBeVisible()
  // Plan: alle sehen die Team-Woche, Verkauf ohne Recht «planung» teilt nicht ein.
  await page.getByRole('tab', { name: 'Plan' }).click()
  await expect(page.getByRole('columnheader', { name: 'Person' })).toBeVisible()
  await expect(page.getByText('Klick auf ein Feld = einteilen')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Meine Zeit' }).click()
  expect(await verstoesse(page)).toEqual([])

  // Ferien beantragen.
  await page.getByRole('button', { name: 'Abwesenheit beantragen' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Von').fill(tag)
  await dialog.getByLabel('Bemerkung').fill('Browser-Test')
  await expect(dialog.getByText('wird von der Zeit-Leitung bewilligt')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await dialog.getByRole('button', { name: 'Antrag senden' }).click()
  await expect(dialog).toBeHidden()
  await waehleReiter(page, /Abwesenheiten/)
  await expect(page.getByRole('listitem').filter({ hasText: 'Browser-Test' }).getByText('beantragt')).toBeVisible()
})

test('Zeit-Leitung bewilligt und sieht das Team', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/time?reiter=abwesenheiten')
  const antrag = page
    .getByRole('listitem')
    .filter({ hasText: 'Browser-Test' })
    .filter({ has: page.getByRole('button', { name: 'Bewilligen' }) })
  await expect(antrag).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await antrag.getByRole('button', { name: 'Bewilligen' }).click()
  await expect(antrag).toBeHidden()

  // Aufräumen: bewilligte Test-Ferien zurückziehen (Papierkorb), damit der nächste Lauf frei ist.
  const bewilligt = page.getByRole('listitem').filter({ hasText: 'Browser-Test' }).filter({ hasText: 'bewilligt' })
  await bewilligt.getByRole('button', { name: 'Zurückziehen' }).click()
  await expect(bewilligt).toBeHidden()

  await waehleReiter(page, 'Team')
  await expect(page.getByRole('table', { name: 'Team' }).getByText('Vera Verkauf')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})

test('Kalender zeigt Feiertage im nächsten Jahr', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/time?reiter=abwesenheiten')
  const naechster = page.getByRole('button', { name: 'Nächster Monat' })
  const januar = `Januar ${String(new Date().getFullYear() + 1)}`
  for (let i = 0; i < 13 && !(await page.getByText(januar, { exact: true }).isVisible()); i++) await naechster.click()
  await expect(page.getByText(januar, { exact: true })).toBeVisible()
  const liste = page.getByRole('heading', { name: 'Feiertage im Monat' }).locator('..')
  await expect(liste.getByText('Neujahr')).toBeVisible()
  await expect(page.locator('td span[title="Neujahr"]').first()).toHaveText('FT')
  if (process.env.VORSCHAU) {
    await page.screenshot({ path: `${process.env.VORSCHAU}/7-kalender-januar.png`, fullPage: true })
    await page.getByRole('button', { name: 'Vorheriger Monat' }).click()
    await page.screenshot({ path: `${process.env.VORSCHAU}/8-kalender-dezember.png`, fullPage: true })
  }
  expect(await verstoesse(page)).toEqual([])
})
