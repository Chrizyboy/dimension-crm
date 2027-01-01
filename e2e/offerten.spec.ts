import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { ANON, API, anmelden, brauchtDatenbank } from './hilfen'

// Phase 7: Offerten, Werkverträge und Preise ohne Verstösse; eine Kalkulation mit Leistung und Varianten rechnen
// und speichern; Preisliste eines Lieferanten einlesen und übernehmen; Verkauf ohne Recht «Preise» sieht nur die Kundenansicht (keine Einkaufspreise).
// Werkvertrag nach Vorlage Muri: Zahlung 70/30 per Klick, Vertrag und Anzahlungsrechnung in einer Mail.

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

test('Offerten und Werkverträge ohne Verstösse', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/quotes')
  await expect(page.getByRole('heading', { name: 'Offerten', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.goto('/#/quotes?ansicht=nachfassen')
  await expect(page.getByRole('heading', { name: 'Offerten', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.goto('/#/workcontracts')
  await expect(page.getByRole('heading', { name: 'Werkverträge', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})

test('Kalkulation mit Leistung und Varianten rechnen und speichern', async ({ page }) => {
  // Der Katalog mit der ganzen Preisliste macht die Prüfung auf Barrierefreiheit langsamer.
  test.setTimeout(60_000)
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/pricing')
  await expect(page.getByRole('heading', { name: 'Preise', level: 1 })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/pricing?ansicht=kalkulation')
  await page.getByLabel('Bezeichnung').fill(`Testkalkulation ${lauf}`)
  await page.getByRole('combobox', { name: /Leistung dazu/ }).click()
  await page.getByRole('option', { name: 'Montage PV', exact: true }).click()
  const menge = page.getByLabel('Menge Montage PV')
  await menge.fill('10')
  await menge.press('Enter')
  const total = page.locator('dt', { hasText: 'Total exkl. MWST' }).locator('xpath=following-sibling::dd[1]')
  await expect(total).toHaveText(/980\.00/)
  await page.getByRole('button', { name: 'Varianten vergleichen' }).click()
  await page.getByRole('button', { name: /Variante PV \+ Speicher wählen/ }).click()
  await expect(page.getByRole('button', { name: /Variante PV \+ Speicher wählen/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await verstoesse(page)).toEqual([])

  await page.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.getByText('Kalkulation gespeichert').first()).toBeVisible()
  await expect(page.getByText(`Testkalkulation ${lauf}`).first()).toBeVisible()
})

test('Preisliste eines Lieferanten einlesen, vergleichen und übernehmen', async ({ page }) => {
  test.setTimeout(60_000)
  await anmelden(page, 'admin@test.local')
  const lieferant = `E2E Lieferant ${lauf}`
  const nummer = `E2E-${lauf}`

  /** CSV wie von Krannich/Tritec: Kopfzeile, eine Zeile mit Nummer, Name und Nettopreis. */
  async function einlesen(preis: string, ersteMal: boolean) {
    await page.goto('/#/pricing?ansicht=aenderungen')
    await page.getByRole('button', { name: 'Preisliste einlesen' }).first().click()
    const d = page.getByRole('dialog', { name: 'Preisliste einlesen' })
    await d.getByRole('combobox', { name: /Woher kommt die Liste/ }).click()
    await page.getByRole('option', { name: ersteMal ? 'Neuer Lieferant …' : lieferant }).click()
    if (ersteMal) await d.getByLabel('Name des Lieferanten').fill(lieferant)
    await d.locator('input[type=file]').setInputFiles({
      name: 'preisliste.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(`Art.-Nr.;Bezeichnung;Nettopreis\n${nummer};E2E Modul ${lauf} 450 W;${preis}\n`),
    })
    await expect(d.getByText(new RegExp(`Erste Zeile: ${nummer}`))).toBeVisible()
    expect(await verstoesse(page)).toEqual([])
    await d.getByRole('button', { name: '1 Zeile vergleichen' }).click()
    await expect(page).toHaveURL(/ansicht=aenderungen/)
  }

  await einlesen('120.50', true)
  await page.getByRole('combobox', { name: new RegExp(`Kategorie für E2E Modul ${lauf}`) }).click()
  await page.getByRole('option').first().click()
  expect(await verstoesse(page)).toEqual([])
  await page.getByRole('button', { name: '1 übernehmen' }).click()
  await expect(page.getByText(/1 Artikel neu/).first()).toBeVisible()

  await einlesen('130.00', false)
  await expect(page.getByText('+7.9 %')).toBeVisible()
  await page.getByRole('button', { name: '1 übernehmen' }).click()
  await expect(page.getByText(/1 Preise geändert/).first()).toBeVisible()
})

test('Leistungen & Regeln ohne Verstösse', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/pricing?ansicht=regeln')
  await expect(page.getByRole('heading', { name: 'Leistungen & Pauschalen' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Wer gibt frei?' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})

test('Verkauf sieht nur die Kundenansicht der Preise', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/pricing?ansicht=kalkulation')
  await expect(page.getByRole('heading', { name: 'Preise', level: 1 })).toBeVisible()
  const ansichten = page.getByRole('navigation', { name: 'Ansichten der Preise' })
  await expect(ansichten.getByRole('button', { name: 'Kalkulation' })).toHaveCount(0)
  await expect(ansichten.getByRole('button', { name: 'Preisliste' })).toHaveCount(0)
  await expect(page.getByText(/^EK /)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Richtpreis fürs erste Gespräch' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
})

/** Ruft eine Datenbank-Funktion mit dem Zugang der angemeldeten Person auf (wie die App). */
async function rpc(page: Page, name: string, eingabe: object): Promise<unknown> {
  const token = await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('sb-') && x.endsWith('-auth-token'))
    return k ? (JSON.parse(localStorage.getItem(k) ?? '{}') as { access_token?: string }).access_token : undefined
  })
  const res = await fetch(`${API}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${token ?? ''}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(eingabe),
  })
  expect(res.ok, await res.clone().text()).toBe(true)
  return res.json()
}

test('Werkvertrag 70/30 vorbereiten und ohne Anzahlungsrechnung in den Ausgangskorb legen', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  // Eigene Unterschrift in Mein Konto zeichnen
  await page.goto('/#/konto')
  await page.getByRole('button', { name: 'Zeichnen' }).click()
  const pad = page.getByLabel('Fläche zum Unterschreiben')
  const box = await pad.boundingBox()
  if (!box) throw new Error('Keine Zeichenfläche')
  await page.mouse.move(box.x + 30, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + 15, { steps: 5 })
  await page.mouse.move(box.x + 220, box.y + box.height - 15, { steps: 5 })
  await page.mouse.up()
  await page.getByRole('button', { name: 'Übernehmen' }).click()
  await expect(page.getByRole('img', { name: 'Deine Unterschrift' })).toBeVisible()

  await page.goto('/#/workcontracts')
  await expect(page.getByRole('heading', { name: 'Werkverträge', level: 1 })).toBeVisible()
  // Offerte wie im Verkauf: Lead, zur Offerte, in Bearbeitung (erfundene Daten)
  const lead = (await rpc(page, 'lead_anlegen', {
    p: {
      kontakt: { vorname: 'Erna', nachname: `Werkvertrag${lauf}`, email: `wv${lauf}@test.local` },
      objekt: { strasse: 'Testweg 1', plz: '5630', ort: 'Muri AG' },
    },
  })) as string
  await rpc(page, 'setze_stand', {
    p_geschaeft: lead,
    p_ziel: 'offerte',
    p_angaben: { richtofferte: true, notiz: 'E2E Werkvertrag' },
  })
  const offerte = (await rpc(page, 'offerte_status_setzen', {
    p_verkaufschance: lead,
    p_status: 'bearbeitung',
  })) as string

  // «Neuer Werkvertrag» oben in der Liste: Offerte suchen und wählen, dann das Formular
  await page.goto('/#/workcontracts')
  await page.getByRole('button', { name: 'Neuer Werkvertrag' }).click()
  const wahl = page.getByRole('dialog', { name: 'Neuer Werkvertrag' })
  await wahl.getByLabel('Offerte suchen').fill(`Werkvertrag${lauf}`)
  expect(await verstoesse(page)).toEqual([])
  await wahl.getByRole('button', { name: new RegExp(`Werkvertrag${lauf}`) }).click()
  await expect(page).toHaveURL(new RegExp(`auftrag=${offerte}`))
  const d = page.getByRole('dialog', { name: 'Auftrag erstellen' })
  await d.getByLabel('Vertragswert inkl. MWST').fill("10'000.01")
  await d.getByRole('button', { name: '70 / 30', exact: true }).click()
  await expect(d.getByText("7'000.00")).toBeVisible()
  await expect(d.getByText("3'000.01")).toBeVisible()
  // Eigene Raten starten mit der gewählten Vorlage; die Summe muss 100 % sein
  await d.getByRole('button', { name: 'Eigene Raten', exact: true }).click()
  await expect(d.getByLabel('Bezeichnung Rate 1')).toHaveValue(/^70 % Material/)
  await d.getByLabel('Prozent Rate 2').fill('20')
  await expect(d.getByText('Zusammen 90 %', { exact: false })).toBeVisible()
  await d.getByLabel('Prozent Rate 2').fill('30')
  await expect(d.getByText("7'000.00")).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await d.getByRole('button', { name: '70 / 30', exact: true }).click()
  await d.getByLabel('Montagetermin').fill('Woche vom 9. November')
  await d.getByRole('button', { name: 'Eigenverbrauch erhöhen' }).click()
  expect(await verstoesse(page)).toEqual([])
  // Standard: nur vorbereiten, Projekt und Raten kommen mit der Unterschrift (Chris 1.1.2027)
  await expect(d.getByRole('button', { name: 'Werkvertrag vorbereiten' })).toBeVisible()
  await expect(d.getByText(/entstehen, sobald der Kunde unterschrieben hat/)).toBeVisible()
  await d.getByRole('checkbox', { name: /schon unterschrieben/ }).check()
  await expect(d.getByLabel('Unterzeichnet am')).toBeVisible()
  await d.getByRole('checkbox', { name: /schon unterschrieben/ }).uncheck()
  expect(await verstoesse(page)).toEqual([])
  await d.getByRole('button', { name: 'Werkvertrag vorbereiten' }).click()

  const akte = page.getByRole('dialog', { name: /^Werkvertrag \d+/ })
  await expect(akte.getByText('Woche vom 9. November')).toBeVisible()
  await expect(akte.getByText(/Eigenverbrauch erhöhen/)).toBeVisible()
  await expect(akte.getByRole('list', { name: 'Stand des Auftrags' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await akte.getByRole('button', { name: 'An Kunden senden' }).click()
  const senden = page.getByRole('dialog', { name: 'Werkvertrag an Kunden senden' })
  // Vor der Unterschrift gibt es noch keine Raten, die Anzahlungsrechnung folgt danach
  await expect(senden.getByRole('checkbox', { name: /Anzahlungsrechnung/ })).not.toBeChecked()
  await expect(senden.getByText(/folgt, sobald der Kunde unterschrieben hat/)).toBeVisible()
  await expect(senden.getByRole('checkbox', { name: /Mit meiner Unterschrift/ })).toBeChecked()
  // Ohne die Prüfung vor dem Versand geht es nicht weiter
  await expect(senden.getByRole('button', { name: 'Mail vorbereiten' })).toBeDisabled()
  for (const punkt of [/Positionen/, /Kundenziele/, /Montagetermin/, /Sprache/])
    await senden.getByRole('checkbox', { name: punkt }).check()
  await senden.getByRole('button', { name: 'Mail vorbereiten' }).click()
  const mail = page.getByRole('dialog', { name: /Werkvertrag .* per Mail/ })
  await expect(mail.getByText(/^Werkvertrag-\d+\.pdf$/)).toBeVisible()
  await expect(mail.getByText(/^R\d{4}-\d+\.pdf$/)).toHaveCount(0)
  await expect(mail.getByLabel('Betreff')).not.toHaveValue(/Anzahlungsrechnung/)
  await mail.getByRole('button', { name: 'In den Ausgangskorb' }).click()
  await expect(page.getByText('Im Ausgangskorb abgelegt').first()).toBeVisible()
  await expect(akte.getByText(/^Nr\. R\d{4}-\d+$/)).toHaveCount(0)
})
