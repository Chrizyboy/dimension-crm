import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { anmelden, brauchtDatenbank, waehleReiter } from './hilfen'

// Phase 11: Marketing. Alle Reiter ohne Verstösse; einen eigenen Testkontakt mit Einwilligung per Serien-Mail
// anschreiben (Mail landet freigegeben im Ausgangskorb), über den Abmelde-Link abmelden und wieder anmelden;
// einen Post und einen Newsletter als Entwurf anlegen, prüfen und in den Papierkorb legen. Veröffentlichen und
// Senden an echte Dienste prüft `npm run marketing:pruefen` gegen Ersatz-Server.

test.describe.configure({ mode: 'serial' })
brauchtDatenbank()

const lauf = Date.now().toString().slice(-6)
const nachname = `Werbetest${lauf}`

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

test('Marketing: alle Reiter ohne Verstösse', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/marketing')
  await expect(page.getByRole('heading', { name: 'Marketing', level: 1 })).toBeVisible()
  // Reiter wie V234 (Entscheid 0067): Kunden anschreiben · Social Media · Newsletter.
  await expect(page.getByRole('tab', { name: 'Kunden anschreiben' })).toHaveAttribute('aria-selected', 'true')
  expect(await verstoesse(page)).toEqual([])
  for (const reiter of ['Social Media', 'Newsletter', 'Kunden anschreiben']) {
    await waehleReiter(page, reiter)
    await expect(page.getByRole('tab', { name: reiter })).toHaveAttribute('aria-selected', 'true')
    expect(await verstoesse(page), reiter).toEqual([])
  }
  // Ausgeblendete Ansichten gehen weiter über die Adresse auf.
  await page.goto('/#/marketing?ansicht=uebersicht')
  await expect(page.getByRole('heading', { name: 'Heute zu tun' })).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  for (const ansicht of ['kalender', 'kampagnen', 'messen', 'empfehlungen', 'mediathek', 'vorlagen']) {
    await page.goto(`/#/marketing?ansicht=${ansicht}`)
    await expect(page.getByRole('tab', { selected: true })).toHaveCount(1)
    expect(await verstoesse(page), ansicht).toEqual([])
  }

  // Vorschlag «Nachrüstung» aus der Glocke: Hinweis mit fertigem Mail-Entwurf (Modul-Prüfung 34B)
  await page.goto('/#/marketing?ansicht=anschreiben&anlage=ohne_batterie')
  await expect(page.getByTestId('nachruest-vorschlag')).toContainText('Ohne Batterie')
  expect(await verstoesse(page)).toEqual([])
})

test('Kunden anschreiben: Einwilligung, Serien-Mail, abmelden und wieder anmelden', async ({ page }) => {
  test.slow()
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/customers')
  await expect(page.getByRole('heading', { name: 'Kunden', level: 1 })).toBeVisible()
  await page.keyboard.press('n')
  const neu = page.getByRole('dialog', { name: 'Neuer Kontakt' })
  await neu.getByLabel('Vorname').fill('Wera')
  await neu.getByLabel('Nachname').fill(nachname)
  await neu.getByLabel('E-Mail', { exact: true }).fill(`werbetest-${lauf}@example.ch`)
  await neu.getByLabel('Ort').fill('Bulle')
  // «Speichern» wartet auf die Dubletten-Suche
  await expect(neu.getByRole('button', { name: 'Speichern' })).toBeEnabled({ timeout: 15_000 })
  await neu.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByText('Kontakt angelegt')).toBeVisible()

  await page.goto('/#/marketing?ansicht=anschreiben')
  await page.getByPlaceholder('Name, Ort, Mail, Kundennummer').fill(nachname)
  const zeile = page.getByRole('row').filter({ hasText: nachname })
  await expect(zeile).toHaveCount(1)
  await expect(zeile.getByText('Ohne Geschäft')).toBeVisible()

  // Einwilligung festhalten (für den Newsletter ohne Auftrag)
  await zeile.getByRole('button', { name: `Aktionen für Wera ${nachname}` }).click()
  await page.getByRole('menuitem', { name: 'Einwilligung erfassen' }).click()
  const ew = page.getByRole('dialog', { name: `Einwilligung von Wera ${nachname}` })
  await ew.getByLabel(/Nachweis/).fill('Formular Messe (Test)')
  await ew.getByRole('button', { name: 'Speichern' }).click()
  await expect(ew).toBeHidden()

  // Serien-Mail: Vorschau mit Abmelde-Link, Senden legt sie freigegeben in den Ausgangskorb
  await zeile.getByRole('checkbox').check()
  await expect(page.getByText(/^1 ausgewählt von/)).toBeVisible()
  await page.getByRole('button', { name: 'Serien-E-Mail' }).click()
  const serie = page.getByRole('dialog', { name: 'Serien-E-Mail' })
  await expect(serie.getByText(/1 Empfänger/)).toBeVisible()
  await serie.getByLabel('Betreff').fill(`Neuigkeiten ${lauf}`)
  const vorschau = (await serie.getByText(/abmelden\?s=/).textContent()) ?? ''
  const link = /https?:\/\/\S+abmelden\?s=[0-9a-f-]{36}/.exec(vorschau)?.[0] ?? ''
  expect(link).not.toBe('')
  expect(await verstoesse(page)).toEqual([])
  await serie.getByRole('button', { name: '1 Mail senden' }).click()
  await expect(page.getByText('1 Mails im Ausgangskorb')).toBeVisible()
  await expect(serie).toBeHidden()
  await expect(page.getByText(`Serien-E-Mail · Neuigkeiten ${lauf}`)).toBeVisible()

  // Abmelde-Link (Edge Function «abmelden»); ohne laufende Functions nur die Sperre von Hand prüfen
  const antwort = await fetch(link).catch(() => null)
  if (antwort?.ok) {
    expect(await antwort.text()).toMatch(/abgemeldet|désinscrit/i)
  } else {
    await zeile.getByRole('button', { name: `Aktionen für Wera ${nachname}` }).click()
    await page.getByRole('menuitem', { name: 'Keine Werbung mehr' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sperren' }).click()
  }
  await page.reload()
  await page.getByPlaceholder('Name, Ort, Mail, Kundennummer').fill(nachname)
  await expect(zeile).toHaveCount(0)
  await page.getByRole('button', { name: /^Filter( \d+)?$/ }).click()
  await page.getByRole('switch', { name: 'Abgemeldete zeigen' }).click()
  await expect(zeile.getByText('Abgemeldet')).toBeVisible()
  await expect(zeile.getByRole('checkbox')).toBeDisabled()

  await zeile.getByRole('button', { name: `Aktionen für Wera ${nachname}` }).click()
  await page.getByRole('menuitem', { name: 'Werbung wieder erlauben' }).click()
  await expect(zeile.getByText('Ohne Geschäft')).toBeVisible()
})

test('Messe: Kampagne anlegen, Lead am Stand erfassen, Lead zählt in der Kampagne', async ({ page }) => {
  test.slow()
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/marketing?ansicht=messen')
  await page.getByRole('button', { name: 'Neue Messe' }).click()
  const neu = page.getByRole('dialog', { name: 'Neue Kampagne' })
  await neu.getByLabel('Name').fill(`Testmesse ${lauf}`)
  const heute = new Date().toISOString().slice(0, 10)
  await neu.getByLabel('Start').fill(heute)
  await neu.getByLabel('Ende').fill(heute)
  await neu.getByRole('button', { name: 'Speichern' }).click()
  const akte = page.getByRole('dialog', { name: `Testmesse ${lauf}` })
  await expect(akte.getByRole('tab', { name: 'Messe' })).toHaveAttribute('aria-selected', 'true')
  await expect(akte.getByText(/Checkliste \(0 von \d+\)/)).toBeVisible()
  expect(await verstoesse(page)).toEqual([])

  await akte.getByRole('button', { name: 'Lead am Stand erfassen' }).click()
  const erfassen = page.getByRole('dialog', { name: `Lead erfassen: Testmesse ${lauf}` })
  await erfassen.getByLabel('Vorname').fill('Mia')
  await erfassen.getByLabel('Nachname').fill(`Messetest${lauf}`)
  await erfassen.getByLabel('Telefon').fill('+41 79 000 00 00')
  await erfassen.getByLabel('Wünscht einen Termin').check()
  expect(await verstoesse(page)).toEqual([])
  await erfassen.getByRole('button', { name: 'Speichern und nächster' }).click()
  await expect(page.getByText('Lead gespeichert')).toBeVisible()
  await page.keyboard.press('Escape')
  await waehleReiter(akte, 'Ergebnis')
  await expect(akte.getByText(`Mia Messetest${lauf}`)).toBeVisible()

  // Aufräumen: Kampagne in den Papierkorb (der Lead bleibt, wie jeder echte)
  await akte.getByRole('button', { name: 'In den Papierkorb' }).click()
  await expect(akte).toBeHidden()
})

test('Social Media: Post als Entwurf mit Prüfhinweisen, dann in den Papierkorb', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/marketing?ansicht=social')
  await expect(page.getByText('LinkedIn-Firmenseite')).toBeVisible()
  // Wie V234: Beitrag direkt auf der Seite erstellen, rechts Geplant/Entwürfe/Vergangene
  const d = page.getByRole('region', { name: 'Beitrag erstellen' })
  await d.getByLabel('Thema', { exact: true }).fill(`E2E ${lauf}`)
  await d.getByLabel('Sprache').click()
  await page.getByRole('option', { name: 'Deutsch', exact: true }).click()
  await d.getByRole('button', { name: 'Instagram', pressed: true }).click()
  const li = d.getByRole('region', { name: 'LinkedIn' })
  await li.getByLabel('Deutsch').fill('Neue Anlage in Betrieb 🎉 #Solar #PV #Speicher #Energie')
  await expect(li.getByText('LinkedIn: höchstens 3 Hashtags (jetzt 4).')).toBeVisible()
  await expect(li.getByText('LinkedIn: besser ohne Emojis.')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await d.getByRole('button', { name: 'Entwurf speichern' }).click()
  const entwuerfe = page.getByRole('region', { name: 'Entwürfe' })
  await expect(entwuerfe.getByText(`E2E ${lauf}`, { exact: false }).first()).toBeVisible()

  await entwuerfe.getByRole('button', { name: /Neue Anlage in Betrieb/ }).click()
  const offen = page.getByRole('region', { name: 'Beitrag erstellen' })
  await expect(offen.getByRole('heading', { name: /Post bearbeiten/ })).toBeVisible()
  await offen.getByRole('button', { name: 'In den Papierkorb' }).click()
  await expect(page.getByText(`E2E ${lauf}`)).toHaveCount(0)
})

test('Social Media: Beiträge aus Datei einspielen, Platzhalter sperrt das Freigeben', async ({ page }) => {
  await anmelden(page, 'admin@test.local')
  await page.goto('/#/marketing?ansicht=social')
  await page.getByRole('button', { name: 'Datei einspielen' }).click()
  const d = page.getByRole('dialog')
  const datei = {
    beitraege: [
      {
        id: `e2e-${lauf}`,
        datum: '2027-01-05T18:00:00+01:00',
        kanaele: ['linkedin'],
        thema: `Einspielen ${lauf}`,
        hinweis: 'Andreas ergänzt den Satz',
        texte: { linkedin: 'Wir haben Halora gegründet, weil [ein Satz von Andreas].' },
      },
    ],
  }
  await d.getByLabel('Datei (JSON)').setInputFiles({
    name: 'social-media-daten.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(datei)),
  })
  await d.getByRole('button', { name: 'Einspielen' }).click()
  await expect(d.getByText('1 Beiträge eingespielt')).toBeVisible()
  await d.getByRole('button', { name: 'Schliessen' }).first().click()

  await page
    .getByRole('region', { name: 'Entwürfe' })
    .getByRole('button', { name: new RegExp(`Einspielen ${lauf}`) })
    .click()
  const offen = page.getByRole('region', { name: 'Beitrag erstellen' })
  await expect(offen.getByText('Andreas ergänzt den Satz')).toBeVisible()
  await expect(offen.getByText(/eckigen Klammern/)).toBeVisible()
  await expect(offen.getByRole('button', { name: 'Freigeben und planen' })).toBeDisabled()
  // Video anhängen: erscheint gross und abspielbar (Chris 28.12.2026)
  await offen.getByLabel('Foto oder Video').first().setInputFiles('e2e/daten/kurz.mp4')
  await expect(offen.locator('video[controls]')).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await offen.getByRole('button', { name: 'In den Papierkorb' }).click()
  await expect(page.getByText(`Einspielen ${lauf}`)).toHaveCount(0)
})

test('Newsletter: Entwurf mit Zielgruppe prüfen, dann in den Papierkorb', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/marketing?ansicht=newsletter')
  // Wie V234: Kennzahlen und Segmente
  await expect(
    page.getByRole('region', { name: 'Segmente' }).getByRole('article', { name: 'Bestandskunden' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Neuer Newsletter' }).click()
  const d = page.getByRole('dialog')
  await d.getByLabel('Thema', { exact: true }).fill(`Newsletter E2E ${lauf}`)
  await d.getByLabel('Betreff').first().fill('Neues von Dimension Solaire')
  await d.getByLabel('Betreff').last().fill('Nouvelles de Dimension Solaire')
  await d.getByRole('button', { name: 'Speichern und prüfen' }).click()
  await expect(d.getByText(/Empfänger bekommen ihn/)).toBeVisible()
  expect(await verstoesse(page)).toEqual([])
  await d.getByRole('button', { name: 'In den Papierkorb' }).click()
  await expect(d).toBeHidden()
  await expect(page.getByText(`Newsletter E2E ${lauf}`)).toHaveCount(0)
})

test('Vorlagen: CI-Stil ändert nur die Administration', async ({ page }) => {
  await anmelden(page, 'verkauf@test.local')
  await page.goto('/#/marketing?ansicht=vorlagen')
  await expect(page.getByText('Ändern kann nur die Administration.').first()).toBeVisible()
  await expect(page.getByLabel('CI-Stil für Bilder (Canva)')).not.toBeEditable()
  await expect(page.getByText('Die Planung ändert nur die Administration.')).toBeVisible()
  await expect(page.getByLabel('Werbe-Pause (Tage)')).toBeDisabled()
})
