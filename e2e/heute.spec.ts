import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { ANON, API, anmelden, brauchtDatenbank } from './hilfen'

// Phase 14: «Mein Tag» und Kennzahlen. Die Startseite ist «Mein Tag» mit eigener Aufgabe (anlegen, abhaken,
// «Von mir vergeben»), die Übersicht per Mail zeigt den Text vor dem Senden; Kennzahlen mit sieben Reitern, Klick auf eine
// Zahl zeigt die Einträge. Alles ohne Verstösse (WCAG 2.1 AA). Die Zahlen selbst prüft
// supabase/tests/mein_tag_kennzahlen.test.sql.

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

const lauf = Date.now().toString().slice(-6)

/** WCAG 2.1 AA; Meldungen ausgenommen. */
async function verstoesse(page: Page): Promise<string[]> {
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

test('Mein Tag: Aufgabe anlegen, vergeben sehen, abhaken; Mail-Vorschau', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  await expect(page).toHaveURL(/#\/today$/)
  await expect(page.getByRole('heading', { name: /^Guten (Morgen|Tag|Abend)/, level: 1 })).toBeVisible()
  // Leere Karten bleiben weg (27.11.2026): ohne Termine keine Termin-Karte.
  expect(await verstoesse(page)).toEqual([])

  // Eine Aufgabe für mich …
  await page.getByRole('button', { name: 'Aufgabe', exact: true }).click()
  await page.getByLabel('Was ist zu tun?').fill(`Heute-Test ${lauf}`)
  // Überfällig steht zuoberst; die Karte zeigt nur die ersten acht, auf einer benutzten Datenbank sind es mehr.
  await page.getByRole('dialog').getByLabel('Fällig').fill('2026-01-01')
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click()
  const aufgaben = page.getByTestId('tag-aufgaben')
  await expect(aufgaben.getByText(`Heute-Test ${lauf}`)).toBeVisible()

  // … und eine für jemand anderen erscheint unter «Von mir vergeben».
  await page.getByRole('button', { name: 'Aufgabe', exact: true }).click()
  await page.getByLabel('Was ist zu tun?').fill(`Delegiert ${lauf}`)
  await page.getByRole('dialog').getByLabel('Für wen').click()
  await page.getByRole('option', { name: 'Vera Verkauf' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click()
  await aufgaben.getByRole('button', { name: /Von mir vergeben/ }).click()
  await expect(aufgaben.getByText(`Delegiert ${lauf}`)).toBeVisible()

  // Abhaken
  await aufgaben.getByRole('button', { name: /Für mich/ }).click()
  await aufgaben.getByRole('checkbox', { name: `«Heute-Test ${lauf}» erledigt` }).click()
  await expect(aufgaben.getByText(`Heute-Test ${lauf}`)).toBeHidden()

  // Verschieben (Ausbau 2.11.2026): eigene Aufgabe auf ein Datum in drei Wochen, sie verschwindet aus «Mein Tag».
  await page.getByRole('button', { name: 'Aufgabe', exact: true }).click()
  await page.getByLabel('Was ist zu tun?').fill(`Später ${lauf}`)
  await page.getByRole('dialog').getByLabel('Fällig').fill('2026-01-02')
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click()
  await expect(aufgaben.getByText(`Später ${lauf}`)).toBeVisible()
  await aufgaben.getByRole('button', { name: `«Später ${lauf}» verschieben` }).click()
  await page.getByRole('menuitem', { name: 'Auf ein Datum …' }).click()
  const spaeter = new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10)
  await page.getByRole('dialog').getByLabel('Wieder zeigen am').fill(spaeter)
  await page.getByRole('dialog').getByRole('button', { name: 'Verschieben' }).click()
  await expect(aufgaben.getByText(`Später ${lauf}`)).toBeHidden()

  // Team heute und Wochenziele (Administration darf Ziele festlegen).
  // Am Wochenende zeigt `team_heute` nur Eingeplante, die Karte bleibt dann ohne Einsatz leer und weg.
  const wochentag = new Date().toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Europe/Zurich' })
  if (!['Sat', 'Sun'].includes(wochentag)) await expect(page.getByTestId('tag-team')).toBeVisible()
  await page.getByTestId('tag-ziele').getByRole('button', { name: 'Ziele festlegen' }).click()
  await expect(page.getByRole('dialog', { name: 'Ziele festlegen' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await page.keyboard.press('Escape')

  // «Per E-Mail senden» (wie V234): Text sichtbar, nichts wird ohne Klick gesendet.
  await page.getByRole('button', { name: 'Per E-Mail senden' }).click()
  const dialog = page.getByRole('dialog', { name: 'Übersicht per Mail an mich' })
  await expect(dialog.getByRole('textbox', { name: 'Übersicht per Mail an mich' })).toHaveValue(/Mein Tag – /)
  expect(await verstoesse(page)).toEqual([])
  await page.keyboard.press('Escape')
})

/** RPC mit dem Login der Seite (wie in offerten.spec.ts). */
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

test('Kennzahlen: Überblick, Klick auf eine Zahl, alle Reiter, Ziele', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  // Eine eigene angenommene Offerte mit Betrag: seit 1.1.2027 nimmt «Werkvertrag vorbereiten» die Offerte erst mit
  // der Unterschrift an, andere Tests hinterlassen darum keine mehr (erfundene Daten).
  await page.goto('/#/today')
  const kz = Date.now().toString().slice(-6)
  const lead = (await rpc(page, 'lead_anlegen', {
    p: { kontakt: { vorname: 'Kurt', nachname: `Kennzahl${kz}` }, objekt: { plz: '5630', ort: 'Muri AG' } },
  })) as string
  await rpc(page, 'setze_stand', { p_geschaeft: lead, p_ziel: 'offerte', p_angaben: { notiz: 'E2E Kennzahlen' } })
  const offerte = (await rpc(page, 'offerte_status_setzen', {
    p_verkaufschance: lead,
    p_status: 'bearbeitung',
  })) as string
  await rpc(page, 'auftrag_erstellen', {
    p_offerte: offerte,
    p: { vertragswert_rappen: 2_000_000, unterzeichnet_am: new Date().toISOString().slice(0, 10) },
  })
  // Start wie im alten CRM: Person, Muri/Bulle, Zeitraum und die Tabellen «Muri · Bulle» und «Pro Person».
  await page.goto('/#/dashboard')
  await expect(page.getByTestId('kz-start')).toBeVisible()
  await expect(page.getByTestId('kz-start-filter')).toBeVisible()
  await expect(page.getByTestId('kz-person')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  // Dashboard ohne Reiterleiste wie V234 (Entscheid 0067); die Ansichten gehen über die Adresse auf.
  await page.goto('/#/dashboard?zeitraum=alle&reiter=ueberblick')
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  await expect(page.getByTestId('kz-ueberblick')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/dashboard?zeitraum=alle&reiter=verkauf')
  await expect(page).toHaveURL(/reiter=verkauf/)
  await page
    .getByTestId('kz-kacheln')
    .getByRole('button', { name: /Angenommen/ })
    .click()
  // «Angenommen» hat in den Testdaten immer Einträge mit Betrag (gesendete Offerten nicht).
  const detail = page.getByRole('dialog', { name: 'Angenommen' })
  await expect(detail).toBeVisible()
  await expect(detail.getByText('Total')).toBeVisible()
  await expect(detail.getByRole('button', { name: 'Als CSV' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('kz-trichter')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/dashboard?zeitraum=alle&reiter=pipeline')
  await expect(page.getByTestId('kz-pipeline-kacheln')).toBeVisible()
  await expect(page.getByTestId('kz-pipeline')).toBeVisible()

  await page.goto('/#/dashboard?zeitraum=alle&reiter=abwicklung')
  await expect(page.getByTestId('kz-abwicklung')).toBeVisible()
  await expect(page.getByTestId('kz-auftragsbestand')).toBeVisible()
  await expect(page.getByTestId('kz-auslastung')).toBeVisible()
  await expect(page.getByTestId('kz-marge')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  const tabelle = page.getByTestId('kz-abwicklung-tabelle')
  await expect(tabelle.getByText('Ø Service-Fall bis erledigt')).toBeVisible()
  await expect(tabelle.getByText('≤ 90 Tage')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await page.goto('/#/dashboard?zeitraum=alle&reiter=finanzen')
  await expect(page.getByTestId('kz-finanzen')).toBeVisible()
  await page.goto('/#/dashboard?zeitraum=alle&reiter=service')
  await expect(page.getByTestId('kz-service')).toBeVisible()
  await page.goto('/#/dashboard?zeitraum=alle&reiter=alle')
  await expect(page.getByTestId('kz-standort')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  // Ziele: Dialog öffnen, nichts speichern.
  await page.getByTestId('kz-ziele').click()
  await expect(page.getByRole('dialog', { name: /Ziele \d{4}/ })).toBeVisible()
  await page.keyboard.press('Escape')
})
