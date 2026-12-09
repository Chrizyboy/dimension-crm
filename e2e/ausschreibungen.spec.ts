import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank } from './hilfen'

// Phase 8b: Ausschreibungs-Monitor. Ein Baugesuch von Hand erfassen, den Architekten als Kontakt
// eintragen, Notiz in der Akte, den Entwurf bewilligen und in «Senden» wiederfinden; dazu Sperrliste, Quellen,
// Fristen, Nachweise und Auswertung (mit Trichter)
// ohne Verstösse. Die Quellen selbst (simap, Amtsblatt) prüft `npm run ausschreibungen:pruefen`.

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

test('Baugesuch erfassen, Kontakt eintragen, Entwurf bewilligen', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/tenders')
  await expect(page.getByRole('heading', { name: 'Ausschreibungen', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.getByRole('button', { name: 'Von Hand erfassen' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Link zur Publikation').fill(`https://amtsblatt.test/bp-${lauf}`)
  await dialog.getByLabel('Titel').fill(`Neubau Mehrfamilienhaus mit Photovoltaik ${lauf}`)
  await dialog.getByLabel('Gemeinde').fill('Lenzburg')
  await dialog.getByLabel('PLZ').fill('5600')
  // Ohne Bauherrschaft und Parzelle: sonst erkennt der Monitor das Gesuch aus dem letzten Lauf als doppelt.
  expect(await verstoesse(page)).toEqual([])
  await dialog.getByRole('button', { name: 'Erfassen' }).click()

  // Die Akte geht als ganze Seite auf: Akquise, Kontakt fehlt.
  const akte = page.getByRole('article')
  await expect(akte.getByText(`Neubau Mehrfamilienhaus mit Photovoltaik ${lauf}`).first()).toBeVisible()
  await expect(akte.getByText('Kontakt fehlt').first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await akte.getByRole('button', { name: 'Kontakt hinzufügen' }).click()
  const kontakt = page.getByRole('dialog', { name: 'Kontakt hinzufügen' })
  await kontakt.getByLabel('Name').fill('Beispiel Architekten GmbH')
  await kontakt.getByLabel('E-Mail').fill(`architekt${lauf}@beispiel.test`)
  await kontakt.getByLabel('Quelle (Link oder Fundort)').fill(`https://amtsblatt.test/bp-${lauf}`)
  await kontakt.getByRole('button', { name: 'Speichern' }).click()
  await expect(kontakt).toBeHidden()
  await expect(akte.getByText('Entwurf').first()).toBeVisible()
  await akte.getByLabel('Notiz').fill('Architekt am Telefon: Interesse an PV-Offerte')
  await akte.getByRole('button', { name: 'Notiz speichern' }).click()
  await expect(akte.getByText('Architekt am Telefon').first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await akte.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByRole('heading', { name: /Ausschreibungen/, level: 1 })).toBeVisible()
  // Liste wie V234: das neue Dossier steht unter «Offen» (Entscheid 0067).
  await expect(
    page.getByRole('button', { name: new RegExp(`Mehrfamilienhaus mit Photovoltaik ${lauf}`) }),
  ).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  // Bewilligen und Senden sind seit Entscheid 0067 ohne Reiter in der Leiste, gehen aber über die Adresse auf.
  await page.goto('/#/tenders?reiter=bewilligen')
  await page.getByRole('checkbox', { name: new RegExp(lauf) }).check()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: /^Bewilligen/ }).click()

  await page.goto('/#/tenders?reiter=senden')
  await expect(page.getByText(new RegExp(`AS-\\d{4}-\\d{4}.*${lauf}|${lauf}`)).first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})

test('Sperrliste, Quellen, Fristen, Nachweise und Auswertung ohne Verstösse', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/tenders?reiter=quellen')
  await expect(page.getByText('Quellen-Kontrolle')).toBeVisible()
  await page.getByLabel('Adresse, Domain oder Name').fill(`gesperrt${lauf}@beispiel.test`)
  await page.getByLabel('Grund').fill('Keine Werbung')
  await page.getByRole('button', { name: 'Sperren' }).click()
  await expect(page.getByText(`gesperrt${lauf}@beispiel.test`)).toBeVisible()
  await expect(page.getByText('Regeln', { exact: true })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/tenders?reiter=fristen')
  await expect(page.getByText(/KW \d+|Keine offenen Fristen/).first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/tenders?reiter=nachweise')
  await expect(page.getByText('Nachweise der Firmen')).toBeVisible()
  await expect(page.getByText('Referenzen für Eingaben')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: 'Nachweis ablegen' }).first().click()
  await expect(page.getByRole('dialog', { name: 'Nachweis ablegen' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.keyboard.press('Escape')

  await page.goto('/#/tenders?reiter=auswertung')
  await expect(page.getByText('Mitbewerber', { exact: true })).toBeVisible()
  await expect(page.getByText('Gefunden').first()).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/')
  // Die Karten der Bereiche laden erst, wenn man hinscrollt (gleiches Raster wie die eigenen Karten, V234).
  await expect(page.getByTestId('mein-tag')).toBeVisible()
  await page.getByTestId('tag-bereiche').scrollIntoViewIfNeeded()
  await expect(page.getByText('Ausschreibungen heute')).toBeVisible()
})
