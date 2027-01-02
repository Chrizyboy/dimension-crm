import { test } from '@playwright/test'
import { anmelden } from './hilfen'
test('anmelden', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.context().storageState({ path: '/tmp/p6/anna.json' })
})
