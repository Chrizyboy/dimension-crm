import { expect, test } from '@playwright/test'
import { anmelden, brauchtDatenbank } from './hilfen'

// Chris, 1.12.2026: «entferne posteingang aus dem crm, das machen wir im outlook». Der Posteingang ist für alle
// ausgeblendet (nicht gelöscht): kein Eintrag in der Seitenleiste, keine Karte auf «Mein Tag», die Adresse zeigt
// «kein Zugriff». Oben in der Leiste steht dafür die Zeiterfassung zwischen Glocke und Kurzzeichen.

brauchtDatenbank()

test('Posteingang ausgeblendet, Zeiterfassung oben in der Leiste', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/today')
  const leiste = page.getByRole('navigation').first()
  await expect(leiste.getByRole('link', { name: 'Mein Tag' })).toBeVisible()
  await expect(leiste.getByRole('link', { name: 'Posteingang' })).toHaveCount(0)

  await page.goto('/#/inbox')
  await expect(page.getByText('Dieser Bereich ist für dich nicht freigegeben')).toBeVisible()

  await page.getByTestId('zeit-knopf').click()
  await expect(page.getByRole('link', { name: 'Zur Zeiterfassung' })).toBeVisible()
})
